/* CORE control hub: radial menu on desktop, ergonomic labeled Bottom Sheet on mobile. */
import { useEffect, useRef, useState } from "react";
import { m } from "framer-motion";
import { Contrast, HelpCircle, Hexagon, Moon, Search, Sun, Trophy, Volume2, VolumeX, X } from "lucide-react";
import { isTopTrap, useFocusTrap } from "../lib/useFocusTrap.js";
import { CORE, HR_ACCENT } from "../styles/theme.js";
import { useT } from "../app/context.js";

const BTN = 48; // module diameter
const MIN_GAP = 56; // closest two module centres may get (48 px + a little air)
const LABEL_GAP = 84; // room needed for the label under every module
const TOAST_BOTTOM = 120; // the "badge unlocked" toast (opening CORE unlocks one) ends ~120 px from the top

/* n points on a "stadium" (a circle when rx === ry; otherwise two half circles joined by straight sides),
   spaced by equal arc length. An ellipse would have sharp tips where modules bunch up; the stadium's ends keep
   the radius of the short axis. offset: 0 puts the first module at the top, as the circular menu always did */
function stadiumPoints(n, rx, ry, offset) {
  const horizontal = rx >= ry;
  const r = Math.min(rx, ry);
  const L = Math.abs(rx - ry); // half length of the straight sides
  const S = 720;
  const pts = [];
  const cum = [0];
  // walk the outline clockwise from the top centre: in "horizontal" coordinates, then swap axes if needed
  const perim = 4 * L + 2 * Math.PI * r;
  const at = (d) => {
    const segs = [L, Math.PI * r, 2 * L, Math.PI * r, L];
    let p;
    if (d < segs[0]) p = { x: d, y: -r };
    else if ((d -= segs[0]) < segs[1]) { const t = -Math.PI / 2 + d / r; p = { x: L + r * Math.cos(t), y: r * Math.sin(t) }; }
    else if ((d -= segs[1]) < segs[2]) p = { x: L - d, y: r };
    else if ((d -= segs[2]) < segs[3]) { const t = Math.PI / 2 + d / r; p = { x: -L + r * Math.cos(t), y: r * Math.sin(t) }; }
    else p = { x: -L + (d - segs[3]), y: -r };
    return horizontal ? p : { x: -p.y, y: p.x }; // a quarter turn for tall layouts
  };
  for (let k = 0; k <= S; k++) {
    pts.push(at((perim * k) / S));
    if (k) cum.push(cum[k - 1] + Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y));
  }
  const total = cum[S];
  const out = [];
  let k = 0;
  for (let i = 0; i < n; i++) {
    const target = ((i + offset) / n) * total;
    while (k < S - 1 && cum[k + 1] < target) k++;
    const f = cum[k + 1] === cum[k] ? 0 : (target - cum[k]) / (cum[k + 1] - cum[k]);
    out.push({ x: pts[k].x + (pts[k + 1].x - pts[k].x) * f, y: pts[k].y + (pts[k + 1].y - pts[k].y) * f });
  }
  return out;
}
const minDistance = (pts) => {
  let min = Infinity;
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++) min = Math.min(min, Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y));
  return min;
};

/* A circle when the modules fit around it; otherwise the circle is stretched into a stadium along the axis
   with room to spare (a landscape phone has width, not height) until no two modules touch — 12 modules on a
   circle of 70 px were 36 px apart and overlapped. */
