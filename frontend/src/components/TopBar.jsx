/* Top bar: live-ish system metrics, exploration progress, search, guide, sound and profile toggle. */
import { memo, useCallback, useEffect, useState } from "react";
import { Contrast, Cpu, Gauge, Github, HelpCircle, Home, Linkedin, MemoryStick, Moon, Search, ShieldCheck, Sun, Trophy, Volume2, VolumeX, Zap } from "lucide-react";
import { AudienceToggle, LangToggle } from "./audience.jsx";
import { useAudience, useT } from "../app/context.js";
import { CORE, HR_ACCENT, LANG, SOCIAL_LINKS } from "../styles/theme.js";

const MONO = { fontFamily: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace" };

/* Isolated so the 2.2 s simulated-load tick only re-renders this strip (and pauses on < lg where it is hidden). */
const LiveMetrics = memo(function LiveMetrics({ openCount }) {
  const t = useT();
  const loadFor = useCallback((n) => ({
    cpu: Math.min(96, 6 + n * 9 + Math.round(Math.random() * 5)),
    mem: Math.min(94, 18 + n * 6 + Math.round(Math.random() * 3)),
    lat: 5 + Math.round(Math.random() * 4) + n,
  }), []);
  const [stats, setStats] = useState(() => loadFor(openCount));
  useEffect(() => {
    setStats(loadFor(openCount));
    const mq = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(min-width: 1024px)") : null;
    if (mq && !mq.matches) return;
    const tick = () => {
      if (document.hidden || (mq && !mq.matches)) return;
      setStats(loadFor(openCount));
    };
    const iv = setInterval(tick, 2200);
    return () => clearInterval(iv);
  }, [openCount, loadFor]);
  const item = (Icon, label, val, unit, color) => (
    <div className="flex items-center gap-1.5" style={MONO}>
      <Icon size={12} style={{ color }} />
      <span className="text-[10.5px] text-white/60">{label}</span>
      <span className="text-[10.5px] tabular-nums" style={{ color }}>{val}{unit}</span>
    </div>
  );
  return (
    <div data-live className="hidden lg:flex items-center gap-4 pointer-events-auto" title={t("Carga simulada: cada ventana abierta es un proceso", "Simulated load: every open window is a process")}>
      {item(Cpu, "CPU", stats.cpu, "%", LANG.python.c2)}
      {item(MemoryStick, "MEM", stats.mem, "%", LANG.node.c2)}
      {item(Gauge, "LAT", stats.lat, "ms", LANG.java.c1)}
      {item(Zap, "PROC", openCount, "", CORE)}
      {item(ShieldCheck, "TLS", "OK", "", CORE)}
    </div>
  );
});

/* Isolated clock: only re-renders when the displayed minute actually changes. */
const LiveClock = memo(function LiveClock() {
  const t = useT();
  const locale = t("es-CL", "en-US");
  const format = (d) => d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const [label, setLabel] = useState(() => format(new Date()));
  useEffect(() => {
    const sync = () => {
      if (document.hidden) return;
      const next = new Date().toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
      setLabel((prev) => (prev === next ? prev : next));
    };
    sync();
    const iv = setInterval(sync, 15000);
    return () => clearInterval(iv);
  }, [locale]);
  return (
    <div data-live className="hidden sm:block text-[10.5px] text-white/60" style={MONO}>
      {label}
    </div>
  );
});

/* metrics follow what the visitor does: every open window is a "process" that adds load */
export function TopBar({ scale = 1, openCount = 0, progress = 0, onHome, onPalette, onBadges, onGuide, soundOn, onToggleSound, themeMode = "dark", onCycleTheme }) {
  const t = useT();
  const { audience } = useAudience();
  /* Fitts: desktop 28px pills / mobile 36px+ pills whose invisible ::after hit area reaches the top edge
     of the screen and fills half the gap to each neighbour without overlapping.
     No `inline-flex` here: callers pass `inline-flex` or `hidden sm:inline-flex` so display never overrides `hidden`. */
  const iconBtn = "relative items-center justify-center gap-1.5 h-9 sm:h-7 min-w-[36px] sm:min-w-[28px] rounded-full border border-white/20 sm:border-white/10 bg-[#0d131c]/90 sm:bg-black/40 px-2.5 sm:px-2 text-white/80 sm:text-white/70 hover:text-white hover:border-white/30 transition-colors focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden after:absolute after:content-[''] after:-top-3 after:-bottom-[3px] after:-inset-x-[3px] sm:after:-inset-x-[5px]";
  const guideBtn = "relative inline-flex items-center justify-center gap-1.5 h-9 sm:h-7 rounded-full border border-cyan-400/40 bg-cyan-400/12 px-3 sm:px-2.5 text-[11.5px] sm:text-[10.5px] font-medium text-cyan-200 hover:bg-cyan-400/20 hover:border-cyan-300/60 hover:text-white transition-colors focus-visible:ring-2 focus-visible:ring-cyan-300/60 focus:outline-hidden after:absolute after:content-[''] after:-top-3 after:-bottom-[3px] after:-inset-x-[3px] sm:after:-inset-x-[5px]";
  // GitHub / LinkedIn (desktop): same reach to the top edge. Their -m-1.5 already makes the two boxes touch,
  // so their areas don't grow sideways
  const socialHit = "relative after:absolute after:content-[''] after:inset-x-0 after:-top-3 after:-bottom-[3px]";
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  return (
    <header
      className="fixed top-0 inset-x-0 z-[90] flex items-center justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-6 py-2 pointer-events-none"
      style={{ zoom: scale, background: "linear-gradient(to bottom, rgba(5,7,11,0.86), rgba(5,7,11,0.35) 75%, transparent)" }}
    >
      <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto min-w-0">
        {openCount > 0 && onHome && (
          <button
            type="button"
            onClick={onHome}
            className={`inline-flex ${iconBtn}`}
            aria-label={t("Volver a la portada principal", "Return to home screen")}
            title={t("Cerrar ventanas y volver al inicio", "Close windows and go home")}
          >
            <Home size={14} className="shrink-0" style={{ color: CORE }} />
            <span className="hidden sm:inline text-[10.5px] font-medium" style={MONO}>{t("Inicio", "Home")}</span>
          </button>
        )}
        <button
          data-tour="guide"
          onClick={onGuide}
          className={guideBtn}
          aria-label={t("Abrir guía de botones y controles", "Open button and controls guide")}
          title={t("Guía de botones: qué hace cada control", "Button guide: what every control does")}
        >
          <HelpCircle size={14} className="shrink-0" style={{ color: CORE }} />
          <span style={MONO}>{t("Guía", "Guide")}</span>
        </button>
      </div>
      {audience !== "rrhh" && <LiveMetrics openCount={openCount} />}
      <div className="flex items-center gap-1.5 sm:gap-2.5 pointer-events-auto shrink-0">
        <button data-live data-tour="progress" onClick={onBadges} className={`hidden sm:inline-flex ${iconBtn}`} aria-label={t(`Exploración ${progress}%. Ver insignias`, `Explored ${progress}%. View badges`)} title={t("Progreso de exploración e insignias", "Exploration progress and badges")}>
          <Trophy size={13} style={{ color: HR_ACCENT }} />
          <span className="hidden sm:block w-10 h-1 rounded-full bg-white/10 overflow-hidden">
            <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${progress}%`, background: HR_ACCENT }} />
          </span>
          <span className="text-[10px] tabular-nums" style={MONO}>{progress}%</span>
        </button>
        <button data-tour="palette" onClick={onPalette} className={`hidden sm:inline-flex ${iconBtn}`} aria-label={t("Buscar o ejecutar un comando", "Search or run a command")} aria-keyshortcuts="Control+K Meta+K" title={t("Buscar (Ctrl+K)", "Search (Ctrl+K)")}>
          <Search size={13} />
          {!import.meta.env.SSR && <kbd className="hidden md:inline text-[9.5px] text-white/60" style={MONO}>{isMac ? "⌘K" : "Ctrl K"}</kbd>}
        </button>
        <button data-live onClick={onToggleSound} className={`hidden sm:inline-flex ${iconBtn}`} aria-pressed={soundOn} aria-label={soundOn ? t("Desactivar sonidos", "Turn sounds off") : t("Activar sonidos", "Turn sounds on")} title={soundOn ? t("Sonidos activados", "Sounds on") : t("Sonidos desactivados", "Sounds off")}>
          {soundOn ? <Volume2 size={13} style={{ color: CORE }} /> : <VolumeX size={13} />}
        </button>
        {onCycleTheme && (
          <button
            data-live
            onClick={onCycleTheme}
            className={`hidden sm:inline-flex ${iconBtn}`}
            aria-label={
              themeMode === "light"
                ? t("Tema: Claro. Pulsar para alto contraste", "Theme: Light. Click for high contrast")
                : themeMode === "high"
                  ? t("Tema: Alto contraste. Pulsar para modo oscuro", "Theme: High contrast. Click for dark mode")
                  : t("Tema: Oscuro. Pulsar para modo claro", "Theme: Dark. Click for light mode")
            }
            title={
              themeMode === "light"
                ? t("Modo claro (clic → alto contraste)", "Light mode (click → high contrast)")
                : themeMode === "high"
                  ? t("Alto contraste (clic → modo oscuro)", "High contrast (click → dark mode)")
                  : t("Modo oscuro (clic → modo claro)", "Dark mode (click → light mode)")
            }
          >
            {themeMode === "light" ? (
              <Sun size={13} style={{ color: "#d97706" }} />
            ) : themeMode === "high" ? (
              <Contrast size={13} style={{ color: HR_ACCENT }} />
            ) : (
              <Moon size={13} />
            )}
          </button>
        )}
        <div data-tour="lang"><LangToggle edge /></div>
        {/* On mobile home screen, the large Hero profile card is already visible; show compact switch when a window is open */}
        <div data-tour="audience" className={openCount === 0 ? "hidden sm:block" : ""}><AudienceToggle edge /></div>
        <div className="hidden sm:flex items-center gap-3 pl-1 pr-3 border-r border-white/10">
          <a
            href={SOCIAL_LINKS.github}
            target="_blank"
            rel="noopener noreferrer"
            title={t("Ver GitHub", "View GitHub")}
            aria-label={t("Ver GitHub", "View GitHub")}
            className={`p-1.5 -m-1.5 text-white/65 hover:text-white transition-colors focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden rounded-sm ${socialHit}`}
          >
            <Github size={15} />
          </a>
          <a
            href={SOCIAL_LINKS.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            title={t("Ver LinkedIn", "View LinkedIn")}
            aria-label={t("Ver LinkedIn", "View LinkedIn")}
            className={`p-1.5 -m-1.5 text-white/65 hover:text-white transition-colors focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden rounded-sm ${socialHit}`}
          >
            <Linkedin size={15} />
          </a>
        </div>
        <LiveClock />
      </div>
    </header>
  );
}
