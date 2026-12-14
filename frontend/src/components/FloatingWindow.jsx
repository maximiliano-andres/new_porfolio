/* Draggable, minimizable, maximizable window that grows out of its dock icon. */
import { Suspense, useEffect, useLayoutEffect, useState } from "react";
import { m, useMotionValue } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { SectionBoundary, WindowSkeleton } from "./SectionBoundary.jsx";
import { AudienceToggle } from "./audience.jsx";
import { useT } from "../app/context.js";

export function FloatingWindow({
  id, title, IconCmp, accent, pos, scale = 1,
  z, isMinimized, isMaximized, isMobile, boundsRef,
  onClose, onMinimize, onMaximize, onFocus, children,
  switcher = null, onSwitch,
}) {
  const t = useT();
  const collapsedHeight = 44;

  // vector from the window to its dock icon: windows grow out of the dock and shrink back into it.
  // Measured once on mount and again only when the slot changes or the window minimizes — never on every
  // render of the shell (each measurement is a synchronous layout read).
  const measureToDock = () => {
    const iconEl = typeof document !== "undefined"
      ? [...document.querySelectorAll(`[data-dock-id="${id}"]`)].find((el) => el.getBoundingClientRect().width > 0)
      : null;
    if (!iconEl || typeof pos.left !== "number") return { x: 0, y: 40 };
    const r = iconEl.getBoundingClientRect();
    return { x: r.left + r.width / 2 - (pos.left + pos.width / 2), y: r.top + r.height / 2 - (pos.top + 80) };
  };
  const [toDock, setToDock] = useState(measureToDock);
  useLayoutEffect(() => {
    const next = measureToDock();
    setToDock((prev) => (prev.x === next.x && prev.y === next.y ? prev : next));
  }, [pos.left, pos.top, pos.width, isMinimized]); // eslint-disable-line react-hooks/exhaustive-deps

  // phones: swipe the title bar sideways to move between open windows
  const onPanEnd = (_, info) => {
    if (!switcher || Math.abs(info.offset.x) < 60 || Math.abs(info.offset.y) > 40) return;
    onSwitch(info.offset.x < 0 ? switcher.next.id : switcher.prev.id);
  };
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // a new layout slot discards any manual drag offset
  useEffect(() => {
    x.set(0);
    y.set(0);
  }, [pos.left, pos.top, x, y]);

  // 12px traffic lights get an invisible hit area 28px tall. Sideways it grows only up to HALF the gap to the next
  // light (gap-2.5 = 10px on phones → 5px, sm:gap-1.5 = 6px → 3px): wider areas overlapped, and the later light won
  // the overlap, so a click on the right edge of "close" minimized the window (Fitts: neighbours must not share area)
  const dotCls =
    "relative w-3.5 h-3.5 rounded-full inline-flex items-center justify-center text-[9px] font-bold leading-none text-black/75 hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white/60 focus:outline-hidden after:absolute after:-inset-y-2 after:-inset-x-[5px] sm:after:-inset-x-[3px] after:content-['']";

  return (
    <m.div
      data-win={id}
      role="dialog"
      aria-label={title}
      tabIndex={-1} // focus target when the window opens (the focus moves on to its controls with Tab)
      layout="position"
      drag={!isMobile && !isMaximized}
      dragMomentum={false}
      dragConstraints={boundsRef}
      dragElastic={0}
      onPointerDown={onFocus}
      {...(isMinimized ? { inert: "", "aria-hidden": true } : {})}
      initial={{ opacity: 0, scale: 0.15, x: toDock.x, y: toDock.y }}
      animate={{
        opacity: isMinimized ? 0 : 1,
        scale: isMinimized ? 0.1 : 1,
        x: isMinimized ? toDock.x : 0,
        y: isMinimized ? toDock.y : 0,
        height: isMinimized ? collapsedHeight : pos.height ?? "auto",
      }}
      exit={{ opacity: 0, scale: 0.12, x: toDock.x, y: toDock.y, transition: { duration: 0.28, ease: [0.4, 0, 0.6, 1] } }}
      transition={{ type: "spring", stiffness: 340, damping: 30 }}
      className="pointer-events-auto absolute rounded-xl border shadow-2xl overflow-hidden flex flex-col outline-hidden"
      style={{
        x,
        y,
        left: pos.left,
        top: pos.top,
        width: pos.width,
        maxHeight: pos.maxHeight,
        pointerEvents: isMinimized ? "none" : "auto",
        zIndex: z,
        // no backdrop-filter: behind a 95% opaque surface the blur is invisible, yet it would be recomputed every
        // frame over the animated background (BG-1)
        background: "rgba(13,17,23,0.95)",
        borderColor: `${accent}33`,
        boxShadow: `0 20px 60px -15px rgba(0,0,0,0.6), 0 0 0 1px ${accent}14`,
      }}
    >
      {/* title bar */}
      <m.div
        onPanEnd={isMobile && switcher ? onPanEnd : undefined}
        className="flex items-center gap-2 px-3 py-2 sm:py-2.5 border-b select-none shrink-0"
        style={{ borderColor: "rgba(255,255,255,0.08)", cursor: isMobile || isMaximized ? "default" : "grab", zoom: scale, touchAction: isMobile ? "pan-y" : undefined }}
      >
        {isMobile ? (
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onClose(id)}
            aria-label={`${t("Cerrar", "Close")} ${title}`}
            className="inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-lg border border-red-400/35 bg-red-500/15 text-red-200 active:bg-red-500/25 text-[12px] font-medium shrink-0 focus-visible:ring-2 focus-visible:ring-red-300/60 focus:outline-hidden"
          >
            <X size={15} />
            <span>{t("Cerrar", "Close")}</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 mr-1" onPointerDown={(e) => e.stopPropagation()}>
            <button aria-label={`${t("Cerrar", "Close")} ${title}`} title={t("Cerrar", "Close")} onClick={() => onClose(id)} className={`${dotCls} bg-[#ff5f56]`}>
              <span aria-hidden="true">×</span>
            </button>
            <button aria-label={`${t("Minimizar", "Minimize")} ${title}`} title={t("Minimizar", "Minimize")} onClick={() => onMinimize(id)} className={`${dotCls} bg-[#ffbd2e]`}>
              <span aria-hidden="true">−</span>
            </button>
            <button aria-label={`${isMaximized ? t("Restaurar", "Restore") : t("Maximizar", "Maximize")} ${title}`} title={isMaximized ? t("Restaurar tamaño", "Restore size") : t("Ampliar ventana", "Maximize window")} onClick={() => onMaximize(id)} className={`${dotCls} bg-[#27c93f]`}>
              <span aria-hidden="true">{isMaximized ? "⤡" : "+"}</span>
            </button>
          </div>
        )}
        <IconCmp size={14} className="shrink-0" style={{ color: accent }} />
        <span
          className="text-[13px] sm:text-[12.5px] font-medium text-white/90 sm:text-white/85 truncate min-w-0"
          style={{ fontFamily: "'Space Grotesk', 'Space Grotesk Fallback', sans-serif" }}
        >
          {title}
        </span>
        <div className="hidden sm:block ml-auto pl-1 shrink-0">
          <AudienceToggle />
        </div>
      </m.div>
      {isMobile && switcher && !isMinimized && (
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-white/[0.08] shrink-0 text-[11.5px]" style={{ fontFamily: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace" }}>
          <button onClick={() => onSwitch(switcher.prev.id)} className="inline-flex items-center gap-1 min-w-0 min-h-[38px] rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-white/80 active:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden" aria-label={`${t("Ir a", "Go to")} ${switcher.prev.label}`}>
            <ChevronLeft size={15} className="shrink-0" /><span className="truncate">{switcher.prev.label}</span>
          </button>
          <span className="shrink-0 text-white/60 text-[11px]">{switcher.index + 1}/{switcher.total}</span>
          <button onClick={() => onSwitch(switcher.next.id)} className="inline-flex items-center gap-1 min-w-0 min-h-[38px] rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-white/80 active:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden" aria-label={`${t("Ir a", "Go to")} ${switcher.next.label}`}>
            <span className="truncate">{switcher.next.label}</span><ChevronRight size={15} className="shrink-0" />
          </button>
        </div>
      )}
      {(
        // kept mounted while minimized: terminal history, form drafts and in-flight requests survive
        // @container: window contents respond to the window's width, not the viewport's
        <div
          hidden={isMinimized}
          className="@container flex flex-col overflow-y-auto overscroll-contain px-4 py-4 sm:px-5 sm:py-5 flex-1 min-h-0"
          style={{ scrollbarWidth: "thin", zoom: scale }}
        >
          {/* cap line length when a window is maximized on wide/4K screens (ISO 9241-303) */}
          <div className="w-full max-w-[920px] mx-auto flex flex-col flex-1">
            <SectionBoundary name={title}>
              <Suspense fallback={<WindowSkeleton />}>{children}</Suspense>
            </SectionBoundary>
          </div>
        </div>
      )}
    </m.div>
  );
}
