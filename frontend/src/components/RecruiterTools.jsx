/* Mobile-first recruiter tools:
   1. JobFitChecker ("¿Encajo con tu oferta?") — touch chips + job-post paste matched against PROJECT_HISTORY
   2. ScreeningExpress — 8 recruiter-screening Q&As with category filters, copy and evidence links
   3. QrCard + shareOrCopy — zero-dependency SVG QR code and Web Share API helper */
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check, CheckCircle2, ChevronDown, ClipboardCopy, ExternalLink, FileText,
  Info, QrCode, RotateCcw, Share2, Sparkles,
} from "lucide-react";
import { useLang, useT } from "../app/context.js";
import { useContent } from "../data/useContent.js";
import { encodeQr, shareOrCopy } from "../lib/qr.js";
import { CORE, HR_ACCENT, LANG, SOCIAL_LINKS } from "../styles/theme.js";

const MONO = { fontFamily: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace" };
const DISPLAY = { fontFamily: "'Space Grotesk', 'Space Grotesk Fallback', sans-serif" };
const ring = "focus-visible:ring-2 focus-visible:ring-white/60 focus:outline-hidden";

const normalize = (s) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const isLocalUrl = (raw) => {
  if (!raw) return true;
  try {
    const { hostname } = new URL(raw);
    return (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "0.0.0.0" ||
      hostname === "::1" ||
      hostname.endsWith(".local")
    );
  } catch {
    return true;
  }
};

function publicPortfolioUrl(raw) {
  const configured = (import.meta.env.VITE_SITE_URL || "").trim().replace(/\/+$/, "");
  if (configured && !isLocalUrl(configured)) {
    try {
      const parsed = new URL(raw);
      return `${configured}${parsed.pathname}${parsed.search}`;
    } catch {
      return configured;
    }
  }
  return isLocalUrl(raw) ? "" : raw;
}

function useFlash() {
  const [state, setState] = useState(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const flash = (key) => {
    setState(key);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState(null), 2200);
  };
  return [state, flash];
}

/* ---- 3. Instant SVG QR showcase (always visible, zero extra clicks) ---- */
function QrSvg({ url, ariaLabel, size = 104 }) {
  const qr = useMemo(() => (url ? encodeQr(url) : null), [url]);
  if (!qr) return null;
  const quiet = 3;
  const vb = qr.size + quiet * 2;
  const rects = [];
  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      if (qr.modules[r][c]) rects.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
    }
  }
  return (
    <div className="bg-white p-2 rounded-lg shadow-md ring-1 ring-black/10">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${vb} ${vb}`}
        role="img"
        aria-label={ariaLabel}
        shapeRendering="crispEdges"
        className="block"
      >
        <rect width={vb} height={vb} fill="#ffffff" />
        <path d={rects.join("")} fill="#05070b" />
      </svg>
    </div>
  );
}

export function QrCard({ url, label, compact = false }) {
  const t = useT();
  const liveSiteUrl = publicPortfolioUrl(url);
  const targets = useMemo(() => {
    const list = [];
    if (liveSiteUrl) {
      list.push({
        id: "site",
        name: t("Portafolio", "Portfolio"),
        sub: t("Ficha interactiva", "Interactive site"),
        url: liveSiteUrl,
        accent: CORE,
        aria: label,
      });
    }
    list.push(
      {
        id: "linkedin",
        name: "LinkedIn",
        sub: t("Perfil profesional", "Professional profile"),
        url: SOCIAL_LINKS.linkedin,
        accent: "#38bdf8",
        aria: "LinkedIn · Maximiliano Caniullán",
      },
      {
        id: "github",
        name: "GitHub",
        sub: t("Código y proyectos", "Code & repositories"),
        url: SOCIAL_LINKS.github,
        accent: HR_ACCENT,
        aria: "GitHub · maximiliano-andres",
      }
    );
    return list;
  }, [liveSiteUrl, label, t]);

  const cols = targets.length === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-1 min-[360px]:grid-cols-2";

  return (
    <div className="mt-3 rounded-xl border border-white/10 bg-black/25 p-3.5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider text-white/65" style={MONO}>
          <QrCode size={12} style={{ color: HR_ACCENT }} />
          {t("Escanea desde tu celular", "Scan from your phone")}
        </div>
        <span className="text-[10px] text-white/50 hidden sm:inline" style={MONO}>
          {t("Enlaces directos", "Live links")}
        </span>
      </div>
      <div className={`grid ${cols} gap-2.5`}>
        {targets.map((item) => (
          <a
            key={item.id}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`group rounded-xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/20 p-3 flex flex-col items-center text-center transition-colors ${ring}`}
          >
            <QrSvg
              url={item.url}
              size={compact ? 96 : 108}
              ariaLabel={t(`Código QR para abrir ${item.aria}`, `QR code to open ${item.aria}`)}
            />
            <div className="mt-2.5 text-[12px] font-semibold text-white group-hover:text-cyan-200 transition-colors" style={DISPLAY}>
              {item.name}
            </div>
            <div className="text-[10.5px] text-white/60 leading-4 mt-0.5">{item.sub}</div>
          </a>
        ))}
      </div>
    </div>
  );
}

/* ---- 1. Job Fit Checker ("¿Encajo con tu oferta?") ---- */

/* Each criterion maps to either a tech entry in PROJECT_HISTORY (`techMatch`), a CV-only skill (`cv`),
   or a verified profile/logistics trait (`profile`). `aliases` power job-description text parsing. */
const FIT_CRITERIA = [
  { id: "java", label: "Java", kind: "tech", tech: "Java", aliases: ["java", "jdk", "openjdk", "jvm"] },
  { id: "spring", label: "Spring Boot", kind: "tech", tech: "Spring Boot", aliases: ["spring boot", "spring", "springboot"] },
  { id: "python", label: "Python", kind: "tech", tech: "Python", aliases: ["python", "cpython"] },
  { id: "fastapi", label: "FastAPI", kind: "tech", tech: "FastAPI", aliases: ["fastapi", "fast api"] },
  { id: "node", label: "Node.js", kind: "tech", tech: "Node.js", aliases: ["node.js", "nodejs", "node"] },
  { id: "sql", label: "SQL", kind: "tech", tech: "SQL", aliases: ["sql"] },
  { id: "postgres", label: "PostgreSQL", kind: "tech", tech: "PostgreSQL", aliases: ["postgresql", "postgres"] },
  { id: "mysql", label: "MySQL", kind: "tech", tech: "MySQL", aliases: ["mysql"] },
  { id: "mongo", label: "MongoDB", kind: "tech", tech: "MongoDB", aliases: ["mongodb", "mongo"] },
  { id: "rest", label: "APIs REST", labelEn: "REST APIs", kind: "tech", techEs: "APIs REST", techEn: "REST APIs", aliases: ["api rest", "apis rest", "rest api", "restful", "rest"] },
  { id: "micro", label: "Microservicios", labelEn: "Microservices", kind: "tech", techEs: "Microservicios", techEn: "Microservices", aliases: ["microservicios", "microservices", "microservicio"] },
  { id: "hex", label: "Arq. hexagonal", labelEn: "Hexagonal arch.", kind: "tech", techEs: "Arquitectura hexagonal", techEn: "Hexagonal architecture", aliases: ["hexagonal", "clean architecture", "arquitectura limpia", "ports and adapters"] },
  { id: "react", label: "React", kind: "tech", tech: "React", aliases: ["react", "reactjs"] },
  { id: "docker", label: "Docker", kind: "tech", tech: "Docker", aliases: ["docker", "contenedores", "containers"] },
  { id: "aws", label: "AWS", kind: "tech", tech: "AWS", aliases: ["aws", "amazon web services"] },
  { id: "terraform", label: "Terraform", kind: "tech", tech: "Terraform", aliases: ["terraform", "iac"] },
  { id: "ci", label: "GitHub Actions / CI", kind: "tech", tech: "GitHub Actions", aliases: ["github actions", "ci/cd", "cicd", "integracion continua"] },
  { id: "django", label: "Django", kind: "cv", aliases: ["django"], noteEs: "En CV (base sólida en Python)", noteEn: "On CV (solid Python background)" },
  { id: "express", label: "Express", kind: "cv", aliases: ["express", "expressjs"], noteEs: "En CV (Node.js)", noteEn: "On CV (Node.js)" },
  { id: "perf", label: "Optimización", labelEn: "Optimization", kind: "profile", aliases: ["optimizacion", "performance", "rendimiento", "latencia", "migracion"], noteEs: "Especialidad: >1 h → 5–10 min, −30–40% CPU/RAM", noteEn: "Specialty: >1 h → 5–10 min, −30–40% CPU/RAM" },
  { id: "testing", label: "Testing automatizado", labelEn: "Automated testing", kind: "profile", aliases: ["testing", "pruebas", "pytest", "junit", "tdd", "qa"], noteEs: "~1.100 pruebas (BPO), 258 (Multi-DB), 144 (portafolio)", noteEn: "~1,100 tests (BPO), 258 (Multi-DB), 144 (portfolio)" },
  { id: "hrdom", label: "RRHH / Nómina", labelEn: "HR / Payroll", kind: "profile", aliases: ["rrhh", "nomina", "payroll", "buk", "remuneraciones", "recursos humanos"], noteEs: "Dominio comprobado: Push HR, BUK, Previred, nómina", noteEn: "Proven domain: Push HR, BUK, Previred, payroll" },
  { id: "remote", label: "Remoto / Híbrido", labelEn: "Remote / Hybrid", kind: "profile", aliases: ["remoto", "remote", "hibrido", "hybrid", "presencial"], noteEs: "Remoto, híbrido o presencial (RM, Chile)", noteEn: "Remote, hybrid or on-site (Santiago, Chile)" },
  { id: "english", label: "Inglés B1–B2", labelEn: "English B1–B2", kind: "profile", aliases: ["ingles", "english", "b1", "b2"], noteEs: "Intermedio B1–B2 (lectura técnica fluida)", noteEn: "Intermediate B1–B2 (fluent technical reading)" },
  { id: "avail", label: "Disp. inmediata", labelEn: "Available now", kind: "profile", aliases: ["inmediata", "immediate", "disponibilidad"], noteEs: "Disponibilidad inmediata", noteEn: "Available immediately" },
];

/* Common technologies outside the current stack: reported honestly when detected in a pasted job post. */
const OUT_OF_STACK = [
  { label: "Kubernetes", aliases: ["kubernetes", "k8s"] },
  { label: "Go / Golang", aliases: ["golang", " go "] },
  { label: "Rust", aliases: ["rust"] },
  { label: "C# / .NET", aliases: ["c#", ".net", "dotnet", "aspnet"] },
  { label: "PHP / Laravel", aliases: ["php", "laravel", "symfony"] },
  { label: "Angular", aliases: ["angular"] },
  { label: "Vue.js", aliases: ["vue", "vuejs", "nuxt"] },
  { label: "Ruby / Rails", aliases: ["ruby", "rails"] },
  { label: "GraphQL", aliases: ["graphql"] },
  { label: "Kafka", aliases: ["kafka"] },
  { label: "Redis", aliases: ["redis"] },
  { label: "Azure", aliases: ["azure"] },
  { label: "GCP", aliases: ["gcp", "google cloud"] },
  { label: "TypeScript", aliases: ["typescript"] },
  { label: "Kotlin", aliases: ["kotlin"] },
  { label: "Swift / iOS", aliases: ["swift", "ios"] },
  { label: "Flutter", aliases: ["flutter"] },
  { label: "SAP", aliases: ["sap"] },
];

const QUICK_CHIPS = [
  "java", "spring", "python", "fastapi", "node", "postgres", "sql",
  "rest", "micro", "docker", "aws", "perf", "testing", "hrdom", "remote", "english",
];

function containsAlias(haystack, alias) {
  const clean = alias.trim();
  if (!clean) return false;
  if (/[^a-z0-9]/.test(clean)) return haystack.includes(clean);
  const re = new RegExp(`(?:^|[^a-z0-9])${clean}(?:$|[^a-z0-9])`);
  return re.test(haystack);
}

export function JobFitChecker({ onOpen }) {
  const t = useT();
  const { lang } = useLang();
  const { PROJECT_HISTORY, projectsUsing } = useContent();
  const totalProjects = PROJECT_HISTORY.length;

  const [picked, setPicked] = useState([]);
  const [jdText, setJdText] = useState("");
  const [showPaste, setShowPaste] = useState(false);
  const [flash, triggerFlash] = useFlash();

  const toggle = (id) =>
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const analysis = useMemo(() => {
    const normJd = jdText.trim() ? ` ${normalize(jdText)} ` : "";
    const activeIds = new Set(picked);
    if (normJd) {
      for (const item of FIT_CRITERIA) {
        if (item.aliases.some((a) => containsAlias(normJd, normalize(a)))) activeIds.add(item.id);
      }
    }

    const proven = [];
    const profileOrCv = [];
    const projectHits = new Map();

    for (const item of FIT_CRITERIA) {
      if (!activeIds.has(item.id)) continue;
      const name = lang === "en" && item.labelEn ? item.labelEn : item.label;
      if (item.kind === "tech") {
        const techName = item.tech || (lang === "en" ? item.techEn : item.techEs);
        const matchedProjects = projectsUsing(techName);
        if (matchedProjects.length > 0) {
          proven.push({ id: item.id, name, count: matchedProjects.length, projects: matchedProjects });
          for (const p of matchedProjects) {
            const cur = projectHits.get(p.id) || { project: p, techs: [] };
            cur.techs.push(name);
            projectHits.set(p.id, cur);
          }
        } else {
          profileOrCv.push({ id: item.id, name, note: t("En CV", "On CV") });
        }
      } else {
        profileOrCv.push({
          id: item.id,
          name,
          note: lang === "en" ? item.noteEn : item.noteEs,
        });
      }
    }

    const missing = [];
    if (normJd) {
      for (const o of OUT_OF_STACK) {
        if (o.aliases.some((a) => containsAlias(normJd, normalize(a)))) missing.push(o.label);
      }
    }

    const matchedCount = proven.length + profileOrCv.length;
    const totalChecked = matchedCount + missing.length;
    const pct = totalChecked > 0 ? Math.round((matchedCount / totalChecked) * 100) : 0;
    const rankedProjects = [...projectHits.values()].sort((a, b) => b.techs.length - a.techs.length);

    return { proven, profileOrCv, missing, matchedCount, totalChecked, pct, rankedProjects };
  }, [picked, jdText, lang, projectsUsing, t]);

  const reportText = useMemo(() => {
    if (analysis.totalChecked === 0) return "";
    const lines = [
      t(
        `Evaluación de fit · Maximiliano Caniullán (${analysis.matchedCount}/${analysis.totalChecked} requisitos cubiertos · ${analysis.pct}%)`,
        `Role fit check · Maximiliano Caniullán (${analysis.matchedCount}/${analysis.totalChecked} requirements matched · ${analysis.pct}%)`
      ),
    ];
    if (analysis.proven.length > 0) {
      lines.push(
        `${t("Con evidencia en proyectos", "Backed by projects")}: ${analysis.proven.map((x) => `${x.name} (${x.count}/${totalProjects})`).join(", ")}.`
      );
    }
    if (analysis.profileOrCv.length > 0) {
      lines.push(
        `${t("Perfil / CV", "Profile / CV")}: ${analysis.profileOrCv.map((x) => `${x.name} (${x.note})`).join("; ")}.`
      );
    }
    if (analysis.missing.length > 0) {
      lines.push(`${t("Fuera del stack actual", "Outside current stack")}: ${analysis.missing.join(", ")}.`);
    }
    if (analysis.rankedProjects.length > 0) {
      lines.push(
        `${t("Proyectos relevantes", "Relevant projects")}: ${analysis.rankedProjects.slice(0, 4).map((r) => `${r.project.name} (${r.techs.join(", ")})`).join(" · ")}.`
      );
    }
    return lines.join("\n");
  }, [analysis, totalProjects, t]);

  const onCopyEval = async () => {
    if (!reportText) return;
    try {
      await navigator.clipboard.writeText(reportText);
      triggerFlash("copied");
    } catch { /* clipboard unavailable */ }
  };

  const onShareEval = async () => {
    if (!reportText) return;
    const url = typeof window !== "undefined" ? `${window.location.origin}/?vista=rrhh${lang === "en" ? "&lang=en" : ""}` : "";
    const res = await shareOrCopy({
      title: t("Evaluación de perfil · Maximiliano Caniullán", "Profile fit check · Maximiliano Caniullán"),
      text: reportText,
      url,
    });
    if (res === "shared" || res === "copied") triggerFlash(res);
  };

  const reset = () => {
    setPicked([]);
    setJdText("");
  };

  return (
    <div className="rounded-xl border border-white/12 bg-white/[0.02] p-3.5 sm:p-4 space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-white" style={DISPLAY}>
            <Sparkles size={14} style={{ color: HR_ACCENT }} />
            {t("¿Encajo con tu oferta?", "Do I fit your role?")}
          </div>
          <p className="text-[12px] text-white/65 leading-5 mt-0.5">
            {t(
              "Toca los requisitos que buscas (o pega el aviso) para ver al instante qué respaldo con proyectos reales.",
              "Tap the requirements you need (or paste the job post) to see immediately what's backed by real projects."
            )}
          </p>
        </div>
        {(picked.length > 0 || jdText) && (
          <button
            type="button"
            onClick={reset}
            className={`shrink-0 inline-flex items-center gap-1 rounded-lg border border-white/12 px-2.5 py-1.5 text-[11px] text-white/65 hover:text-white hover:border-white/25 transition-colors ${ring}`}
          >
            <RotateCcw size={12} /> {t("Limpiar", "Reset")}
          </button>
        )}
      </div>

      {/* Mobile-friendly touch chips (min-h-38px) */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("Requisitos frecuentes de vacante", "Common job requirements")}>
        {QUICK_CHIPS.map((id) => {
          const item = FIT_CRITERIA.find((c) => c.id === id);
          if (!item) return null;
          const active = picked.includes(id);
          const label = lang === "en" && item.labelEn ? item.labelEn : item.label;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(id)}
              className={`min-h-[38px] sm:min-h-[32px] px-3 sm:px-2.5 py-1.5 rounded-lg border text-[12px] sm:text-[11.5px] font-medium transition-all active:scale-[0.97] ${ring}`}
              style={
                active
                  ? { background: `${HR_ACCENT}22`, borderColor: `${HR_ACCENT}99`, color: "#ffffff" }
                  : { background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.75)" }
              }
            >
              {active ? "✓ " : "+ "}{label}
            </button>
          );
        })}
      </div>

      {/* Optional job-description paste box */}
      <div>
        <button
          type="button"
          onClick={() => setShowPaste((v) => !v)}
          aria-expanded={showPaste}
          className={`inline-flex items-center gap-1.5 text-[11.5px] text-cyan-300/90 hover:text-cyan-200 transition-colors ${ring} rounded-sm`}
          style={MONO}
        >
          <FileText size={12} />
          {showPaste
            ? t("Ocultar cuadro para pegar aviso", "Hide job post input")
            : t("O pega los requisitos de tu aviso aquí", "Or paste your job post requirements here")}
        </button>
        {showPaste && (
          <textarea
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            rows={3}
            placeholder={t(
              "Ej: Buscamos Backend Developer con Java, Spring Boot, PostgreSQL, Docker, AWS y experiencia en optimización…",
              "E.g. Looking for a Backend Developer with Java, Spring Boot, PostgreSQL, Docker, AWS and optimization experience…"
            )}
            aria-label={t("Pegar requisitos de la vacante", "Paste job requirements")}
            className={`mt-2 w-full rounded-lg border border-white/15 bg-black/40 p-2.5 text-[12px] leading-5 text-white placeholder:text-white/40 resize-y ${ring}`}
          />
        )}
      </div>

      {/* Live fit breakdown */}
      {analysis.totalChecked > 0 && (
        <div className="rounded-lg border p-3.5 space-y-3" style={{ borderColor: `${HR_ACCENT}33`, background: "rgba(5,7,11,0.55)" }} aria-live="polite">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-white/60" style={MONO}>
                {t("Resultado de compatibilidad", "Match summary")}
              </div>
              <div className="text-[14px] font-semibold text-white mt-0.5" style={DISPLAY}>
                {t(
                  `${analysis.matchedCount} de ${analysis.totalChecked} requisitos cubiertos`,
                  `${analysis.matchedCount} of ${analysis.totalChecked} requirements matched`
                )}
              </div>
            </div>
            <span
              className="shrink-0 rounded-full px-3 py-1 text-[13px] font-semibold tabular-nums"
              style={{ background: `${HR_ACCENT}22`, color: HR_ACCENT, ...MONO }}
            >
              {analysis.pct}%
            </span>
          </div>

          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
            <div
              className="h-full rounded-full transition-[width] duration-500"
              style={{ width: `${analysis.pct}%`, background: `linear-gradient(90deg, ${CORE}, ${HR_ACCENT})` }}
            />
          </div>

          {analysis.proven.length > 0 && (
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-white/60 mb-1.5" style={MONO}>
                {t("Respaldado con proyectos reales", "Backed by real projects")}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {analysis.proven.map((x) => (
                  <span
                    key={x.id}
                    className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px]"
                    style={{ borderColor: `${LANG.node.c2}44`, background: `${LANG.node.c2}14`, color: "#e2f7e0", ...MONO }}
                  >
                    <CheckCircle2 size={11} style={{ color: LANG.node.c2 }} />
                    {x.name} <span className="text-white/60">· {x.count}/{totalProjects}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {analysis.profileOrCv.length > 0 && (
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-white/60 mb-1.5" style={MONO}>
                {t("Perfil, modalidad y CV", "Profile, logistics & CV")}
              </div>
              <ul className="space-y-1">
                {analysis.profileOrCv.map((x) => (
                  <li key={x.id} className="text-[11.5px] text-white/80 flex items-start gap-1.5">
                    <Check size={12} className="mt-0.5 shrink-0" style={{ color: HR_ACCENT }} />
                    <span><strong className="text-white">{x.name}:</strong> {x.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {analysis.missing.length > 0 && (
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-white/60 mb-1.5" style={MONO}>
                {t("Fuera del stack actual (transparencia)", "Outside current stack (transparent)")}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {analysis.missing.map((m) => (
                  <span key={m} className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-white/[0.03] px-2 py-0.5 text-[11px] text-white/65" style={MONO}>
                    <Info size={11} className="text-white/50" /> {m}
                  </span>
                ))}
              </div>
            </div>
          )}

          {analysis.rankedProjects.length > 0 && (
            <div className="pt-2 border-t border-white/[0.08]">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10.5px] uppercase tracking-wider text-white/60" style={MONO}>
                  {t("Proyectos que lo demuestran", "Projects proving it")}
                </span>
                {onOpen && (
                  <button
                    type="button"
                    onClick={() => onOpen("projects")}
                    className={`text-[11px] text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 ${ring} rounded-sm`}
                    style={MONO}
                  >
                    {t("Ver logros", "View projects")} <ExternalLink size={11} />
                  </button>
                )}
              </div>
              <ul className="space-y-1">
                {analysis.rankedProjects.slice(0, 4).map(({ project, techs }) => (
                  <li key={project.id} className="text-[11.5px] text-white/75 flex items-baseline justify-between gap-2">
                    <span className="truncate"><strong className="text-white/90">{project.name}</strong> <span className="text-white/55">· {project.org}</span></span>
                    <span className="text-[10.5px] text-white/60 shrink-0" style={MONO}>{techs.slice(0, 3).join(", ")}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onCopyEval}
              className={`min-h-[42px] sm:min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-[12px] font-medium text-white/90 hover:bg-white/10 transition-colors ${ring}`}
            >
              {flash === "copied" ? <Check size={14} style={{ color: LANG.node.c2 }} /> : <ClipboardCopy size={14} />}
              {flash === "copied" ? t("Evaluación copiada", "Evaluation copied") : t("Copiar para el Hiring Manager", "Copy for Hiring Manager")}
            </button>
            <button
              type="button"
              onClick={onShareEval}
              className={`min-h-[42px] sm:min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-medium transition-all hover:brightness-110 active:scale-[0.98] ${ring}`}
              style={{ background: `linear-gradient(90deg, ${HR_ACCENT}, ${LANG.java.c1})`, color: "#05070b" }}
            >
              {flash === "shared" ? <Check size={14} /> : <Share2 size={14} />}
              {flash === "shared" ? t("Compartido", "Shared") : t("Compartir evaluación", "Share evaluation")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---- 2. Screening Express (Recruiter Q&A) ---- */
const SCREENING_CATS = [
  { id: "all", es: "Todas", en: "All" },
  { id: "logistics", es: "Logística", en: "Logistics" },
  { id: "results", es: "Resultados", en: "Results" },
  { id: "tech", es: "Técnico", en: "Technical" },
  { id: "workstyle", es: "Trabajo", en: "Workstyle" },
];

const SCREENING_QA = [
  {
    id: "availability",
    cat: "logistics",
    qEs: "¿Cuál es tu disponibilidad y modalidad de trabajo?",
    qEn: "What is your availability and work mode?",
    aEs: "Disponibilidad inmediata. Trabajo en modalidad remota, híbrida o presencial (ubicado en Peñaflor, Región Metropolitana, Chile).",
    aEn: "Available immediately. Open to remote, hybrid or on-site roles (based in Santiago Metropolitan Region, Chile).",
    openWin: "contact",
    ctaEs: "Coordinar entrevista",
    ctaEn: "Schedule interview",
  },
  {
    id: "english",
    cat: "logistics",
    qEs: "¿Cuál es tu nivel de inglés?",
    qEn: "What is your English level?",
    aEs: "Intermedio (B1–B2): lectura técnica fluida (documentación, RFCs, PRs) y comunicación escrita/laboral en inglés. Todo este portafolio está redactado en español e inglés.",
    aEn: "Intermediate (B1–B2): fluent technical reading (docs, RFCs, PRs) and written/workplace communication. This entire portfolio is bilingual.",
  },
  {
    id: "stack",
    cat: "tech",
    qEs: "¿Trabajas mejor en Java, Python o Node.js?",
    qEn: "Are you stronger in Java, Python or Node.js?",
    aEs: "Soy desarrollador backend políglota con experiencia productiva en los tres: Java (Spring Boot) en sistemas empresariales y BiceVida, Python (FastAPI/Polars) en migraciones masivas y herramientas de datos, y Node.js en APIs. Me adapto al stack del equipo.",
    aEn: "I'm a polyglot backend developer with production experience in all three: Java (Spring Boot) for enterprise systems and BiceVida, Python (FastAPI/Polars) for bulk migrations and data tools, and Node.js for APIs.",
    openWin: "skills",
    ctaEs: "Ver evidencia por proyecto",
    ctaEn: "See project evidence",
  },
  {
    id: "impact",
    cat: "results",
    qEs: "¿Cuál es tu mayor logro medible en producción?",
    qEn: "What is your biggest measurable production win?",
    aEs: "En Push HR rediseñé una migración masiva de documentos hacia BUK que tardaba más de 1 hora y la bajé a 5–10 minutos (~90% menos tiempo), con trazabilidad completa y cero pérdida de datos.",
    aEn: "At Push HR I redesigned a bulk document migration to BUK that took over 1 hour down to 5–10 minutes (~90% faster), with full traceability and zero data loss.",
    openWin: "projects",
    ctaEs: "Ver casos de estudio",
    ctaEn: "View case studies",
  },
  {
    id: "infra-cost",
    cat: "results",
    qEs: "¿Tienes experiencia reduciendo costos o tiempos de respuesta?",
    qEn: "Have you reduced infrastructure costs or response times?",
    aEs: "Sí. En BiceVida optimicé microservicios Spring Boot bajando respuestas de 3–4 segundos a milisegundos y reduciendo el consumo de CPU y memoria en 30–40% usando GraalVM Native Image e índices/caché.",
    aEn: "Yes. At BiceVida I optimized Spring Boot microservices from 3–4 seconds down to milliseconds and cut CPU and memory usage by 30–40% using GraalVM Native Image, indexing and caching.",
    openWin: "simulator",
    ctaEs: "Probar el simulador",
    ctaEn: "Try the simulator",
  },
  {
    id: "nontech",
    cat: "workstyle",
    qEs: "¿Has trabajado con áreas no técnicas (RRHH, Finanzas)?",
    qEn: "Have you worked with non-technical teams (HR, Finance)?",
    aEs: "Sí. Conozco el dominio de RRHH y nómina (BUK, Previred, licencias, finiquitos) y construí Multi-DB Workbook para que RRHH y Finanzas generen sus propios reportes sin escribir SQL ni depender de TI.",
    aEn: "Yes. I know the HR & payroll domain (BUK, Previred, leave, payroll) and built Multi-DB Workbook so HR and Finance generate their own reports without writing SQL or waiting on IT.",
  },
  {
    id: "quality",
    cat: "tech",
    qEs: "¿Cómo aseguras la calidad del código que entregas?",
    qEn: "How do you ensure code quality before shipping?",
    aEs: "Con pruebas automatizadas, arquitectura desacoplada y CI: ~1.100 tests en la Plataforma BPO, 258 en Multi-DB Workbook y 144 en el backend de este portafolio con lint estricto y auditoría de dependencias.",
    aEn: "Automated tests, decoupled architecture and CI: ~1,100 tests in the BPO platform, 258 in Multi-DB Workbook and 144 in this portfolio's backend with strict linting and dependency audits.",
    openWin: "site",
    ctaEs: "Cómo está hecho este sitio",
    ctaEn: "How this site is built",
  },
  {
    id: "role",
    cat: "workstyle",
    qEs: "¿Qué tipo de rol y equipo estás buscando?",
    qEn: "What kind of role and team are you looking for?",
    aEs: "Roles de Backend Developer (Java/Spring Boot, Python/FastAPI o Node.js) en equipos donde el rendimiento, la estabilidad y el impacto real en el negocio importen.",
    aEn: "Backend Developer roles (Java/Spring Boot, Python/FastAPI or Node.js) on teams where performance, stability and real business impact matter.",
    openWin: "cv",
    ctaEs: "Ver CV completo",
    ctaEn: "View full CV",
  },
];

export function ScreeningExpress({ onOpen }) {
  const t = useT();
  const { lang } = useLang();
  const [cat, setCat] = useState("all");
  const [openId, setOpenId] = useState(SCREENING_QA[0].id);
  const [flash, triggerFlash] = useFlash();

  const items = cat === "all" ? SCREENING_QA : SCREENING_QA.filter((q) => q.cat === cat);

  const copyAnswer = async (item) => {
    const text = `${lang === "en" ? item.qEn : item.qEs}\n${lang === "en" ? item.aEn : item.aEs}`;
    try {
      await navigator.clipboard.writeText(text);
      triggerFlash(item.id);
    } catch { /* clipboard unavailable */ }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={t("Categorías de preguntas frecuentes", "FAQ categories")}>
        {SCREENING_CATS.map((c) => {
          const active = cat === c.id;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCat(c.id)}
              className={`min-h-[36px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded-full border text-[11.5px] font-medium transition-colors ${ring}`}
              style={
                active
                  ? { background: `${HR_ACCENT}22`, borderColor: `${HR_ACCENT}88`, color: "#ffffff" }
                  : { background: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.7)" }
              }
            >
              {lang === "en" ? c.en : c.es}
            </button>
          );
        })}
      </div>

      <div className="space-y-2">
        {items.map((item) => {
          const expanded = openId === item.id;
          const q = lang === "en" ? item.qEn : item.qEs;
          const a = lang === "en" ? item.aEn : item.aEs;
          return (
            <div key={item.id} className="rounded-lg border border-white/10 bg-white/[0.02] overflow-hidden">
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setOpenId(expanded ? null : item.id)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left text-[12.5px] font-medium text-white/90 hover:bg-white/[0.03] transition-colors ${ring}`}
              >
                <span>{q}</span>
                <ChevronDown
                  size={15}
                  className={`shrink-0 text-white/55 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
                />
              </button>
              {expanded && (
                <div className="px-3.5 pb-3 pt-0.5 border-t border-white/[0.06] space-y-2.5">
                  <p className="text-[12px] leading-5 text-white/75 mt-2">{a}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyAnswer(item)}
                      className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-md border border-white/12 px-2.5 py-1 text-[11px] text-white/75 hover:text-white hover:border-white/25 transition-colors ${ring}`}
                    >
                      {flash === item.id ? <Check size={12} style={{ color: LANG.node.c2 }} /> : <ClipboardCopy size={12} />}
                      {flash === item.id ? t("Copiado", "Copied") : t("Copiar respuesta", "Copy answer")}
                    </button>
                    {item.openWin && onOpen && (
                      <button
                        type="button"
                        onClick={() => onOpen(item.openWin)}
                        className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] transition-colors ${ring}`}
                        style={{ borderColor: `${HR_ACCENT}44`, color: HR_ACCENT, background: `${HR_ACCENT}10` }}
                      >
                        {lang === "en" ? item.ctaEn : item.ctaEs} <ExternalLink size={11} />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
