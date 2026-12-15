/* App shell: owns window state, layout, audience, achievements, tours and keyboard shortcuts,
   and composes the components, windows and overlays from the modules below. */
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, LazyMotion, m, MotionConfig } from "framer-motion";
import { Bell, BookOpen, Code2, Compass, Contrast, Cpu, FileText, FolderGit2, Github, HelpCircle, Hexagon, Keyboard, Languages, Link2, Linkedin, Mail, Route, Trophy, Users, Volume2, VolumeX, Zap } from "lucide-react";
import { BootScreen } from "../components/BootScreen.jsx";
import { CircuitBackground } from "../components/CircuitBackground.jsx";
import { Dock } from "../components/Dock.jsx";
import { FloatingWindow } from "../components/FloatingWindow.jsx";
import { Hero } from "../components/Hero.jsx";
import { SectionBoundary } from "../components/SectionBoundary.jsx";
import { TopBar } from "../components/TopBar.jsx";
import { AudienceSwap } from "../components/audience.jsx";
import { AudienceContext, LangContext, SystemContext } from "./context.js";
import { AUDIENCES, NOTIFICATION_MESSAGES, PROFILE_NOTIFICATION } from "../data/shell.js";
import { ACHIEVEMENTS, ALL_ITEMS, AUTO_TOUR, DOCK_ITEMS, EXTRA_ITEMS, PROJECT_WIN_WIDTH, WINDOW_ALIASES, WINDOW_CIRCUIT, itemDesc, itemLabel, loc } from "../data/system.js";
import { centeredPos, corePosition, deskArea, dockSpaceFor, isCompactViewport, makeInitialWindows, maximizedPos, tileWindows, uiScaleFor } from "./layout.js";
import { circuit } from "../lib/circuitStore.js";
import { sound } from "../lib/sound.js";
import { storage } from "../lib/storage.js";
import { reloadOnce } from "../lib/reload.js";
import { importWithRetry, lazyWithRetry } from "../lib/lazyWithRetry.js";
import { AchievementToast } from "../overlays/AchievementToast.jsx";
import { AutoTourBar } from "../overlays/AutoTourBar.jsx";
import { CORE, HR_ACCENT, SOCIAL_LINKS } from "../styles/theme.js";
import {
  AboutContent, AboutHRContent, BadgesContent, CvContent, ContactContent, EducationContent, EducationHRContent,
  ExperienceContent, ExperienceHRContent, HobbiesContent, HRSummaryContent, NotesContent, ProjectDetailContent,
  ProjectDetailHRContent, ProjectsContent, ProjectsHRContent, SimulatorContent, SiteContent, SkillsContent, SkillsHRContent,
  TerminalContent, prefetchWindow,
} from "../windows/lazy.js";

// index.html ships a prerendered copy of the landing screen (scripts/prerender.mjs); React replaces it on mount
const PRERENDERED = typeof document !== "undefined" && Boolean(document.querySelector("[data-shell-root]"));

// framer-motion's animation engine is fetched after the first paint (strict: any stray `motion.*` fails loudly).
// A failed download is retried; if it still fails and no reload is possible, index.css shows the UI without
// animations (data-nomotion) instead of leaving every element frozen at its `initial` opacity 0.
const loadMotionFeatures = () =>
  importWithRetry(() => import("../lib/motionFeatures.js"), [400, 1500, 4000])
    .then((mod) => mod.default)
    .catch((err) => {
      if (!reloadOnce()) document.documentElement.dataset.nomotion = "1";
      throw err;
    });

// overlays are only needed after an interaction (or on the first visit's tour): load them on demand
const CommandPalette = lazyWithRetry(() => importWithRetry(() => import("../overlays/CommandPalette.jsx")).then((m) => m.CommandPalette));
const CoachTour = lazyWithRetry(() => importWithRetry(() => import("../overlays/CoachTour.jsx")).then((m) => m.CoachTour));
const CoreMenu = lazyWithRetry(() => importWithRetry(() => import("../overlays/CoreMenu.jsx")).then((m) => m.CoreMenu));
const ButtonGuideModal = lazyWithRetry(() => importWithRetry(() => import("../overlays/ButtonGuideModal.jsx")).then((m) => m.ButtonGuideModal));

// project catalogue for the detail window: fetched on demand, kept once loaded
let projectLookup = null;
const loadProjectLookup = () =>
  projectLookup
    ? Promise.resolve(projectLookup)
    : importWithRetry(() => import("../lib/projectLookup.js")).then((mod) => (projectLookup = mod));

/* ---- focus management for windows (WCAG 2.4.3): where focus goes when a window opens, closes or minimizes ---- */
const selectorFor = (el) =>
  el?.dataset?.heroAction ? `[data-hero-action="${el.dataset.heroAction}"]`
    : el?.dataset?.dockId ? `[data-dock-id="${el.dataset.dockId}"]`
      : null;
const isLost = (el) => !el || el === document.body || !el.isConnected;
// focusable, visible, not inside a minimized (inert) window, not inside the window that is going away
const usable = (el, leavingId) =>
  el instanceof HTMLElement && el.isConnected && !el.closest("[inert]") && !el.closest(`[data-win="${leavingId}"]`) && el.getClientRects().length > 0;
const topWindowEl = (exceptId) =>
  [...document.querySelectorAll("[data-win]:not([inert])")]
    .filter((el) => el.dataset.win !== exceptId)
    .reduce((best, el) => (!best || Number(el.style.zIndex) > Number(best.style.zIndex) ? el : best), null);
const afterPaint = (fn) => requestAnimationFrame(() => requestAnimationFrame(fn));

/* shareable links: ?ventana=<window id> opens a window, ?proyecto=<project id> a project's detail, ?lang=en|es
   picks the language. A deep link skips the boot screen: whoever follows it wants that content right away. */
const query = () => (typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search));
const ID_RE = /^[a-z0-9-]{1,40}$/;
function readDeepLink() {
  const q = query();
  const rawWin = (q.get("ventana") || q.get("window") || "").toLowerCase();
  const rawProject = (q.get("proyecto") || q.get("project") || "").toLowerCase();
  const win = ID_RE.test(rawWin) ? (Object.hasOwn(WINDOW_ALIASES, rawWin) ? WINDOW_ALIASES[rawWin] : rawWin) : null;
  return {
    window: win && ALL_ITEMS.some((it) => it.id === win) ? win : null,
    project: ID_RE.test(rawProject) ? rawProject : null,
  };
}
/* ?lang > last choice > browser language (Spanish for any "es-*", English otherwise) */
function initialLang() {
  const fromUrl = query().get("lang");
  if (fromUrl === "es" || fromUrl === "en") return fromUrl;
  const saved = storage.get("lang");
  if (saved === "es" || saved === "en") return saved;
  const nav = typeof navigator !== "undefined" ? navigator.language || "" : "";
  return /^es\b/i.test(nav) || !nav ? "es" : "en";
}

