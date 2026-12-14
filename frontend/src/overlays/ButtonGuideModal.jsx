/* Interactive guide explaining every button and control in the portfolio, with "Try it" actions. */
import { useEffect, useRef, useState } from "react";
import { m } from "framer-motion";
import {
  ChevronLeft, Code2, Compass, FileText, FolderGit2, Github, HelpCircle,
  Hexagon, Home, Languages, Mail, Pause, Play, Search, Trophy, User, Users, Volume2, X,
} from "lucide-react";
import { isTopTrap, useFocusTrap } from "../lib/useFocusTrap.js";
import { useAudience, useLang, useT } from "../app/context.js";
import { CORE, HR_ACCENT, LANG } from "../styles/theme.js";

export function ButtonGuideModal({
  open, onClose, items = [], onOpenWindow, onOpenCore, onOpenPalette,
  onToggleSound, onStartAutoTour, onStartCoachTour,
}) {
  const t = useT();
  const { lang, setLang } = useLang();
  const { audience, setAudience } = useAudience();
  const hr = audience === "rrhh";
  const [tab, setTab] = useState("topbar");
  const panelRef = useRef(null);
  useFocusTrap(panelRef, open, { focusFirst: true, restore: true });

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape" && isTopTrap(panelRef)) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const runAndClose = (fn) => {
    onClose();
    fn?.();
  };

  const tabs = [
    { id: "topbar", label: t("Barra superior", "Top bar") },
    { id: "hero", label: t("Portada", "Home") },
    { id: "dock", label: t("Dock y Menú", "Dock & Menu") },
    { id: "windows", label: t("Ventanas", "Windows") },
  ];

  const topbarItems = [
    {
      id: "audience",
      Icon: hr ? Users : Code2,
      accent: hr ? HR_ACCENT : CORE,
      name: t("TI / RRHH", "TECH / HR"),
      what: t(
        "Cambia el lenguaje de todo el portafolio entre técnico (arquitectura, stack, métricas) y de negocio (logros claros sin tecnicismos).",
        "Switches the entire portfolio between technical language (architecture, stack, metrics) and business language (clear outcomes without jargon)."
      ),
      tip: t("Úsalo en cualquier momento; tus ventanas abiertas se actualizan al instante.", "Use it anytime; open windows update immediately."),
      actionLabel: hr ? t("Cambiar a TI", "Switch to TECH") : t("Cambiar a RRHH", "Switch to HR"),
      action: () => setAudience(hr ? "ti" : "rrhh"),
    },
    {
      id: "lang",
      Icon: Languages,
      accent: "#e2e8f0",
      name: "ES / EN",
      what: t("Traduce todos los textos, botones, ventanas y proyectos entre Español e Inglés.", "Translates all copy, buttons, windows and projects between Spanish and English."),
      tip: t("Mantiene tu progreso y las secciones abiertas.", "Keeps your progress and open sections intact."),
      actionLabel: lang === "es" ? "Switch to EN" : "Cambiar a ES",
      action: () => setLang(lang === "es" ? "en" : "es"),
    },
    {
      id: "home",
      Icon: Home,
      accent: CORE,
      name: t("Inicio (cuando hay ventanas)", "Home (when windows are open)"),
      what: t("Cierra las ventanas abiertas y te devuelve al instante a la portada principal.", "Closes open windows and returns you straight to the home screen."),
      tip: t("Aparece arriba a la izquierda apenas abres cualquier sección.", "Appears at the top-left as soon as you open any section."),
    },
    {
      id: "guide",
      Icon: HelpCircle,
      accent: CORE,
      name: t("Guía (?)", "Guide (?)"),
      what: t("Abre este manual interactivo con la explicación de cada botón del sitio.", "Opens this interactive manual explaining every button on the site."),
      tip: t("Siempre está visible arriba a la izquierda por si necesitas ayuda.", "Always visible at the top-left whenever you need a refresher."),
    },
    {
      id: "palette",
      Icon: Search,
      accent: CORE,
      name: t("Buscar (Ctrl+K)", "Search (Ctrl+K)"),
      what: t("Abre la paleta de búsqueda rápida para saltar directo a cualquier proyecto, sección o acción.", "Opens the quick command palette to jump straight to any project, section or action."),
      tip: t("En móvil la encuentras dentro del botón Menú. Prueba escribir «cv» o «contacto».", "On mobile it lives inside the Menu button. Try typing “cv” or “contact”."),
      actionLabel: t("Abrir buscador", "Open search"),
      action: () => runAndClose(onOpenPalette),
    },
    {
      id: "badges",
      Icon: Trophy,
      accent: HR_ACCENT,
      name: t("Progreso e Insignias (%)", "Progress & Badges (%)"),
      what: t("Muestra cuánto del portafolio has explorado y las 15 insignias desbloqueables.", "Shows how much of the portfolio you've explored and the 15 unlockable badges."),
      tip: t("En móvil está dentro del botón Menú. Ideal para ver qué secciones te faltan.", "On mobile it's inside the Menu button. Great to see what's left to explore."),
      actionLabel: t("Ver insignias", "View badges"),
      action: () => runAndClose(() => onOpenWindow?.("badges")),
    },
    {
      id: "sound",
      Icon: Volume2,
      accent: LANG.node.c2,
      name: t("Sonido", "Sound"),
      what: t("Activa o desactiva los efectos sutiles de audio al interactuar con botones y ventanas.", "Turns subtle UI audio feedback on or off when interacting with buttons and windows."),
      tip: t("Opcional; viene silenciado por defecto y tu preferencia se guarda en tu navegador.", "Optional; muted by default and saved locally in your browser."),
      actionLabel: t("Alternar sonido", "Toggle sound"),
      action: () => onToggleSound?.(),
    },
  ];

  const heroItems = [
    {
      id: "primary",
      Icon: hr ? Users : FolderGit2,
      accent: hr ? HR_ACCENT : CORE,
      name: hr ? t("Ficha para RRHH", "Recruiter summary") : t("Ver proyectos", "View projects"),
      what: hr
        ? t("Abre la ficha ejecutiva con «¿Encajo con tu oferta?», Screening Express, resumen ATS, vCard y códigos QR listos para escanear.", "Opens the executive summary with “Do I fit your role?”, Express Screening, ATS summary, vCard and ready-to-scan QR codes.")
        : t("Abre el catálogo de casos de estudio reales (Push HR, BiceVida, PUMA, GyG, IACC) con enfoque técnico y métricas.", "Opens real case studies (Push HR, BiceVida, PUMA, GyG, IACC) with technical details and metrics."),
      tip: t("Es el punto de partida recomendado al entrar al portafolio.", "Recommended starting point when visiting the portfolio."),
      actionLabel: t("Abrir ahora", "Open now"),
      action: () => runAndClose(() => onOpenWindow?.(hr ? "hr" : "projects")),
    },
    {
      id: "about",
      Icon: User,
      accent: CORE,
      name: t("Sobre mí", "About me"),
      what: t("Presentación personal, experiencia clave y cómo trabajo en equipo.", "Personal introduction, core experience and how I work with teams."),
      tip: t("Lectura rápida de menos de 1 minuto.", "Quick read under 1 minute."),
      actionLabel: t("Abrir", "Open"),
      action: () => runAndClose(() => onOpenWindow?.("about")),
    },
    {
      id: "cv",
      Icon: FileText,
      accent: CORE,
      name: t("Ver CV", "View CV"),
      what: t("Abre el visor del currículum completo (2 páginas) adaptado a celular y escritorio, con descarga en PDF.", "Opens the 2-page resume viewer tailored for phone and desktop, with PDF download."),
      tip: t("No necesitas salir del sitio para leerlo ni para descargarlo.", "Read it or download the PDF without leaving the site."),
      actionLabel: t("Ver CV", "View CV"),
      action: () => runAndClose(() => onOpenWindow?.("cv")),
    },
    {
      id: "tour60",
      Icon: Play,
      accent: HR_ACCENT,
      name: t("Recorrido de 60 s", "60-second tour"),
      what: t("Inicia una visita guiada automática y narrada que abre las ventanas más importantes por ti.", "Starts an automatic narrated walkthrough that opens the key windows for you."),
      tip: t("Ideal si tienes poco tiempo: puedes pausar, avanzar o detenerlo cuando quieras.", "Ideal if you're short on time: pause, skip or stop anytime."),
      actionLabel: t("Iniciar recorrido", "Start tour"),
      action: () => runAndClose(onStartAutoTour),
    },
    {
      id: "social",
      Icon: Github,
      accent: "#60a5fa",
      name: "LinkedIn / GitHub",
      what: t("Abren mis perfiles profesionales externos en una nueva pestaña.", "Open my external professional profiles in a new tab."),
      tip: t("Úsalos para revisar repositorios de código o conectar directamente.", "Use them to inspect real repositories or connect directly."),
    },
  ];

  const windowItems = [
    {
      id: "close-win",
      Icon: X,
      accent: "#f87171",
      name: t("Controles de ventana (× · − · +)", "Window controls (× · − · +)"),
      what: t("Cierra (×), minimiza (−) o amplía (+) la ventana actual. También puedes cerrar con la tecla Esc.", "Closes (×), minimizes (−) or maximizes (+) the active window. You can also press Esc to close."),
      tip: t("En móvil aparece como un botón grande «Cerrar» arriba a la izquierda.", "On mobile it appears as a large “Close” button at the top-left."),
    },
    {
      id: "switch-win",
      Icon: ChevronLeft,
      accent: CORE,
      name: t("Cambiar entre ventanas (‹ › / deslizar)", "Switch windows (‹ › / swipe)"),
      what: t("Cuando tienes más de una sección abierta en móvil, te permite pasar de una a otra sin cerrar nada.", "When multiple sections are open on mobile, lets you move between them without closing anything."),
      tip: t("También puedes deslizar la barra superior de la ventana hacia la izquierda o derecha.", "You can also swipe the window's title bar left or right."),
    },
    {
      id: "autotour-ctrl",
      Icon: Pause,
      accent: HR_ACCENT,
      name: t("Controles del recorrido de 60 s", "60-second tour controls"),
      what: t("Pausar/Reanudar (⏸/▶), Siguiente paso (⏭) y Terminar (✕) en la barra inferior durante el recorrido automático.", "Pause/Resume (⏸/▶), Next step (⏭) and End (✕) on the bottom bar during the walkthrough."),
      tip: t("Si quieres leer con calma una ventana, pulsa Pausar.", "Tap Pause whenever you want more time to read a window."),
    },
    {
      id: "core-hub",
      Icon: Hexagon,
      accent: CORE,
      name: t("Botón Menú (14 módulos)", "Menu button (14 modules)"),
      what: t("Muestra los 14 módulos del portafolio juntos (incluyendo Mi CV, Simulador, Notas técnicas y Cómo está hecho).", "Shows all 14 portfolio modules together (including My CV, Simulator, Tech notes and How it's built)."),
      tip: t("Visible siempre en la barra inferior tanto en PC (al final) como en móvil (al centro).", "Always visible in the bottom bar on both desktop (at the end) and mobile (in the center)."),
      actionLabel: t("Abrir Menú", "Open Menu"),
      action: () => runAndClose(onOpenCore),
    },
  ];

  const renderCard = (entry) => (
    <div
      key={entry.id}
      className="rounded-xl border border-white/12 bg-white/[0.03] p-3.5 flex flex-col gap-2"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: `${entry.accent}22`, color: entry.accent }}
          >
            <entry.Icon size={18} />
          </span>
          <div className="min-w-0">
            <div className="text-[13.5px] font-semibold text-white leading-tight" style={{ fontFamily: "'Space Grotesk', 'Space Grotesk Fallback', sans-serif" }}>
              {entry.name}
            </div>
          </div>
        </div>
        {entry.action && (
          <button
            onClick={entry.action}
            className="shrink-0 min-h-[36px] px-3 rounded-lg border text-[11.5px] font-medium transition-colors active:scale-95 focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden"
            style={{ borderColor: `${entry.accent}55`, background: `${entry.accent}18`, color: entry.accent }}
          >
            {entry.actionLabel}
          </button>
        )}
      </div>
      <p className="text-[12.5px] text-white/80 leading-relaxed">{entry.what}</p>
      {entry.tip && (
        <p className="text-[11.5px] text-white/55 leading-relaxed">
          <span className="text-cyan-300/85 font-medium">{t("Tip:", "Tip:")}</span> {entry.tip}
        </p>
      )}
    </div>
  );

  return (
    <m.div
      className="fixed inset-0 z-[280] flex items-end sm:items-center justify-center sm:p-4"
      style={{ background: "rgba(3,5,9,0.78)", backdropFilter: "blur(6px)" }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <m.div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t("Guía específica de botones", "Button-by-button guide")}
        onClick={(e) => e.stopPropagation()}
        initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 30 }}
        className="w-full sm:max-w-[640px] max-h-[88dvh] flex flex-col rounded-t-2xl sm:rounded-2xl border overflow-hidden shadow-2xl outline-hidden"
        style={{ background: "rgba(10,14,20,0.98)", borderColor: `${CORE}44` }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${CORE}22`, color: CORE }}>
              <HelpCircle size={20} />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] sm:text-[16px] font-semibold text-white truncate" style={{ fontFamily: "'Space Grotesk', 'Space Grotesk Fallback', sans-serif" }}>
                {t("Guía de cada botón", "Guide to every button")}
              </h2>
              <p className="text-[11.5px] text-white/60 truncate">
                {t("Qué hace cada control y cómo usarlo paso a paso", "What every control does and how to use it")}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={t("Cerrar guía", "Close guide")}
            className="inline-flex items-center gap-1 min-h-[42px] px-3 rounded-xl border border-white/15 bg-white/[0.06] text-[12.5px] font-medium text-white/85 hover:bg-white/10 active:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden shrink-0"
          >
            <X size={16} />
            <span>{t("Cerrar", "Close")}</span>
          </button>
        </div>

        {/* Category tabs */}
        <div className="flex items-center gap-1.5 px-4 sm:px-5 py-2.5 border-b border-white/10 overflow-x-auto shrink-0" role="tablist" aria-label={t("Categorías de la guía", "Guide categories")} style={{ scrollbarWidth: "none" }}>
          {tabs.map((tb) => {
            const active = tab === tb.id;
            return (
              <button
                key={tb.id}
                role="tab"
                aria-selected={active}
                onClick={() => setTab(tb.id)}
                className="shrink-0 min-h-[38px] px-3.5 rounded-full text-[12px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden"
                style={active
                  ? { background: CORE, color: "#05070b" }
                  : { background: "rgba(255,255,255,0.05)", color: "rgba(255,255,255,0.75)", border: "1px solid rgba(255,255,255,0.12)" }}
              >
                {tb.label}
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        <div className="overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-2.5 flex-1 min-h-0" style={{ scrollbarWidth: "thin" }}>
          {tab === "topbar" && topbarItems.map(renderCard)}
          {tab === "hero" && heroItems.map(renderCard)}
          {tab === "windows" && windowItems.map(renderCard)}
          {tab === "dock" && (
            <>
              <div className="rounded-xl border border-cyan-400/25 bg-cyan-400/[0.07] p-3 text-[12px] text-cyan-100/90 leading-relaxed">
                {t(
                  "En celular, la barra inferior muestra tus 4 accesos más usados y el botón central Menú para abrir las 14 secciones con su descripción. En PC, el dock muestra los 9 íconos principales (atajos 1–9).",
                  "On mobile, the bottom bar shows your 4 top shortcuts plus the center Menu button to open all 14 sections with descriptions. On desktop, the dock shows the 9 main icons (shortcuts 1–9)."
                )}
              </div>
              {items.map((it) => renderCard({
                id: it.id,
                Icon: it.IconCmp || Mail,
                accent: it.accent,
                name: it.label,
                what: it.desc || t("Abre esta sección en una ventana.", "Opens this section in a window."),
                actionLabel: t("Abrir", "Open"),
                action: () => runAndClose(() => onOpenWindow?.(it.id)),
              }))}
            </>
          )}
        </div>

        {/* Footer with visual tour trigger */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 border-t border-white/10 bg-black/30 shrink-0">
          <button
            onClick={() => runAndClose(onStartCoachTour)}
            className="inline-flex items-center gap-2 min-h-[42px] px-3.5 rounded-xl border border-white/15 bg-white/[0.05] text-[12px] font-medium text-white/85 hover:bg-white/10 active:scale-95 focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden"
          >
            <Compass size={15} style={{ color: CORE }} />
            <span>{t("Repetir tour visual", "Replay visual tour")}</span>
          </button>
          <button
            onClick={() => runAndClose(onStartAutoTour)}
            className="inline-flex items-center gap-2 min-h-[42px] px-3.5 rounded-xl text-[12px] font-semibold active:scale-95 focus-visible:ring-2 focus-visible:ring-white/60 focus:outline-hidden"
            style={{ background: HR_ACCENT, color: "#05070b" }}
          >
            <Play size={14} />
            <span>{t("Recorrido de 60 s", "60-second tour")}</span>
          </button>
        </div>
      </m.div>
    </m.div>
  );
}