function coreLayout(n, area, topReserve) {
  const maxRx = Math.max(BTN, (area.w - LABEL_GAP - 8) / 2);
  const maxRy = Math.max(BTN / 2, (area.h - BTN - 22 - topReserve) / 2);
  const r0 = Math.max(BTN / 2, Math.min(190, maxRx, maxRy));
  let rx = r0;
  let ry = r0;
  let pts = stadiumPoints(n, rx, ry, 0);
  let gap = minDistance(pts);
  const growX = maxRx - rx >= maxRy - ry;
  for (let guard = 0; gap < LABEL_GAP && guard < 200; guard++) {
    if (growX ? rx >= maxRx : ry >= maxRy) break;
    if (growX) rx = Math.min(maxRx, rx + 4);
    else ry = Math.min(maxRy, ry + 4);
    // off the circle, half a step of rotation keeps a module from sitting right on top of the hexagon
    pts = stadiumPoints(n, rx, ry, 0.5);
    gap = minDistance(pts);
  }
  // labels only when they fit; stretching stops at MIN_GAP otherwise would be enough for the icons alone
  return { rx, ry, pts, showLabels: gap >= LABEL_GAP, tight: gap < MIN_GAP };
}

export function CoreMenu({
  open, onClose, origin, area, items, onPick,
  isMobile = false, windows = {}, progress = 0, soundOn = false, themeMode = "dark",
  onPalette, onBadges, onToggleSound, onCycleTheme, onGuide,
}) {
  const t = useT();
  const [hover, setHover] = useState(null);
  const dialogRef = useRef(null);
  useFocusTrap(dialogRef, open, { focusFirst: true, restore: true });
  useEffect(() => {
    if (!open) return;
    setHover(null);
    const onKey = (e) => e.key === "Escape" && isTopTrap(dialogRef) && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;

  if (isMobile) {
    return (
      <m.div
        ref={dialogRef}
        className="fixed inset-0 z-[150] flex items-end justify-center"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        style={{ background: "rgba(3,5,9,0.78)", backdropFilter: "blur(6px)" }}
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={t("Menú completo de secciones", "Full sections menu")}
      >
        <m.div
          onClick={(e) => e.stopPropagation()}
          initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
          transition={{ type: "spring", stiffness: 320, damping: 32 }}
          className="w-full max-h-[86dvh] flex flex-col rounded-t-2xl border-t border-x overflow-hidden shadow-2xl"
          style={{ background: "rgba(10,14,20,0.98)", borderColor: `${CORE}44` }}
        >
          <div className="flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
            <span className="w-10 h-1 rounded-full bg-white/20" />
          </div>
          <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-white/10 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Hexagon size={18} style={{ color: CORE }} />
              <div className="min-w-0">
                <div className="text-[14px] font-semibold text-white truncate" style={{ fontFamily: "'Space Grotesk', 'Space Grotesk Fallback', sans-serif" }}>
                  {t("Menú CORE · Secciones", "CORE Menu · Sections")}
                </div>
                <div className="text-[11px] text-white/60 truncate">
                  {t("Toca cualquier tarjeta para abrirla", "Tap any card to open it")}
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label={t("Cerrar menú", "Close menu")}
              className="inline-flex items-center gap-1 min-h-[42px] px-3 rounded-xl border border-white/15 bg-white/[0.06] text-[12.5px] font-medium text-white/85 active:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden shrink-0"
            >
              <X size={16} />
              <span>{t("Cerrar", "Close")}</span>
            </button>
          </div>

          <div className="overflow-y-auto overscroll-contain px-4 py-3 space-y-3" style={{ scrollbarWidth: "thin" }}>
            {/* Quick tools moved into the thumb zone on mobile */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => { onClose(); onPalette?.(); }}
                className="min-h-[48px] rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-2 flex items-center justify-center gap-2 text-white/85 active:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden"
              >
                <Search size={16} style={{ color: CORE }} />
                <span className="text-[11.5px] font-medium">{t("Buscar", "Search")}</span>
              </button>
              <button
                onClick={() => { onClose(); onBadges?.(); }}
                className="min-h-[48px] rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-2 flex items-center justify-center gap-2 text-white/85 active:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden"
              >
                <Trophy size={16} style={{ color: HR_ACCENT }} />
                <span className="text-[11.5px] font-medium tabular-nums">{t("Insignias", "Badges")} · {progress}%</span>
              </button>
              <button
                onClick={() => onToggleSound?.()}
                aria-pressed={soundOn}
                className="min-h-[48px] rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-2 flex items-center justify-center gap-2 text-white/85 active:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden"
              >
                {soundOn ? <Volume2 size={16} style={{ color: CORE }} /> : <VolumeX size={16} className="text-white/60" />}
                <span className="text-[11.5px] font-medium">{soundOn ? t("Sonido: Sí", "Sound: On") : t("Sonido: No", "Sound: Off")}</span>
              </button>
              <button
                onClick={() => onCycleTheme?.()}
                className="min-h-[48px] rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-2 flex items-center justify-center gap-2 text-white/85 active:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden"
                style={themeMode !== "dark" ? { borderColor: `${HR_ACCENT}aa`, background: `${HR_ACCENT}1f` } : undefined}
              >
                {themeMode === "light" ? (
                  <Sun size={16} style={{ color: "#d97706" }} />
                ) : themeMode === "high" ? (
                  <Contrast size={16} style={{ color: HR_ACCENT }} />
                ) : (
                  <Moon size={16} style={{ color: CORE }} />
                )}
                <span className="text-[11.5px] font-medium">
                  {themeMode === "light"
                    ? t("Tema: Claro", "Theme: Light")
                    : themeMode === "high"
                      ? t("Contraste: Alto", "Contrast: High")
                      : t("Tema: Oscuro", "Theme: Dark")}
                </span>
              </button>
            </div>

            {/* Direct shortcut to the interactive button guide */}
            {onGuide && (
              <button
                onClick={() => { onClose(); onGuide(); }}
                className="w-full min-h-[46px] rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-3.5 py-2.5 flex items-center justify-between gap-3 text-left active:bg-cyan-400/20 focus-visible:ring-2 focus-visible:ring-cyan-300/60 focus:outline-hidden"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <HelpCircle size={18} className="shrink-0" style={{ color: CORE }} />
                  <span className="min-w-0">
                    <span className="block text-[12.5px] font-semibold text-cyan-100">{t("Guía de cada botón", "Guide to every button")}</span>
                    <span className="block text-[11px] text-cyan-200/75 truncate">{t("Explicación rápida de cómo usar cada control", "Quick breakdown of how each control works")}</span>
                  </span>
                </span>
                <span className="text-[11px] font-medium text-cyan-200 shrink-0">{t("Abrir", "Open")} →</span>
              </button>
            )}

            {/* All 14 modules in large 2-column Fitts cards */}
            <div className="grid grid-cols-2 gap-2.5 pb-2">
              {items.map((it) => {
                const isOpen = windows[it.id]?.open && !windows[it.id]?.minimized;
                return (
                  <button
                    key={it.id}
                    data-core-module={it.id}
                    onClick={() => onPick(it.id)}
                    className="relative min-h-[72px] rounded-xl border p-3 text-left flex flex-col justify-between gap-1.5 transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-white/60 focus:outline-hidden"
                    style={{
                      background: isOpen ? `${it.accent}18` : "rgba(255,255,255,0.03)",
                      borderColor: isOpen ? `${it.accent}66` : "rgba(255,255,255,0.12)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                        style={{ background: `${it.accent}22`, color: it.accent }}
                      >
                        <it.IconCmp size={17} />
                      </span>
                      {isOpen && (
                        <span className="text-[9.5px] uppercase tracking-wider px-1.5 py-0.5 rounded-full font-medium" style={{ background: `${it.accent}25`, color: it.accent, fontFamily: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace" }}>
                          {t("Abierta", "Open")}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-white leading-tight truncate" style={{ fontFamily: "'Space Grotesk', 'Space Grotesk Fallback', sans-serif" }}>
                        {it.label}
                      </div>
                      {it.desc && (
                        <div className="text-[11px] text-white/65 leading-snug line-clamp-2 mt-0.5">
                          {it.desc}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </m.div>
      </m.div>
    );
  }

  // keeps the top modules clear of the "badge unlocked" toast
  const topReserve = Math.max(16, TOAST_BOTTOM - area.y);
  const { rx, ry, pts, showLabels } = coreLayout(items.length, area, topReserve);
  const half = showLabels ? LABEL_GAP / 2 : BTN / 2; // half the width of a module (icon, or icon + label)
  // centre clamped so every module (and its label) stays inside the desk area
  const cx = Math.min(Math.max(origin.x, area.x + rx + half + 4), area.x + area.w - rx - half - 4);
  const cy = Math.min(Math.max(origin.y, area.y + topReserve + ry + BTN / 2), area.y + area.h - ry - BTN / 2 - 22);
  const label = hover ? items.find((it) => it.id === hover)?.label : null;
  // a flat (or narrow) stadium leaves less room for the hexagon in the middle
  const hexSize = Math.round(Math.max(28, Math.min(64, 2 * Math.min(rx, ry) - BTN - 8)));
  const compactCenter = hexSize < 64;

  return (
    <m.div
      ref={dialogRef}
      className="fixed inset-0 z-[95]"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{ background: `radial-gradient(circle at ${cx}px ${cy}px, rgba(34,211,238,0.12), transparent 45%), rgba(3,5,9,0.93)`, backdropFilter: "blur(6px)" }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t("Centro de control CORE", "CORE control center")}
    >
      <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
        {items.map((it, i) => (
          <m.line
            key={it.id}
            x1={cx} y1={cy} x2={cx + pts[i].x} y2={cy + pts[i].y}
            stroke={it.accent} strokeOpacity={hover === it.id ? 0.9 : 0.35} strokeWidth={hover === it.id ? 2 : 1.2}
            strokeDasharray="4 5"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, delay: i * 0.025 }}
          />
        ))}
      </svg>
      <div
        className="absolute flex flex-col items-center justify-center text-center pointer-events-none"
        style={{ left: cx - 70, top: cy - 70, width: 140, height: 140 }}
      >
        <Hexagon size={hexSize} strokeWidth={1} style={{ color: CORE, filter: `drop-shadow(0 0 12px ${CORE})` }} aria-hidden="true" />
        <span
          className={`mt-1 text-[10.5px] text-white/80 max-w-[130px] leading-4 ${compactCenter && showLabels ? "sr-only" : ""}`}
          style={{ fontFamily: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace" }}
        >
          {label || t("CORE · elige un módulo", "CORE · pick a module")}
        </span>
      </div>
      {items.map((it, i) => (
        <m.button
          key={it.id}
          onClick={(e) => { e.stopPropagation(); onPick(it.id); }}
          onPointerEnter={() => setHover(it.id)}
          onPointerLeave={() => setHover(null)}
          onFocus={() => setHover(it.id)}
          aria-label={it.label}
          data-core-module={it.id}
          initial={{ x: 0, y: 0, scale: 0.2, opacity: 0 }}
          animate={{ x: pts[i].x, y: pts[i].y, scale: 1, opacity: 1 }}
          exit={{ x: 0, y: 0, scale: 0.2, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 22, delay: i * 0.025 }}
          className="absolute flex flex-col items-center focus:outline-hidden group"
          style={{ left: cx - half, top: cy - BTN / 2, width: half * 2 }}
        >
          <span
            className="w-12 h-12 rounded-full border flex items-center justify-center transition-all group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-white/60"
            style={{ borderColor: `${it.accent}88`, background: "rgba(10,14,20,0.95)", color: it.accent, boxShadow: hover === it.id ? `0 0 18px ${it.accent}88` : "none" }}
          >
            <it.IconCmp size={18} />
          </span>
          {showLabels && (
            <span className="mt-1.5 max-w-[84px] truncate text-[10px] text-white/75" style={{ fontFamily: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace" }}>{it.label}</span>
          )}
        </m.button>
      ))}
    </m.div>
  );
}
