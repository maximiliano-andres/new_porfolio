/* Coach-mark tour that spotlights real UI elements. */
import { useEffect, useMemo, useRef, useState } from "react";
import { m } from "framer-motion";
import { isTopTrap, useFocusTrap } from "../lib/useFocusTrap.js";
import { CORE } from "../styles/theme.js";
import { useLang, useT } from "../app/context.js";
import { loc } from "../data/system.js";

const COACH_STEPS = [
  { target: '[data-tour="dock"]', title: "Tu barra de navegación", titleEn: "Your navigation bar", text: "Cada botón con nombre abre una sección (Sobre mí, Para RRHH, Skills, Proyectos, Contacto…). Cuando abras ventanas, aparece el botón Inicio arriba para volver a la portada.", textEn: "Each labeled button opens a section (About, For recruiters, Skills, Projects, Contact…). When windows are open, a Home button appears at the top to return here." },
  { target: '[data-tour="core-mobile"]', title: "Menú completo (14 módulos)", titleEn: "Full menu (14 modules)", text: "Toca Menú para ver todas las secciones (Mi CV, Simulador, Notas, Insignias), además de Buscar y Sonido.", textEn: "Tap Menu to see every section (My CV, Simulator, Notes, Badges), plus Search and Sound." },
  { target: '[data-tour="core-desktop"]', title: "Más secciones (Menú CORE)", titleEn: "More sections (CORE Menu)", text: "Haz clic en Menú para abrir Mi CV, el Simulador interactivo, Notas técnicas, Cómo está hecho e Insignias.", textEn: "Click Menu to open My CV, the interactive Simulator, Tech notes, How it's built and Badges." },
  { target: '[data-tour="audience"]', title: "Dos formas de leer (TI / RRHH)", titleEn: "Two ways to read (Tech / HR)", text: "TI muestra detalle técnico; RRHH incluye «¿Encajo con tu oferta?», Screening Express y códigos QR listos para escanear.", textEn: "Tech shows technical detail; HR includes “Do I fit your role?”, Express Screening and ready-to-scan QR codes." },
  { target: '[data-tour="lang"]', title: "Español o inglés", titleEn: "Spanish or English", text: "Todo el portafolio está disponible en ambos idiomas.", textEn: "The whole portfolio is available in both languages." },
  { target: '[data-tour="palette"]', title: "Busca lo que quieras", titleEn: "Search for anything", text: "Escribe «contacto», «cv», «hobbies» o «simulador» y llega directo. Con teclado: Ctrl + K.", textEn: "Type “contact”, “cv”, “hobbies” or “simulator” and go straight there. Keyboard: Ctrl + K." },
  { target: '[data-tour="progress"]', title: "Explora y gana insignias", titleEn: "Explore and earn badges", text: "Tu avance se guarda aquí. ¿Llegarás al 100%?", textEn: "Your progress is saved here. Can you reach 100%?" },
  { target: '[data-tour="guide"]', title: "Guía de cada botón", titleEn: "Guide to every button", text: "¿Dudas sobre para qué sirve un botón? Toca Guía cuando quieras para ver la explicación y probarlo.", textEn: "Unsure what a button does? Tap Guide anytime to read what it does and try it." },
];

