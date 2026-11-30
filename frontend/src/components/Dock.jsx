/* Bottom dock: desktop 9-icon dock with Fitts edge extension + mobile ergonomic 5-button labeled bar. */
import { memo } from "react";
import { FileText, FolderGit2, Hexagon, Mail, User, Users } from "lucide-react";
import { circuit } from "../lib/circuitStore.js";
import { prefetchWindow } from "../windows/lazy.js";
import { useT } from "../app/context.js";
import { CORE, HR_ACCENT, LANG } from "../styles/theme.js";

// hovering/focusing an icon lights its circuit trace and preloads the window's code
const hoverOn = (id) => { circuit.hover(id); prefetchWindow(id); };
const hoverOff = () => circuit.hover(null);
/* Fitts (desktop): each icon's hit area (an invisible ::after) runs down to the screen edge, so a fast flick down
   can't miss, and sideways it fills half the gap to its neighbours. Hovering lifts the icon 4px, so its area grows
   4px more to prevent edge flicker. */
const DOCK_HIT =
  "after:absolute after:content-[''] after:top-0 after:-inset-x-[3px] after:-bottom-[26px] hover:after:-bottom-[30px]";

/* shortcuts: false when the visitor turned the single-key shortcuts off (then they aren't advertised) */
export const Dock = memo(function Dock({ items, windows, onToggle, onOpenMenu, hr = false, scale = 1, shortcuts = true }) {
  const t = useT();

  const mobileTabs = [
    hr
      ? { id: "hr", label: t("RRHH", "HR"), IconCmp: Users, accent: HR_ACCENT }
      : { id: "projects", label: t("Proyectos", "Projects"), IconCmp: FolderGit2, accent: LANG.node.c1 },
    { id: "about", label: t("Sobre mí", "About"), IconCmp: User, accent: CORE },
    { id: "__menu__", label: t("Menú", "Menu"), IconCmp: Hexagon, accent: CORE, isMenu: true },
    { id: "cv", label: "CV", IconCmp: FileText, accent: CORE },
    { id: "contact", label: t("Contacto", "Contact"), IconCmp: Mail, accent: LANG.node.c2 },
  ];

  return (
    <nav
      data-tour="dock"
      aria-label={t("Navegación principal", "Main navigation")}
      className="fixed bottom-2 sm:bottom-4 left-2 right-2 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-[100] rounded-2xl border pointer-events-auto sm:max-w-[calc(100vw-16px)] p-1.5 sm:p-2"
      style={{
        zoom: scale,
        background: "rgba(10,14,20,0.92)",
        backdropFilter: "blur(16px)",
        borderColor: "rgba(255,255,255,0.14)",
        boxShadow: "0 12px 40px -10px rgba(0,0,0,0.7)",
      }}
    >
      {/* Mobile (<640px): Fitts-compliant 5-button bar with visible labels in the natural thumb zone */}
      <div className="flex sm:hidden items-stretch gap-1 w-full">
        {mobileTabs.map((tab) => {
          if (tab.isMenu) {
            return (
              <button
                key={tab.id}
                data-tour="core-mobile"
                onClick={() => onOpenMenu?.()}
                aria-label={t("Abrir menú completo de secciones y herramientas", "Open full sections and tools menu")}
                className="relative flex-1 min-w-0 min-h-[52px] py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-1 border transition-all active:scale-95 focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus:outline-hidden"
                style={{
                  background: `linear-gradient(180deg, ${CORE}26, ${CORE}12)`,
                  borderColor: `${CORE}66`,
                  boxShadow: `0 0 18px -4px ${CORE}55`,
                }}
              >
                <tab.IconCmp size={20} style={{ color: CORE }} />
                <span
                  className="text-[10.5px] leading-none font-semibold truncate max-w-full"
                  style={{ color: CORE, fontFamily: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace" }}
                >
                  {tab.label}
                </span>
              </button>
            );
          }
          const w = windows[tab.id];
          const active = w?.open && !w?.minimized;
          return (
            <button
              key={tab.id}
              data-dock-id={tab.id}
              onClick={() => onToggle(tab.id)}
              onPointerEnter={() => prefetchWindow(tab.id)}
              aria-label={tab.label}
              aria-pressed={active}
              className="relative flex-1 min-w-0 min-h-[52px] py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-all active:scale-95 focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden"
              style={{
                background: active ? `${tab.accent}22` : "transparent",
              }}
            >
              <tab.IconCmp
                size={19}
                style={{ color: active ? tab.accent : "rgba(255,255,255,0.78)" }}
              />
              <span
                className="text-[10.5px] leading-none font-medium truncate max-w-full"
                style={{ color: active ? "#ffffff" : "rgba(255,255,255,0.72)" }}
              >
                {tab.label}
              </span>
              {w?.open && (
                <span
                  className="absolute top-1 right-1/2 translate-x-1/2 w-1.5 h-1.5 rounded-full"
                  style={{ background: tab.accent }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Desktop (sm+): classic 9-icon dock with shortcuts and circuit trace hover */}
      <div className="hidden sm:flex items-center gap-1.5">
        {items.map((it, i) => {
          const w = windows[it.id];
          const active = w?.open && !w?.minimized;
          return (
            <button
              key={it.id}
              data-dock-id={it.id}
              onClick={() => onToggle(it.id)}
              onPointerEnter={() => hoverOn(it.id)}
              onPointerLeave={hoverOff}
              onFocus={() => hoverOn(it.id)}
              onBlur={hoverOff}
              aria-label={it.label}
              aria-keyshortcuts={shortcuts ? String(i + 1) : undefined}
              aria-pressed={active}
              className={`group relative flex flex-col items-center justify-center w-11 h-11 shrink-0 rounded-xl transition-all duration-200 focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden hover:-translate-y-1 ${DOCK_HIT}`}
              style={{
                background: active ? `${it.accent}22` : "transparent",
              }}
              title={shortcuts ? `${it.label} (${i + 1})` : it.label}
            >
              <it.IconCmp
                size={18}
                style={{ color: active ? it.accent : "rgba(255,255,255,0.65)" }}
              />
              <span
                className="absolute -top-1.5 w-1 h-1 rounded-full"
                style={{ background: w?.open ? it.accent : "transparent" }}
              />
              <span
                className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md px-2 py-1 text-[10px] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
                style={{
                  background: "rgba(10,14,20,0.95)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  color: "rgba(255,255,255,0.85)",
                  fontFamily: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace",
                }}
              >
                {it.label}{shortcuts && <span className="text-white/60"> {i + 1}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
});
