/* Landing hero. Rendered by the app and, at build time, prerendered into index.html
   (scripts/prerender.mjs) so the first paint doesn't wait for JavaScript. Same component → same markup. */
import { useEffect, useRef, useState } from "react";
import { m } from "framer-motion";
import { FileText, FolderGit2, Github, Linkedin, Play, Sparkles, User, Users } from "lucide-react";
import { AudienceToggle } from "./audience.jsx";
import { useT } from "../app/context.js";
import { CORE, HR_ACCENT, LANG, SOCIAL_LINKS } from "../styles/theme.js";

/* Fitts: minimum 46px touch height on mobile (40px compact on low/short screens); rem typography for WCAG 1.4.4.
   No `flex` here so callers can pass `flex` or `hidden sm:flex` without display-class cascade conflicts. */
const heroBtn =
  "items-center justify-center gap-1.5 sm:gap-2 rounded-xl sm:rounded-lg min-h-[2.875rem] low:min-h-[2.5rem] sm:min-h-0 px-3 sm:px-5 py-2.5 low:py-2 2xl:py-3 text-[0.84375rem] 2xl:text-[0.9375rem] font-medium active:scale-[0.98] transition-all focus:outline-hidden whitespace-nowrap";

/* insets: { top, bottom } — px numbers in the app, CSS variables in the prerendered shell.
   animateIn: false when taking over a prerendered shell, so the hero doesn't fade in a second time. */