export function CoachTour({ open, onClose, onFinish }) {
  const t = useT();
  const { lang } = useLang();
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);
  const [vp, setVp] = useState({ w: 0, h: 0 });
  const steps = useMemo(
    () => (open ? COACH_STEPS.filter((st) => document.querySelector(st.target)?.getBoundingClientRect().width) : []),
    [open]
  );
  const step = steps[i];
  const cardRef = useRef(null);
  useFocusTrap(cardRef, Boolean(open && step && rect), { focusFirst: true, restore: true, focusKey: i });

  useEffect(() => { if (open) setI(0); }, [open]);
  // nothing to point at (every target hidden): close instead of leaving an invisible tour that blocks shortcuts
  useEffect(() => { if (open && steps.length === 0) onClose(); }, [open, steps.length, onClose]);

  useEffect(() => {
    if (!open || !step) return;
    const measure = () => {
      const el = document.querySelector(step.target);
      setRect(el ? el.getBoundingClientRect() : null);
      setVp({ w: window.innerWidth, h: window.innerHeight });
    };
    measure();
    window.addEventListener("resize", measure);
    const t = setTimeout(measure, 350); // targets may still be animating in
    return () => { window.removeEventListener("resize", measure); clearTimeout(t); };
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (cardRef.current && !isTopTrap(cardRef)) return; // another modal (palette) is on top: its keys
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setI((n) => Math.min(n + 1, steps.length - 1));
      if (e.key === "ArrowLeft") setI((n) => Math.max(n - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, steps.length]);

  if (!open || !step || !rect) return null;
  const pad = 6;
  const cardW = Math.min(320, vp.w - 24);
  const below = rect.bottom + 12 + 190 < vp.h;
  const cardLeft = Math.min(Math.max(12, rect.left + rect.width / 2 - cardW / 2), vp.w - cardW - 12);
  const last = i === steps.length - 1;

  return (
    <div className="fixed inset-0 z-[260]" role="dialog" aria-modal="true" aria-label={t("Tour guiado", "Guided tour")}>
      <m.div
        className="fixed rounded-[14px] pointer-events-none"
        animate={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }}
        transition={{ type: "spring", stiffness: 260, damping: 30 }}
        style={{ boxShadow: `0 0 0 9999px rgba(3,5,9,0.74), 0 0 0 2px ${CORE}, 0 0 24px ${CORE}66` }}
      />
      <m.div
        ref={cardRef}
        // no key per step: remounting the card sent the focus back to "Saltar tour" after each "Siguiente"
        initial={{ opacity: 0, y: below ? -6 : 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="fixed rounded-xl border p-4 shadow-2xl"
        style={{
          width: cardW,
          left: cardLeft,
          ...(below ? { top: rect.bottom + 14 } : { bottom: vp.h - rect.top + 14 }),
          background: "rgba(10,14,20,0.97)",
          borderColor: `${CORE}55`,
        }}
      >
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="text-[10px] uppercase tracking-wider" style={{ color: CORE, fontFamily: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace" }}>
            {t("Paso", "Step")} {i + 1} {t("de", "of")} {steps.length}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 min-h-[28px] px-2 py-0.5 rounded-md border border-white/20 bg-white/[0.08] text-[11px] font-medium text-white/90 hover:bg-red-500/20 hover:border-red-400/50 hover:text-red-100 transition-colors focus-visible:ring-2 focus-visible:ring-white/60 focus:outline-hidden"
            aria-label={t("Cerrar tour guiado", "Close guided tour")}
          >
            <span aria-hidden="true" className="text-[13px] leading-none">×</span>
            <span>{t("Cerrar", "Close")}</span>
          </button>
        </div>
        <div className="text-[14px] font-semibold text-white mb-1" style={{ fontFamily: "'Space Grotesk', 'Space Grotesk Fallback', sans-serif" }}>{loc(step, "title", lang)}</div>
        <p className="text-[12.5px] text-white/70 leading-5">{loc(step, "text", lang)}</p>
        <div className="flex items-center justify-between gap-2 mt-4">
          <button onClick={onClose} className="min-h-[40px] text-[12px] text-white/70 hover:text-white px-2 py-2 focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden rounded-lg">
            {t("Saltar tour", "Skip tour")}
          </button>
          <div className="flex gap-2">
            <button
              onClick={() => setI((n) => n - 1)}
              disabled={i === 0}
              className="min-h-[40px] rounded-lg border border-white/15 px-3.5 py-2 text-[12.5px] text-white/80 disabled:opacity-40 hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-white/50 focus:outline-hidden"
            >
              {t("Atrás", "Back")}
            </button>
            <button
              data-autofocus
              onClick={() => (last ? onFinish() : setI((n) => n + 1))}
              className="min-h-[40px] rounded-lg px-4 py-2 text-[12.5px] font-semibold focus-visible:ring-2 focus-visible:ring-white/60 focus:outline-hidden"
              style={{ background: CORE, color: "#05070b" }}
            >
              {last ? t("¡Listo!", "Done!") : t("Siguiente", "Next")}
            </button>
          </div>
        </div>
      </m.div>
    </div>
  );
}