export default function PolyglotPortfolio() {
  const deepLink = useRef(null);
  if (deepLink.current === null) deepLink.current = readDeepLink();
  // returning visitors (and deep links) skip the boot sequence entirely (no black frame before the landing screen)
  const [booted, setBooted] = useState(() => Boolean(storage.get("boot_seen") || deepLink.current.window || deepLink.current.project));
  const finishBoot = useCallback(() => setBooted(true), []); // stable: BootScreen effects depend on it
  // the hero skips its fade-in only when taking over the prerendered shell, not when it reappears later
  const heroFromShell = useRef(PRERENDERED);
  useEffect(() => {
    heroFromShell.current = false;
    // tells the prerendered shell's head script to stop resizing the (now replaced) static landing screen
    document.documentElement.dataset.app = "1";
  }, []);
  const [windows, setWindows] = useState(makeInitialWindows);
  const [projectWin, setProjectWin] = useState({ open: false, id: null, z: 1, minimized: false, maximized: false });
  const windowsRef = useRef(windows);
  windowsRef.current = windows;
  const projectWinRef = useRef(projectWin);
  projectWinRef.current = projectWin;
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== "undefined" ? window.innerWidth : 1200,
    height: typeof window !== "undefined" ? window.innerHeight : 800,
  });
  const isMobile = isCompactViewport(windowSize);
  const uiScale = isMobile ? 1 : uiScaleFor(windowSize);
  const autoTourRef = useRef(null);
  const [autoTour, setAutoTour] = useState(null); // { steps, i, playing } while the 60 s walkthrough runs
  // narration bar height: up to 3 lines of text on phones, 1–2 on wider screens
  autoTourRef.current = autoTour;
  const tourBarSpace = autoTour ? (windowSize.width < 640 ? 100 : 74) : 0;
  const area = useMemo(() => deskArea(windowSize, isMobile, uiScale, tourBarSpace), [windowSize, isMobile, uiScale, tourBarSpace]);
  const zRef = useRef(10);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [coachOpen, setCoachOpen] = useState(false);
  const [coreOpen, setCoreOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  // overlays mount on first use and then stay mounted, so their exit animations keep working
  const paletteMounted = useRef(false);
  const coachMounted = useRef(false);
  if (paletteOpen) paletteMounted.current = true;
  if (coachOpen) coachMounted.current = true;

  // sound (opt-in, persisted)
  const [soundOn, setSoundOnState] = useState(() => storage.get("sound") === "on");
  useEffect(() => { sound.setEnabled(soundOn); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const setSoundOn = useCallback((v) => {
    setSoundOnState(v);
    storage.set("sound", v ? "on" : "off");
    sound.setEnabled(v);
    sound.play("toggle");
  }, []);
  // single-key shortcuts (1–9, ?) can be turned off (WCAG 2.1.4): voice control users say "uno" and a window opens
  const [singleKeys, setSingleKeysState] = useState(() => storage.get("shortcuts") !== "off");
  const setSingleKeys = useCallback((v) => {
    setSingleKeysState(v);
    storage.set("shortcuts", v ? "on" : "off");
  }, []);

  // achievements + exploration progress (persisted). Refs make unlock() idempotent and side-effect safe.
  const readSet = (key, valid) => {
    try {
      const v = JSON.parse(storage.get(key) || "[]");
      return new Set(Array.isArray(v) ? v.filter((id) => valid.includes(id)) : []);
    } catch { return new Set(); }
  };
  const [unlocked, setUnlocked] = useState(() => readSet("achievements", ACHIEVEMENTS.map((a) => a.id)));
  const [visited, setVisited] = useState(() => readSet("visited", DOCK_ITEMS.map((it) => it.id)));
  const unlockedRef = useRef(unlocked);
  const visitedRef = useRef(visited);
  const [achQueue, setAchQueue] = useState([]);
  const unlock = useCallback((id) => {
    if (unlockedRef.current.has(id)) return;
    const next = new Set(unlockedRef.current).add(id);
    unlockedRef.current = next;
    setUnlocked(next);
    storage.set("achievements", JSON.stringify([...next]));
    setAchQueue((q) => [...q, id]);
    sound.play("achieve");
  }, []);
  const popAchievement = useCallback(() => setAchQueue((q) => q.slice(1)), []);
  const resetProgress = useCallback(() => {
    unlockedRef.current = new Set();
    visitedRef.current = new Set();
    setUnlocked(new Set());
    setVisited(new Set());
    storage.set("achievements", "[]");
    storage.set("visited", "[]");
  }, []);
  const progress = Math.round((visited.size / DOCK_ITEMS.length) * 100);
  const boundsRef = useRef(null);

  const [activeToast, setActiveToast] = useState(null);
  const profileToastPending = useRef(false);

  const [themeMode, setThemeMode] = useState(() => {
    const saved = storage.get("theme_mode");
    if (saved === "light" || saved === "high" || saved === "dark") return saved;
    if (storage.get("contrast") === "high") return "high";
    return "dark";
  });
  const cycleTheme = useCallback(() => {
    setThemeMode((prev) => {
      const next = prev === "dark" ? "light" : prev === "light" ? "high" : "dark";
      storage.set("theme_mode", next);
      return next;
    });
  }, []);
  useEffect(() => {
    const d = document.documentElement.dataset;
    if (themeMode === "light") {
      d.theme = "light";
      delete d.contrast;
    } else if (themeMode === "high") {
      delete d.theme;
      d.contrast = "high";
    } else {
      delete d.theme;
      delete d.contrast;
    }
  }, [themeMode]);

  // Hide the bottom Dock on mobile while a text input/textarea has focus (virtual keyboard open)
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  useEffect(() => {
    const isField = (el) => el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA");
    const onIn = (e) => { if (isField(e.target)) setKeyboardOpen(true); };
    const onOut = () => {
      requestAnimationFrame(() => setKeyboardOpen(Boolean(isField(document.activeElement))));
    };
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
    };
  }, []);

  // audience: ?vista=rrhh (shareable link for recruiters) > last choice > technical view
  const [audience, setAudienceState] = useState(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("vista");
    if (fromUrl === "rrhh" || fromUrl === "ti") return fromUrl;
    return storage.get("audience") === "rrhh" ? "rrhh" : "ti";
  });
  const audienceRef = useRef(audience);
  // opts.silent: the boot screen's first pick is a choice, not a "switch" worth a badge
  const setAudience = useCallback((next, opts = {}) => {
    if (next !== audienceRef.current && !opts.silent) unlockRef.current("polyglot");
    audienceRef.current = next;
    setAudienceState(next);
    storage.set("audience", next);
    storage.set("audience_chosen", "1");
    const url = new URL(window.location.href);
    if (next === "rrhh") url.searchParams.set("vista", "rrhh");
    else url.searchParams.delete("vista");
    window.history.replaceState(null, "", url);
  }, []);
  const audienceCtx = useMemo(() => ({ audience, setAudience }), [audience, setAudience]);

  // language: ES / EN (see initialLang). Kept in the URL only when it is English, like ?vista=rrhh
  const [lang, setLangState] = useState(initialLang);
  const langRef = useRef(lang);
  const setLang = useCallback((next) => {
    if (next !== "es" && next !== "en") return;
    langRef.current = next;
    setLangState(next);
    storage.set("lang", next);
    const url = new URL(window.location.href);
    if (next === "en") url.searchParams.set("lang", "en");
    else url.searchParams.delete("lang");
    window.history.replaceState(null, "", url);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
    document.title = lang === "en" ? "Maximiliano Caniullán — Backend Developer Portfolio" : "Maximiliano Caniullán — Portafolio Backend Developer";
  }, [lang]);
  const langCtx = useMemo(() => ({ lang, setLang }), [lang, setLang]);
  const en = lang === "en";
  const t = useCallback((es, enText) => (en ? enText : es), [en]);
  const unlockRef = useRef(unlock);

  useEffect(() => {
    if (!booted) return;

    let msgIndex = 0;
    const firstVisit = !storage.get("tour_seen");
    const firstTimeout = setTimeout(() => {
      // a deep link already shows its content: no tour or toast on top of it (the tour stays pending for later)
      if (deepLink.current.window || deepLink.current.project) return;
      if (firstVisit) {
        if (!autoTourRef.current) setCoachOpen(true); // the 60 s tour already started: don't stack the coach on it
        return;
      }
      // ISO 9241-112: avoid unsolicited floating toasts on narrow mobile screens (Guide button is always on-demand)
      if (window.innerWidth < 640) return;
      setActiveToast(NOTIFICATION_MESSAGES[0]);
      profileToastPending.current = !storage.get("audience_chosen");
      msgIndex = 1;
    }, firstVisit ? 900 : 3000);

    const interval = setInterval(() => {
      if (window.innerWidth < 640) return;
      setActiveToast(NOTIFICATION_MESSAGES[msgIndex]);
      msgIndex = (msgIndex + 1) % NOTIFICATION_MESSAGES.length;
    }, 300000); // 5 minutes

    return () => {
      clearTimeout(firstTimeout);
      clearInterval(interval);
    };
  }, [booted]);

  useEffect(() => {
    if (!activeToast) {
      // the welcome guide just closed (auto or manually) → introduce the TI / RRHH profiles
      if (!profileToastPending.current) return;
      profileToastPending.current = false;
      const t = setTimeout(() => setActiveToast(PROFILE_NOTIFICATION), 700);
      return () => clearTimeout(t);
    }
    sound.play("notify");
    const timer = setTimeout(() => {
      setActiveToast(null);
    }, activeToast.duration ?? 12000); // 12 seconds auto-dismiss by default
    return () => clearTimeout(timer);
  }, [activeToast]);

  const triggerNotification = useCallback(() => {
    const randomMsg = NOTIFICATION_MESSAGES[Math.floor(Math.random() * NOTIFICATION_MESSAGES.length)];
    setActiveToast(randomMsg);
  }, []);

  useEffect(() => {
    let frame = 0;
    const handleResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        setWindowSize((prev) =>
          prev.width === window.innerWidth && prev.height === window.innerHeight
            ? prev
            : { width: window.innerWidth, height: window.innerHeight })
      );
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    // mobile browsers resize the visual viewport when the URL bar collapses
    window.visualViewport?.addEventListener("resize", handleResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", handleResize);
      window.visualViewport?.removeEventListener("resize", handleResize);
    };
  }, []);

  const windowPositions = useMemo(() => {
    const active = ALL_ITEMS.filter((it) => {
      const w = windows[it.id];
      return w && w.open && !w.minimized && !w.maximized;
    });
    return tileWindows(active, area, isMobile, uiScale);
  }, [windows, area, isMobile, uiScale]);

  const bringFront = useCallback((key) => {
    // already in front → keep the same state object (no re-render on every click inside a window)
    if (key === "project") {
      setProjectWin((p) => (p.z === zRef.current ? p : { ...p, z: ++zRef.current }));
    } else {
      setWindows((w) => (w[key]?.z === zRef.current ? w : { ...w, [key]: { ...w[key], z: ++zRef.current } }));
    }
  }, []);

  /* focus: remember what opened a window, move into it when the focus would otherwise be lost (or when asked),
     and give it back — to the opener, its dock icon, or a sensible landmark — when the window goes away */
  const openersRef = useRef({});
  const rememberOpener = useCallback((id) => {
    const el = document.activeElement;
    if (isLost(el) || el.closest(`[data-win="${id}"]`)) return;
    // inside a closing overlay (palette, CORE): it restores the focus first; take whatever it lands on
    openersRef.current[id] = el.closest('[aria-modal="true"]') ? { deferred: true } : { el, selector: selectorFor(el) };
  }, []);
  const focusWindowSoon = useCallback((id, force) => {
    afterPaint(() => {
      const win = document.querySelector(`[data-win="${id}"]`);
      if (!win || win.hasAttribute("inert")) return;
      const active = document.activeElement;
      if (openersRef.current[id]?.deferred) {
        openersRef.current[id] = isLost(active) || win.contains(active) ? {} : { el: active, selector: selectorFor(active) };
      }
      if (win.contains(active)) return; // e.g. the terminal's input took it already
      // the Hero unmounts as soon as a window opens: focus left on it would fall to <body>
      if (force || isLost(active) || active.closest("[data-hero]")) win.focus({ preventScroll: true });
    });
  }, []);
  // call before hiding a window: only acts when the focus was inside it (or already lost)
  const restoreFocusLater = useCallback((id) => {
    const active = document.activeElement;
    if (!isLost(active) && !active.closest(`[data-win="${id}"]`)) return;
    afterPaint(() => {
      const now = document.activeElement;
      if (!isLost(now) && !now.closest(`[data-win="${id}"]`) && !now.closest("[inert]")) return; // someone else moved it
      const entry = openersRef.current[id] || {};
      const candidates = [
        entry.el,
        entry.selector && document.querySelector(entry.selector),
        document.querySelector(`[data-dock-id="${id}"]`),
        topWindowEl(id),
        document.querySelector("[data-hero-action]"),
        document.querySelector('[data-tour="core"]'),
        document.querySelector('[data-tour="dock"] button'),
      ];
      candidates.find((el) => usable(el, id))?.focus({ preventScroll: true });
    });
  }, []);

  const toggleWindow = useCallback((id) => {
    const cur = windowsRef.current[id];
    if (!cur) return;
    let minimize = false;
    if (cur.open && !cur.minimized) {
      const pw = projectWinRef.current;
      const zs = Object.values(windowsRef.current).filter((win) => win.open && !win.minimized).map((win) => win.z);
      if (pw.open && !pw.minimized) zs.push(pw.z); // the project detail counts as a window in front
      minimize = zs.length === 0 || cur.z === Math.max(...zs);
    }
    if (minimize) restoreFocusLater(id);
    else if (!cur.open || cur.minimized) { rememberOpener(id); focusWindowSoon(id, false); }
    zRef.current += minimize ? 0 : 1;
    const z = zRef.current;
    setWindows((w) => {
      if (!w[id]) return w;
      if (minimize) return { ...w, [id]: { ...w[id], minimized: true } };
      if (!w[id].open) return { ...w, [id]: { open: true, minimized: false, maximized: false, z } };
      return { ...w, [id]: { ...w[id], minimized: false, z } };
    });
  }, [rememberOpener, focusWindowSoon, restoreFocusLater]);

  // open (or restore and raise) without the dock's toggle-to-minimize behaviour.
  // The new window takes the focus (the Hero, palette or CORE that opened it may be gone); opts.auto: tours don't move it.
  const openWindow = useCallback((id, opts) => {
    if (typeof id !== "string" || !Object.hasOwn(windowsRef.current, id)) return; // unknown ids never create entries
    const auto = Boolean(opts?.auto);
    if (!auto) { rememberOpener(id); focusWindowSoon(id, true); }
    zRef.current += 1;
    setWindows((w) => (w[id] ? { ...w, [id]: { ...w[id], open: true, minimized: false, z: zRef.current } } : w));
  }, [rememberOpener, focusWindowSoon]);

  const closeWindow = useCallback((id) => {
    if (!windowsRef.current[id]) return;
    // moves the focus only when it was inside that window (close button, Esc): programmatic closes don't
    restoreFocusLater(id);
    setWindows((w) => (w[id] ? { ...w, [id]: { ...w[id], open: false, minimized: false, maximized: false } } : w));
  }, [restoreFocusLater]);
  const minimizeWindow = useCallback((id) => {
    if (!windowsRef.current[id]?.minimized) restoreFocusLater(id);
    setWindows((w) => ({ ...w, [id]: { ...w[id], minimized: !w[id].minimized } }));
  }, [restoreFocusLater]);
  const maximizeWindow = useCallback((id) => {
    setWindows((w) => ({ ...w, [id]: { ...w[id], maximized: !w[id].maximized } }));
    bringFront(id);
  }, [bringFront]);

  const openProject = useCallback((id, opts) => {
    if (!opts?.auto) { rememberOpener("project-detail"); focusWindowSoon("project-detail", true); }
    zRef.current += 1;
    setProjectWin({ open: true, id, z: zRef.current, minimized: false, maximized: false });
    unlock("architect");
  }, [unlock, rememberOpener, focusWindowSoon]);
  const closeProject = useCallback(() => {
    restoreFocusLater("project-detail");
    setProjectWin((p) => ({ ...p, open: false }));
  }, [restoreFocusLater]);
  const closeAll = useCallback(() => {
    setWindows((prev) => {
      const next = {};
      for (const [id, win] of Object.entries(prev)) {
        next[id] = { ...win, open: false, minimized: false, maximized: false };
      }
      return next;
    });
    setProjectWin((p) => (p.open ? { ...p, open: false, minimized: false, maximized: false } : p));
  }, []);
  const minimizeProject = useCallback(() => {
    if (!projectWinRef.current.minimized) restoreFocusLater("project-detail");
    setProjectWin((p) => ({ ...p, minimized: !p.minimized }));
  }, [restoreFocusLater]);
  // project catalogue: loaded the first time a project opens (also warmed when the browser is idle)
  const [lookupReady, setLookupReady] = useState(() => Boolean(projectLookup));
  useEffect(() => {
    if (!projectWin.open || lookupReady) return;
    let alive = true;
    // a project was asked for and its data can't be downloaded even after retries: stale deploy → fresh HTML
    loadProjectLookup().then(() => alive && setLookupReady(true)).catch(() => reloadOnce());
    return () => { alive = false; };
  }, [projectWin.open, lookupReady]);

  /* ---- reactions to windows opening/closing: sound, circuit pulses, exploration, badges ---- */
  const prevWindowsRef = useRef(windows);
  useEffect(() => {
    const prev = prevWindowsRef.current;
    prevWindowsRef.current = windows;
    const opened = [];
    let closed = false;
    for (const [id, w] of Object.entries(windows)) {
      const was = prev[id]?.open && !prev[id]?.minimized;
      const is = w.open && !w.minimized;
      if (is && !was) opened.push(id);
      if (was && !is) closed = true;
    }
    if (opened.length) {
      sound.play("open");
      circuit.pulse(opened);
      unlock("first");
      if (opened.includes("hr")) unlock("recruiter");
    } else if (closed) {
      sound.play("close");
    }
    const newlyVisited = opened.filter((id) => DOCK_ITEMS.some((it) => it.id === id) && !visitedRef.current.has(id));
    if (newlyVisited.length) {
      const next = new Set(visitedRef.current);
      newlyVisited.forEach((id) => next.add(id));
      visitedRef.current = next;
      setVisited(next);
      storage.set("visited", JSON.stringify([...next]));
      if (next.size >= DOCK_ITEMS.length) unlock("explorer");
    }
  }, [windows, unlock]);
  useEffect(() => {
    if (projectWin.open && !projectWin.minimized) circuit.pulse(["project-detail"]);
  }, [projectWin.open, projectWin.id]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- CORE hub, tours ---- */
  const openCore = useCallback(() => {
    setCoreOpen(true);
    unlock("core");
    sound.play("toggle");
  }, [unlock]);
  const closeCoach = useCallback(() => {
    setCoachOpen(false);
    storage.set("tour_seen", "1");
  }, []);
  const finishCoach = useCallback(() => {
    closeCoach();
    unlock("tourist");
  }, [closeCoach, unlock]);
  const startCoachTour = useCallback(() => {
    setPaletteOpen(false);
    setCoreOpen(false);
    setAutoTour(null);
    setCoachOpen(true);
  }, []);
  const startAutoTour = useCallback(() => {
    setActiveToast(null);
    profileToastPending.current = false;
    setCoachOpen(false);
    setPaletteOpen(false);
    setCoreOpen(false);
    setGuideOpen(false);
    setAutoTour({ steps: AUTO_TOUR[audienceRef.current], i: 0, playing: true });
  }, []);
  const stopAutoTour = useCallback(() => setAutoTour(null), []);
  const nextAutoStep = useCallback(() => setAutoTour((t) => (t ? { ...t, i: t.i + 1 } : t)), []);
  const toggleAutoPlay = useCallback(() => setAutoTour((t) => (t ? { ...t, playing: !t.playing } : t)), []);
  // each step: clear the desk, open its window (and the BUK migration case where relevant); past the last step → done
  useEffect(() => {
    if (!autoTour) return;
    if (autoTour.i >= autoTour.steps.length) {
      setAutoTour(null);
      unlock("tourist");
      return;
    }
    const st = autoTour.steps[autoTour.i];
    // minimize (not close) what is on the desk: contact drafts and terminal history survive the tour
    setWindows((w) => Object.fromEntries(Object.entries(w).map(([id, win]) => [id, win.open ? { ...win, minimized: true, maximized: false } : win])));
    setProjectWin((p) => (p.open ? { ...p, minimized: true, maximized: false } : p));
    const t1 = setTimeout(() => openWindow(st.open, { auto: true }), 280);
    const t2 = st.project ? setTimeout(() => openProject(st.project, { auto: true }), 1700) : null;
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [autoTour?.i, autoTour?.steps]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- keyboard: Ctrl/⌘+K palette · 1–9 dock · Esc closes the front window · ? tour ---- */
  useEffect(() => {
    const onKey = (e) => {
      if (!booted) return;
      // e.key can be missing on synthetic keydowns (Chrome's autofill)
      if ((e.ctrlKey || e.metaKey) && e.key?.toLowerCase() === "k") {
        e.preventDefault();
        // one modal at a time: CORE and guide close (the palette's commands open windows they would cover)
        setCoreOpen(false);
        setGuideOpen(false);
        setPaletteOpen((o) => !o);
        unlock("shortcut");
        return;
      }
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable;
      if (typing || paletteOpen || coachOpen || coreOpen || guideOpen || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Escape") {
        if (autoTour) return stopAutoTour();
        const open = Object.entries(windows).filter(([, w]) => w.open && !w.minimized).map(([id, w]) => ({ id, z: w.z }));
        if (projectWin.open && !projectWin.minimized) open.push({ id: "project", z: projectWin.z });
        if (!open.length) return;
        const top = open.reduce((a, b) => (b.z > a.z ? b : a));
        if (top.id === "project") closeProject();
        else closeWindow(top.id);
        unlock("shortcut");
      } else if (!singleKeys) {
        return;
      } else if (/^[1-9]$/.test(e.key)) {
        const it = DOCK_ITEMS[Number(e.key) - 1];
        if (it) { toggleWindow(it.id); unlock("shortcut"); }
      } else if (e.key === "?") {
        startCoachTour();
        unlock("shortcut");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [booted, paletteOpen, coachOpen, coreOpen, guideOpen, autoTour, windows, projectWin, singleKeys, unlock, toggleWindow, closeWindow, closeProject, stopAutoTour, startCoachTour]);

  const hr = audience === "rrhh";
  const toggleFromDock = useCallback((id) => { setCoreOpen(false); toggleWindow(id); }, [toggleWindow]);
  // windows with two vocabularies cross-fade between them; contact/terminal keep their state (form input, history)
  const swap = (ti, rrhh) => <AudienceSwap key={audience}>{hr ? rrhh : ti}</AudienceSwap>;
  const contentFor = (id) => {
    switch (id) {
      case "about": return swap(<AboutContent />, <AboutHRContent />);
      case "hr": return <HRSummaryContent onOpen={openWindow} />;
      case "skills": return swap(<SkillsContent />, <SkillsHRContent />);
      case "projects": return swap(<ProjectsContent onOpenProject={openProject} />, <ProjectsHRContent onOpenProject={openProject} />);
      case "experience": return swap(<ExperienceContent />, <ExperienceHRContent />);
      case "education": return swap(<EducationContent />, <EducationHRContent />);
      case "hobbies": return <HobbiesContent />;
      case "notes": return <NotesContent />;
      case "site": return <SiteContent />;
      case "contact": return <ContactContent />;
      case "terminal": return <TerminalContent key={lang} onTriggerNotification={triggerNotification} onOpenHR={() => openWindow("hr")} />;
      case "simulator": return <SimulatorContent />;
      case "cv": return <CvContent />;
      case "badges": return <BadgesContent unlocked={unlocked} progress={progress} visitedCount={visited.size} totalSections={DOCK_ITEMS.length} onReset={resetProgress} />;
      default: return null;
    }
  };
  const dockItems = useMemo(() => DOCK_ITEMS.map((it) => ({ ...it, label: itemLabel(it, hr, lang), desc: itemDesc(it, hr, lang) })), [hr, lang]);
  const allItems = useMemo(
    () => [...dockItems, ...EXTRA_ITEMS.map((it) => ({ ...it, label: itemLabel(it, hr, lang), desc: itemDesc(it, hr, lang) }))],
    [dockItems, hr, lang]
  );

  // phones: prev/next neighbours for the window switcher (only when 2+ windows are open)
  const openList = allItems.filter((it) => windows[it.id].open && !windows[it.id].minimized);
  const switcherFor = (id) => {
    if (!isMobile || openList.length < 2) return null;
    const i = openList.findIndex((it) => it.id === id);
    if (i < 0) return null;
    const at = (k) => openList[(k + openList.length) % openList.length];
    return { index: i, total: openList.length, prev: at(i - 1), next: at(i + 1) };
  };
  const switchTo = useCallback((id) => { bringFront(id); sound.play("click"); }, [bringFront]);

  const openCount = openList.length + (projectWin.open && !projectWin.minimized ? 1 : 0);
  // stable array (same identity until the set of open windows changes) so the memoized background skips re-renders
  const energizedKey = [
    ...openList.map((it) => WINDOW_CIRCUIT[it.id]),
    ...(projectWin.open && !projectWin.minimized ? [WINDOW_CIRCUIT["project-detail"]] : []),
  ].join(",");
  const energized = useMemo(() => (energizedKey ? energizedKey.split(",").map(Number) : []), [energizedKey]);
  // the background stops while any window is open: attention is on the window and the desk sits behind it (on
  // phones windows fill the screen). It was the biggest rendering cost of the site: every animated frame repaints
  // a full-screen SVG under the windows. Opening a window still fires its one-shot pulse along its trace.
  const deskCovered = openCount > 0;

  // deep links (?ventana=…, ?proyecto=…): opened once, right after mount; unknown project ids are ignored
  const deepLinkDone = useRef(false);
  useEffect(() => {
    if (!booted || deepLinkDone.current) return;
    deepLinkDone.current = true;
    const dl = deepLink.current;
    if (dl.window) openWindow(dl.window, { auto: true });
    if (dl.project) {
      loadProjectLookup()
        .then((mod) => { if (mod.findProject(dl.project)) { setLookupReady(true); openProject(dl.project); } })
        .catch(() => {});
    }
  }, [booted, openWindow, openProject]);

  // warm the code of the likely-first windows once the browser is idle after boot
  useEffect(() => {
    if (!booted) return;
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1500));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const handle = idle(() => {
      ["about", "hr", "projects"].forEach(prefetchWindow);
      loadProjectLookup().then(() => setLookupReady(true)).catch(() => {});
    });
    return () => cancel(handle);
  }, [booted]);

  const copyLink = useCallback(async (params) => {
    const url = new URL(window.location.origin + window.location.pathname);
    Object.entries(params).forEach(([k, v]) => v && url.searchParams.set(k, v));
    try { await navigator.clipboard.writeText(url.toString()); return true; } catch { return false; }
  }, []);
  const commands = useMemo(() => {
    const G = { sections: t("Secciones", "Sections"), experiences: t("Experiencias", "Experiences"), prefs: t("Preferencias", "Preferences"), links: t("Enlaces", "Links") };
    return [
    ...dockItems.map((it, i) => ({
      id: `open-${it.id}`, group: G.sections, label: it.label, Icon: it.IconCmp, color: it.accent, hint: singleKeys ? String(i + 1) : undefined,
      keywords: `${it.id} ${it.hrLabel || ""} ${it.labelEn || ""} ${it.hrLabelEn || ""} abrir ver open`, action: () => openWindow(it.id),
    })),
    { id: "cv", group: G.sections, label: t("Ver mi CV", "View my CV"), Icon: FileText, color: CORE, keywords: "cv curriculum curriculo resume pdf descargar download hoja de vida", action: () => openWindow("cv") },
    { id: "notes", group: G.sections, label: t("Notas técnicas", "Tech notes"), Icon: BookOpen, keywords: "guia guide concurrencia concurrency articulos blog notas", action: () => openWindow("notes") },
    { id: "site", group: G.sections, label: t("Cómo está hecho este sitio", "How this site is built"), Icon: Cpu, color: CORE, keywords: "stack arquitectura architecture tests metricas metrics build", action: () => openWindow("site") },
    { id: "simulator", group: G.experiences, label: t("Simulador de optimización", "Optimization simulator"), Icon: Zap, keywords: "juego game optimizar optimize proceso migracion buk simular", action: () => openWindow("simulator") },
    { id: "badges", group: G.experiences, label: t("Insignias y progreso", "Badges and progress"), Icon: Trophy, color: HR_ACCENT, keywords: "logros progreso achievements explorar badges", action: () => openWindow("badges") },
    { id: "autotour", group: G.experiences, label: t("Recorrido guiado de 60 segundos", "60-second guided walkthrough"), Icon: Route, color: HR_ACCENT, keywords: "tour presentacion resumen rapido walkthrough", action: startAutoTour },
    { id: "contrast", group: G.prefs, label: themeMode === "dark" ? t("Cambiar a modo claro", "Switch to light mode") : themeMode === "light" ? t("Cambiar a alto contraste", "Switch to high contrast") : t("Volver a modo oscuro", "Return to dark mode"), Icon: Contrast, color: CORE, keywords: "tema claro oscuro contraste accesibilidad brillo sol lectura light dark high contrast", action: cycleTheme },
    { id: "coach", group: G.experiences, label: t("Tour por la interfaz", "Interface tour"), Icon: Compass, hint: singleKeys ? "?" : undefined, keywords: "ayuda help guia tutorial como funciona", action: startCoachTour },
    { id: "button-guide", group: G.experiences, label: t("Guía específica de cada botón", "Button-by-button guide"), Icon: HelpCircle, color: CORE, keywords: "guia botones ayuda manual controles como usar button guide help", action: () => setGuideOpen(true) },
    { id: "core", group: G.experiences, label: t("Centro de control CORE", "CORE control center"), Icon: Hexagon, keywords: "nucleo menu modulos modules", action: openCore },
    {
      id: "mode", group: G.prefs, label: hr ? t("Cambiar a perfil TI (técnico)", "Switch to Tech profile") : t("Cambiar a perfil RRHH (negocio)", "Switch to HR profile (plain language)"),
      Icon: hr ? Code2 : Users, color: hr ? CORE : HR_ACCENT, keywords: "modo perfil lenguaje rrhh ti reclutador recruiter hr tech profile",
      action: () => setAudience(hr ? "ti" : "rrhh"),
    },
    { id: "lang", group: G.prefs, label: en ? "Ver en español" : "View in English", Icon: Languages, keywords: "idioma language english ingles espanol spanish", action: () => setLang(en ? "es" : "en") },
    { id: "sound", group: G.prefs, label: soundOn ? t("Desactivar sonidos", "Turn sounds off") : t("Activar sonidos", "Turn sounds on"), Icon: soundOn ? VolumeX : Volume2, keywords: "audio sonido sound silencio mute", action: () => setSoundOn(!soundOn) },
    {
      id: "shortcuts", group: G.prefs, label: singleKeys ? t("Desactivar atajos de una tecla (1–9, ?)", "Turn off single-key shortcuts (1–9, ?)") : t("Activar atajos de una tecla (1–9, ?)", "Turn on single-key shortcuts (1–9, ?)"),
      Icon: Keyboard, keywords: "teclado keyboard atajos shortcuts numeros accesibilidad voz", action: () => setSingleKeys(!singleKeys),
    },
    { id: "share-hr", group: G.links, label: t("Copiar enlace para reclutadores (vista RRHH)", "Copy recruiter link (HR view)"), Icon: Link2, color: HR_ACCENT, keywords: "compartir share enlace link url rrhh reclutador", action: () => copyLink({ vista: "rrhh", lang: en ? "en" : null }) },
    { id: "linkedin", group: G.links, label: t("Abrir LinkedIn", "Open LinkedIn"), Icon: Linkedin, color: "#0077b5", keywords: "perfil red profile", action: () => window.open(SOCIAL_LINKS.linkedin, "_blank", "noopener") },
    { id: "github", group: G.links, label: t("Abrir GitHub", "Open GitHub"), Icon: Github, keywords: "codigo code repositorios repos", action: () => window.open(SOCIAL_LINKS.github, "_blank", "noopener") },
    { id: "email", group: G.links, label: t("Enviar un email", "Send an email"), Icon: Mail, keywords: "correo email mail", action: () => { window.location.href = SOCIAL_LINKS.email; } },
  ].map((c) => ({ ...c, action: () => { unlock("navigator"); c.action(); } }));
  }, [dockItems, hr, en, t, soundOn, themeMode, cycleTheme, singleKeys, openWindow, startAutoTour, startCoachTour, openCore, setAudience, setLang, setSoundOn, setSingleKeys, copyLink, unlock]);

  const systemCtx = useMemo(() => ({
    unlock, openWindow, openProject, startCoachTour, startAutoTour, closeWindow, soundOn, setSoundOn, copyLink,
    openPalette: () => setPaletteOpen(true),
  }), [unlock, openWindow, openProject, startCoachTour, startAutoTour, closeWindow, soundOn, setSoundOn, copyLink]);
  const core = corePosition(windowSize);

  const activeEntry = lookupReady && projectWin.id ? projectLookup.findProject(projectWin.id, lang) : null;
  const activeProject = activeEntry?.project;
  // screen readers: one persistent live region announces toasts (a region mounted with its text is often skipped)
  const achievement = achQueue[0] ? ACHIEVEMENTS.find((a) => a.id === achQueue[0]) : null;
  const liveText = achievement
    ? `${t("Insignia desbloqueada", "Badge unlocked")}: ${loc(achievement, "title", lang)}. ${loc(achievement, "desc", lang)}`
    : activeToast && !autoTour ? [loc(activeToast, "title", lang), activeToast.text && loc(activeToast, "text", lang)].filter(Boolean).join(". ") : "";

  return (
    <LazyMotion features={loadMotionFeatures} strict>
    <MotionConfig reducedMotion="user">
    <LangContext.Provider value={langCtx}>
    <AudienceContext.Provider value={audienceCtx}>
    <SystemContext.Provider value={systemCtx}>
    <div className="relative w-full h-dvh overflow-hidden" style={{ fontFamily: "'Inter', 'Inter Fallback', sans-serif" }}>

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:rounded-lg focus:px-3 focus:py-2 focus:text-[12px] focus:font-medium focus:bg-[#0d1117] focus:text-white focus:border focus:border-cyan-400/60 focus:shadow-xl focus:outline-hidden"
      >
        {t("Saltar al contenido principal", "Skip to main content")}
      </a>

      <AnimatePresence>
        {!booted && <BootScreen onDone={finishBoot} onChoose={(id) => setAudience(id, { silent: true })} current={audience} />}
      </AnimatePresence>

      <CircuitBackground energized={energized} paused={deskCovered} />
      <TopBar
        scale={uiScale}
        openCount={openCount}
        progress={progress}
        onHome={closeAll}
        onPalette={() => setPaletteOpen(true)}
        onBadges={() => openWindow("badges")}
        onGuide={() => setGuideOpen(true)}
        soundOn={soundOn}
        onToggleSound={() => setSoundOn(!soundOn)}
        themeMode={themeMode}
        onCycleTheme={cycleTheme}
      />

      {/* bounds container for draggable windows */}
      <main id="main-content" tabIndex={-1} ref={boundsRef} className="absolute inset-0 z-10 pointer-events-none outline-hidden">

        {/* CORE: the hexagon of the background becomes a button (control hub). It sits under the hero,
            whose text is click-through, so the hexagon stays clickable wherever nothing interactive covers it */}
        {booted && (
          <button
            data-tour="core"
            onClick={openCore}
            aria-label={t("Abrir el centro de control CORE", "Open the CORE control center")}
            title={t("Centro de control CORE", "CORE control center")}
            className="absolute pointer-events-auto rounded-full group focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus:outline-hidden short:hidden"
            style={{ left: core.x - core.r, top: core.y - core.r, width: core.r * 2, height: core.r * 2 }}
          >
            <span
              className="absolute inset-[14%] rounded-full opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300"
              style={{ boxShadow: `0 0 40px ${CORE}55, inset 0 0 30px ${CORE}33` }}
            />
          </button>
        )}

        {/* hero — scrolls on its own when the screen is too short (landscape phones),
            and reserves room for the top bar and the dock so nothing overlaps */}
        <AnimatePresence>
          {booted && !Object.values(windows).some((w) => w.open && !w.minimized) && !(projectWin.open && !projectWin.minimized) && (
            <Hero
              hr={hr}
              insets={{ top: area.y + 8, bottom: windowSize.height - area.y - area.h + 8 }}
              animateIn={!heroFromShell.current}
              onPrimary={() => openWindow(hr ? "hr" : "projects")}
              onAbout={() => openWindow("about")}
              onCv={() => openWindow("cv")}
              onTour={startAutoTour}
            />
          )}
        </AnimatePresence>

        {/* portfolio windows */}
        <AnimatePresence>
          {booted && allItems.map((it) => {
            const w = windows[it.id];
            if (!w.open) return null;

            const pos = w.maximized
              ? maximizedPos(area)
              : windowPositions[it.id] || centeredPos(area, it.width, isMobile, uiScale);

            return (
              <FloatingWindow
                key={it.id}
                id={it.id}
                title={it.label}
                IconCmp={it.IconCmp}
                accent={it.accent}
                pos={pos}
                scale={uiScale}
                z={w.z}
                isMinimized={w.minimized}
                isMaximized={w.maximized}
                isMobile={isMobile}
                boundsRef={boundsRef}
                onClose={closeWindow}
                onMinimize={minimizeWindow}
                onMaximize={maximizeWindow}
                onFocus={() => bringFront(it.id)}
                switcher={switcherFor(it.id)}
                onSwitch={switchTo}
              >
                {contentFor(it.id)}
              </FloatingWindow>
            );
          })}
        </AnimatePresence>

        {/* project detail floating window */}
        <AnimatePresence>
          {booted && projectWin.open && activeProject && (
            <FloatingWindow
              key={`project-detail-${projectWin.id}`}
              id="project-detail"
              title={hr ? activeEntry.hrTitle : activeEntry.title}
              IconCmp={FolderGit2}
              accent={CORE}
              pos={projectWin.maximized ? maximizedPos(area) : centeredPos(area, PROJECT_WIN_WIDTH, isMobile, uiScale)}
              scale={uiScale}
              z={projectWin.z}
              isMinimized={projectWin.minimized}
              isMaximized={projectWin.maximized}
              isMobile={isMobile}
              boundsRef={boundsRef}
              onClose={closeProject}
              onMinimize={minimizeProject}
              onMaximize={() => setProjectWin((p) => ({ ...p, maximized: !p.maximized }))}
              onFocus={() => bringFront("project")}
            >
              {swap(<ProjectDetailContent project={activeProject} />, <ProjectDetailHRContent project={activeProject} />)}
            </FloatingWindow>
          )}
        </AnimatePresence>
      </main>

      {booted && !(isMobile && keyboardOpen) && <Dock items={dockItems} windows={windows} onToggle={toggleFromDock} onOpenMenu={openCore} hr={hr} scale={uiScale} shortcuts={singleKeys} />}

      <AnimatePresence>
        {coreOpen && (
          <SectionBoundary key="core" name="core-menu" silent resetKey={coreOpen}>
            <Suspense fallback={null}>
              <CoreMenu
                open={coreOpen}
                onClose={() => setCoreOpen(false)}
                origin={core}
                area={area}
                items={allItems}
                isMobile={isMobile}
                windows={windows}
                progress={progress}
                soundOn={soundOn}
                themeMode={themeMode}
                onPalette={() => setPaletteOpen(true)}
                onBadges={() => openWindow("badges")}
                onToggleSound={() => setSoundOn(!soundOn)}
                onCycleTheme={cycleTheme}
                onGuide={() => setGuideOpen(true)}
                onPick={(id) => { setCoreOpen(false); openWindow(id); }}
              />
            </Suspense>
          </SectionBoundary>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {guideOpen && (
          <SectionBoundary key="button-guide" name="button-guide" silent resetKey={guideOpen}>
            <Suspense fallback={null}>
              <ButtonGuideModal
                open={guideOpen}
                onClose={() => setGuideOpen(false)}
                items={allItems}
                onOpenWindow={(id) => openWindow(id)}
                onOpenCore={openCore}
                onOpenPalette={() => setPaletteOpen(true)}
                onToggleSound={() => setSoundOn(!soundOn)}
                onStartAutoTour={startAutoTour}
                onStartCoachTour={startCoachTour}
              />
            </Suspense>
          </SectionBoundary>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {autoTour && autoTour.i < autoTour.steps.length && (
          <AutoTourBar
            tour={autoTour}
            bottom={Math.round(dockSpaceFor(windowSize, uiScale)) + 6}
            onNext={nextAutoStep}
            onTogglePlay={toggleAutoPlay}
            onStop={stopAutoTour}
          />
        )}
      </AnimatePresence>

      {paletteMounted.current && (
        <SectionBoundary name="command-palette" silent resetKey={paletteOpen}>
          <Suspense fallback={null}>
            <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={commands} />
          </Suspense>
        </SectionBoundary>
      )}
      {coachMounted.current && (
        <SectionBoundary name="coach-tour" silent resetKey={coachOpen}>
          <Suspense fallback={null}>
            <CoachTour open={coachOpen} onClose={closeCoach} onFinish={finishCoach} />
          </Suspense>
        </SectionBoundary>
      )}

      <AnimatePresence>
        {achQueue[0] && <AchievementToast key={achQueue[0]} id={achQueue[0]} onDone={popAchievement} />}
      </AnimatePresence>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">{liveText}</div>

      {/* Toast Notification — on phones it sits just above the dock (58px tall + 8px gap) so it never
          covers a window's title bar and its close/minimize controls; top-right card on larger screens */}
      <AnimatePresence>
        {activeToast && !autoTour && (() => {
          const toastAccent = activeToast.accent ?? CORE;
          const isWarm = toastAccent === HR_ACCENT;
          return (
          <m.div
            initial={{ opacity: 0, x: 100, y: 0 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 100 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            role="status"
            data-toast={isWarm ? "warm" : "info"}
            aria-label={t("Notificación guía", "Guide notification")}
            className="fixed top-[56px] sm:top-14 inset-x-2 sm:inset-x-auto sm:right-4 z-[999] sm:w-[415px] short:w-[340px] max-h-[calc(100dvh-145px)] overflow-y-auto rounded-xl border p-3.5 sm:p-4 short:p-3 pointer-events-auto flex flex-col gap-2.5 shadow-2xl select-none"
            style={{
              zoom: uiScale,
              // Distinctive eye-friendly tinted surface so notifications stand out clearly from dark windows
              background: isWarm
                ? "linear-gradient(135deg, rgba(42,35,18,0.97) 0%, rgba(24,22,16,0.97) 100%)"
                : "linear-gradient(135deg, rgba(20,38,58,0.97) 0%, rgba(14,26,42,0.97) 100%)",
              borderColor: `${toastAccent}70`,
              borderLeft: `4px solid ${toastAccent}`,
              boxShadow: `0 16px 38px -10px rgba(0,0,0,0.72), 0 0 24px -8px ${toastAccent}44`,
            }}
          >
            {/* Header row with notification badge + unmistakable "Cerrar" button */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div
                  className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider mb-1.5"
                  style={{
                    background: `${toastAccent}22`,
                    color: toastAccent,
                    fontFamily: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace",
                  }}
                >
                  <Bell size={11} aria-hidden="true" />
                  <span>{t("Notificación guía", "Guide tip")}</span>
                </div>
                <div className="text-[13.5px] font-semibold text-white leading-tight" style={{ fontFamily: "'Space Grotesk', 'Space Grotesk Fallback', sans-serif" }}>
                  {loc(activeToast, "title", lang)}
                </div>
              </div>
              <button
                type="button"
                data-toast-close=""
                onClick={() => setActiveToast(null)}
                className="shrink-0 inline-flex items-center gap-1 min-h-[32px] sm:min-h-[28px] px-2.5 py-1 rounded-lg border border-white/25 bg-white/[0.10] text-[11px] font-medium text-white hover:bg-red-500/25 hover:border-red-400/60 hover:text-red-100 active:scale-95 transition-colors focus-visible:ring-2 focus-visible:ring-white/60 focus:outline-hidden"
                aria-label={t("Cerrar notificación", "Close notification")}
                title={t("Cerrar notificación", "Close notification")}
              >
                <span aria-hidden="true" className="text-[13px] leading-none">×</span>
                <span>{t("Cerrar", "Close")}</span>
              </button>
            </div>

            <div className="flex items-start gap-3">
              {/* Text area */}
              <div className="flex-1 min-w-0 flex flex-col justify-center">
                {activeToast.text && (
                  <p className="text-[12.5px] text-white/85 leading-5">
                    {loc(activeToast, "text", lang)}
                  </p>
                )}
                {activeToast.profiles && (
                  <>
                    <ul className="space-y-1.5 mt-0.5">
                      {activeToast.profiles.map((pr) => {
                        const a = AUDIENCES.find((x) => x.id === pr.id);
                        return (
                          <li key={pr.id} className="flex gap-2 text-[11.5px] leading-5 text-white/85">
                            <a.Icon size={13} className="shrink-0 mt-[3px]" style={{ color: a.color }} />
                            <span><span className="font-medium" style={{ color: a.color }}>{loc(pr, "name", lang)}:</span> {loc(pr, "text", lang)}</span>
                          </li>
                        );
                      })}
                    </ul>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {activeToast.profiles.map((pr) => {
                        const a = AUDIENCES.find((x) => x.id === pr.id);
                        const current = audience === pr.id;
                        return (
                          <button
                            key={pr.id}
                            onClick={() => { setAudience(pr.id); setActiveToast(null); }}
                            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-all hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden"
                            style={current
                              ? { background: a.color, color: "#05070b" }
                              : { border: `1px solid ${a.color}66`, color: a.color, background: `${a.color}12` }}
                          >
                            <a.Icon size={12} /> {t("Ver como", "View as")} {loc(a, "label", lang)}{current && " ✓"}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[10.5px] text-white/70 mt-2 short:hidden" style={{ fontFamily: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace" }}>
                      {t("Puedes cambiarlo cuando quieras desde la barra superior.", "You can change it anytime from the top bar.")}
                    </p>
                  </>
                )}
              </div>

              {/* Image (right side, larger, no contour) */}
              <img
                src="/img/logo_max_andres_160.webp" width={107} height={160} decoding="async"
                alt=""
                onError={(e) => { e.currentTarget.style.visibility = "hidden"; }}
                className="w-11 h-11 sm:w-14 sm:h-14 shrink-0 object-contain select-none self-center short:hidden"
              />
            </div>
          </m.div>
          );
        })()}
      </AnimatePresence>
    </div>
    </SystemContext.Provider>
    </AudienceContext.Provider>
    </LangContext.Provider>
    </MotionConfig>
    </LazyMotion>
  );
}