export function Hero({ hr, insets, animateIn = true, onPrimary, onAbout, onCv, onTour }) {
  // the text is click-through so the CORE hexagon behind it stays clickable — but when the content is taller
  // than the screen (320×568, 700×560…) the hero must take the pointer, or wheel/touch could never scroll it
  // and the last buttons would stay behind the dock
  const t = useT();
  const scrollRef = useRef(null);
  const [overflows, setOverflows] = useState(false);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const check = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    check();
    return () => ro.disconnect();
  }, []);
  return (
    <m.div
      data-hero=""
      ref={scrollRef}
      initial={animateIn ? { opacity: 0, y: 16 } : false}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className={`absolute inset-0 overflow-y-auto overscroll-contain short:pointer-events-auto ${overflows ? "pointer-events-auto" : "pointer-events-none"}`}
      // scroll-padding: a button focused with Tab is scrolled clear of the top bar and the dock (WCAG 2.4.11)
      style={{ scrollbarWidth: "none", scrollPaddingTop: insets.top, scrollPaddingBottom: insets.bottom }}
    >
      <div
        className="min-h-full flex flex-col items-center justify-center px-5 sm:px-8 text-center"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      >
        <span
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10.5px] 2xl:text-[12px] mb-4 2xl:mb-6 low:mb-3 short:mb-2"
          style={{ borderColor: `${CORE}44`, color: CORE, fontFamily: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace" }}
        >
          <Sparkles size={11} />
          {/* one text item (the badge is a flex row: a second item would add the gap); below 380px the second half
              is dropped so the badge stays on one line: two lines pushed the last hero buttons under the dock */}
          <span>{t("Disponible para nuevos proyectos", "Open to new roles")}<span className="hidden min-[380px]:inline">{t(" · inicio inmediato", " · available now")}</span></span>
        </span>
        <h1
          className="text-[1.75rem] min-[380px]:text-[2rem] sm:text-[2.75rem] lg:text-[3.25rem] 2xl:text-[4rem] short:text-[1.625rem] font-semibold text-white mb-3 2xl:mb-5 low:mb-2 short:mb-2 leading-[1.1] max-w-4xl text-balance"
          style={{ fontFamily: "'Space Grotesk', 'Space Grotesk Fallback', sans-serif" }}
        >
          Maximiliano Andrés Caniullán Lefiñir
        </h1>
        <p className="text-[0.875rem] sm:text-[1rem] 2xl:text-[1.1875rem] leading-relaxed low:leading-[1.55] text-white/70 sm:text-white/65 max-w-md sm:max-w-xl 2xl:max-w-2xl mb-5 sm:mb-6 2xl:mb-8 low:mb-4 short:mb-3 short:text-[0.84375rem] text-pretty">
          <span className="sm:hidden">
            {hr ? t(
              <>Desarrollo sistemas backend <span className="text-white">más rápidos y económicos de operar</span>. Resultados medidos en Push HR y BiceVida.</>,
              <>I build <span className="text-white">faster, leaner</span> backend systems. Measured results at Push HR and BiceVida.</>
            ) : t(
              <>Backend Developer en <span style={{ color: LANG.java.c1 }}>Java</span>, <span style={{ color: LANG.python.c2 }}>Python</span> y <span style={{ color: LANG.node.c2 }}>Node.js</span>. Especialista en optimización de rendimiento.</>,
              <>Backend Developer in <span style={{ color: LANG.java.c1 }}>Java</span>, <span style={{ color: LANG.python.c2 }}>Python</span> and <span style={{ color: LANG.node.c2 }}>Node.js</span>. Performance optimization specialist.</>
            )}
          </span>
          <span className="hidden sm:inline">
            {hr ? t(
              <>Construyo la parte invisible de las aplicaciones —la que procesa cada solicitud de los usuarios— y me especializo en que <span className="text-white/85">funcione más rápido y cueste menos operar</span>. Resultados medidos en Push HR, BiceVida y proyectos para PUMA, GyG e IACC.</>,
              <>I build the invisible part of applications —the part that handles every user request— and I specialize in making it <span className="text-white/85">run faster and cost less to operate</span>. Measured results at Push HR, BiceVida and projects for PUMA, GyG and IACC.</>
            ) : t(
              <>Backend Developer enfocado en crear sistemas rápidos y eficientes usando <span style={{ color: LANG.java.c1 }}>Java / Spring Boot</span>, <span style={{ color: LANG.python.c2 }}>Python</span> y <span style={{ color: LANG.node.c2 }}>Node.js</span>. Transformo procesos lentos y pesados en sistemas rápidos, estables y con menor consumo de recursos.</>,
              <>Backend Developer focused on building fast, efficient systems with <span style={{ color: LANG.java.c1 }}>Java / Spring Boot</span>, <span style={{ color: LANG.python.c2 }}>Python</span> and <span style={{ color: LANG.node.c2 }}>Node.js</span>. I turn slow, heavy processes into fast, stable systems that use fewer resources.</>
            )}
          </span>
        </p>
        {/* short: (landscape phones) the same switch is always in the top bar; hiding this copy is what lets the buttons
            below clear the dock on a 375px-tall screen */}
        <div
          className="flex flex-col items-center gap-2 mb-5 low:mb-3 short:hidden pointer-events-auto w-full max-w-[360px] sm:w-auto sm:max-w-none rounded-2xl border px-2.5 sm:px-3.5 py-2.5 low:py-2"
          style={{
            borderColor: `${hr ? HR_ACCENT : CORE}40`,
            background: `linear-gradient(180deg, ${hr ? HR_ACCENT : CORE}12, rgba(11,16,24,0.82))`,
            boxShadow: `0 10px 30px -14px ${hr ? HR_ACCENT : CORE}55`,
          }}
        >
          <span
            className="inline-flex items-center gap-1.5 text-[11px] sm:text-[11.5px] font-semibold uppercase tracking-wider text-white/90"
            style={{ fontFamily: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace" }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: hr ? HR_ACCENT : CORE }} aria-hidden="true" />
            {t("Ver el portafolio como", "View the portfolio as")}
          </span>
          <AudienceToggle variant="long" />
        </div>
        {/* Fitts mobile grid: primary CTA and 60s tour span full width (col-span-2) for largest touch target */}
        <div className="grid grid-cols-2 gap-2.5 low:gap-2 w-full max-w-[360px] sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-3 sm:w-auto sm:max-w-none pointer-events-auto">
          {hr ? (
            <button
              data-hero-action="primary"
              onClick={onPrimary}
              className={`flex ${heroBtn} col-span-2 sm:col-span-1 hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white/60 shadow-lg`}
              style={{ background: `linear-gradient(90deg, ${HR_ACCENT}, ${LANG.java.c1})`, color: "#05070b" }}
            >
              <Users size={16} /> {t("Ficha para RRHH", "Recruiter summary")}
            </button>
          ) : (
            <button
              data-hero-action="primary"
              onClick={onPrimary}
              className={`flex ${heroBtn} col-span-2 sm:col-span-1 hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white/60 shadow-lg`}
              style={{ background: `linear-gradient(90deg, ${CORE}, ${LANG.node.c1})`, color: "#05070b" }}
            >
              <FolderGit2 size={16} /> {t("Ver proyectos", "View projects")}
            </button>
          )}
          {/* Hidden on mobile (<sm): "Sobre mí" and "CV" already live permanently in the bottom thumb-zone Dock (ISO 9241-112) */}
          <button
            data-hero-action="about"
            onClick={onAbout}
            className={`hidden sm:flex ${heroBtn} border border-white/15 bg-transparent text-white/80 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/50`}
          >
            <User size={15} /> {t("Sobre mí", "About me")}
          </button>
          <button
            data-hero-action="cv"
            onClick={onCv}
            className={`hidden sm:flex ${heroBtn} border border-white/15 bg-transparent text-white/80 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/50`}
          >
            <FileText size={15} /> {t("Ver CV", "View CV")}
          </button>
          <a
            href={SOCIAL_LINKS.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex ${heroBtn} text-white hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white/60`}
            style={{ background: "#0077b5" }}
          >
            <Linkedin size={15} /> LinkedIn
          </a>
          <a
            href={SOCIAL_LINKS.github}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex ${heroBtn} border border-white/25 sm:border-white/20 bg-black/50 sm:bg-black/40 text-white hover:bg-black/60 focus-visible:ring-2 focus-visible:ring-white/50`}
          >
            <Github size={15} /> GitHub
          </a>
          <button
            data-hero-action="tour"
            onClick={onTour}
            className={`flex ${heroBtn} col-span-2 sm:col-span-1 border bg-amber-400/[0.07] sm:bg-transparent hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-white/50`}
            style={{ borderColor: `${HR_ACCENT}77`, color: HR_ACCENT }}
          >
            <Play size={15} /> {t("Recorrido de 60 s", "60-second tour")}
          </button>
        </div>
        <p className="hidden sm:block mt-8 low:mt-3 short:mt-3 text-[10.5px] 2xl:text-[12px] text-white/65" style={{ fontFamily: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace" }}>
          {t("explora desde el dock inferior o toca el núcleo", "explore from the bottom dock or tap the")} <span style={{ color: CORE }}>CORE</span>{t("", " hub")}
          {" · "}{t("pulsa", "press")} <kbd className="text-white/75">Ctrl K</kbd> {t("para buscar", "to search")}
        </p>
      </div>
    </m.div>
  );
}
