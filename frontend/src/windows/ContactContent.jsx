/* Contact window: plain mailto: links + one-tap recruiter email templates, Web Share and instant SVG QR.
   No form, no request to the server. The address stays visible to copy by hand
   (e.g. when the device has no mail app configured). */
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Briefcase, Calendar, Check, Clock, Github, Linkedin, Mail, Share2 } from "lucide-react";
import { QrCard } from "../components/RecruiterTools.jsx";
import { shareOrCopy } from "../lib/qr.js";
import { useAudience, useLang, useSystem, useT } from "../app/context.js";
import { CONTACT_EMAIL, CORE, HR_ACCENT, LANG, SOCIAL_LINKS } from "../styles/theme.js";

const MAIL_HINT_ID = "c-mail-hint";
const ring = "focus-visible:ring-2 focus-visible:ring-white/60 focus:outline-hidden";
const MONO = { fontFamily: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace" };

const mailtoWith = (subject, body) =>
  `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

export function ContactContent() {
  const { audience } = useAudience();
  const { lang } = useLang();
  const { unlock } = useSystem();
  const [imgError, setImgError] = useState(false);
  const [sharedState, setSharedState] = useState(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const t = useT();
  const hr = audience === "rrhh";
  // the only script here: the "Conexión" badge, unlocked when the visitor heads to their mail app
  const onMail = () => unlock("contact");

  const shareUrl = typeof window !== "undefined"
    ? `${window.location.origin}/?vista=${hr ? "rrhh" : "ti"}${lang === "en" ? "&lang=en" : ""}`
    : "";

  const templates = [
    {
      id: "interview",
      Icon: Calendar,
      label: t("Invitar a entrevista", "Invite to interview"),
      href: mailtoWith(
        t("Invitación a entrevista · Backend Developer", "Interview invitation · Backend Developer"),
        t(
          "Hola Maximiliano,\n\nRevisamos tu portafolio y nos gustaría coordinar una entrevista para conversar sobre un rol de Backend Developer.\n\n¿Qué horarios te acomodan esta semana?\n\nSaludos,",
          "Hi Maximiliano,\n\nWe reviewed your portfolio and would like to schedule an interview for a Backend Developer role.\n\nWhat times work best for you this week?\n\nBest regards,"
        )
      ),
    },
    {
      id: "role",
      Icon: Briefcase,
      label: t("Compartir una vacante", "Share a job opening"),
      href: mailtoWith(
        t("Oportunidad laboral · Backend Developer", "Job opportunity · Backend Developer"),
        t(
          "Hola Maximiliano,\n\nTe comparto una vacante que encaja con tu experiencia en Java / Python / Node.js:\n\n- Empresa / Equipo:\n- Modalidad:\n- Stack principal:\n\nSi te interesa, coordinemos una llamada breve.\n\nSaludos,",
          "Hi Maximiliano,\n\nSharing an open role that matches your Java / Python / Node.js background:\n\n- Company / Team:\n- Work mode:\n- Core stack:\n\nLet me know if you'd like to schedule a quick call.\n\nBest regards,"
        )
      ),
    },
    {
      id: "avail",
      Icon: Clock,
      label: t("Consultar disponibilidad", "Check availability"),
      href: mailtoWith(
        t("Consulta de disponibilidad · Portafolio", "Availability inquiry · Portfolio"),
        t(
          "Hola Maximiliano,\n\nQuería confirmar tu disponibilidad actual y modalidad preferida para un proceso de selección.\n\nSaludos,",
          "Hi Maximiliano,\n\nI wanted to confirm your current availability and preferred work mode for a hiring process.\n\nBest regards,"
        )
      ),
    },
  ];

  const onShare = async () => {
    const res = await shareOrCopy({
      title: t("Maximiliano Caniullán — Backend Developer", "Maximiliano Caniullán — Backend Developer"),
      text: t(
        "Portafolio de Maximiliano Caniullán (Backend Developer · Java, Python, Node.js · disponibilidad inmediata)",
        "Maximiliano Caniullán's portfolio (Backend Developer · Java, Python, Node.js · available now)"
      ),
      url: shareUrl,
    });
    if (res === "shared" || res === "copied") {
      setSharedState(res);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setSharedState(null), 2200);
    }
  };

  return (
    <div className="w-full">
      <div className="flex items-center gap-3 mb-5 p-2 rounded-lg border border-white/5 bg-white/[0.01] select-none">
        <div className="w-9 h-9 rounded-full overflow-hidden bg-black/40 shrink-0 border border-cyan-500/20 flex items-center justify-center">
          {!imgError ? (
            <img
              src="/img/foto2_webp.webp" width={384} height={256} decoding="async"
              alt="Maximiliano"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-white/60 font-bold text-[11px] select-none" style={{ fontFamily: "'Space Grotesk', 'Space Grotesk Fallback', sans-serif" }}>MC</span>
          )}
        </div>
        <div className="min-w-0">
          <div className="text-[12px] font-medium text-white/90">
            {hr ? t("¿Tienes un proceso de selección abierto?", "Do you have an open hiring process?") : t("¿Trabajamos juntos?", "Shall we work together?")}
          </div>
          <div className="text-[10.5px] text-white/65">
            {hr ? t("Coordinemos una entrevista; respondo en 24–48 horas hábiles · disponibilidad inmediata", "Let's schedule an interview; I reply within 24–48 business hours · available now") : t("Hablemos sobre tu próximo sistema backend", "Let's talk about your next backend system")}
          </div>
        </div>
      </div>

      {/* the address itself: visible, a link, and selectable in one tap/click to copy it manually */}
      <div className="rounded-lg border p-4 text-center" style={{ borderColor: `${CORE}2e`, background: `${CORE}08` }}>
        <div className="text-[10.5px] uppercase tracking-wider text-white/65 mb-1.5" style={MONO}>
          {t("Correo", "Email")}
        </div>
        <a
          href={SOCIAL_LINKS.email}
          onClick={onMail}
          aria-describedby={MAIL_HINT_ID}
          className={`relative inline-block max-w-full break-all select-all text-[15px] sm:text-[16px] font-medium text-white hover:underline underline-offset-4 decoration-white/40 rounded-sm ${ring} after:absolute after:content-[''] after:inset-x-0 after:-inset-y-1`}
          style={{ fontFamily: "'Space Grotesk', 'Space Grotesk Fallback', sans-serif" }}
        >
          {CONTACT_EMAIL}
        </a>

        <a
          href={SOCIAL_LINKS.email}
          onClick={onMail}
          aria-describedby={MAIL_HINT_ID}
          className={`mt-4 w-full min-h-[44px] sm:min-h-[40px] flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[13px] sm:text-[13.5px] font-semibold shadow-md transition-all hover:brightness-105 active:scale-[0.98] ${ring}`}
          style={{
            background: hr
              ? `linear-gradient(90deg, ${HR_ACCENT}, ${LANG.java.c1})`
              : `linear-gradient(90deg, ${CORE}, #38bdf8)`,
            color: "#05070b",
          }}
        >
          <Mail size={15} className="shrink-0" aria-hidden="true" />
          <span className="text-center leading-tight">
            {hr ? t("Escribir para coordinar entrevista", "Write to schedule an interview") : t("Enviar un correo", "Send an email")}
          </span>
          <ArrowUpRight size={14} className="shrink-0 opacity-75" aria-hidden="true" />
        </a>
        <p id={MAIL_HINT_ID} className="mt-2 text-[11px] leading-4 text-white/65">
          {t("Se abrirá tu aplicación de correo con el destinatario y el asunto listos. Si no se abre, copia la dirección de arriba.", "Your email app will open with the address and subject filled in. If it doesn't, copy the address above.")}
        </p>
      </div>

      {/* One-tap email templates (mobile-friendly) */}
      <div className="mt-4">
        <div className="text-[10.5px] uppercase tracking-wider text-white/60 mb-2" style={MONO}>
          {t("Plantillas rápidas en 1 toque", "One-tap email templates")}
        </div>
        <div className="grid grid-cols-1 gap-2">
          {templates.map(({ id, Icon, label, href }) => (
            <a
              key={id}
              href={href}
              onClick={onMail}
              className={`min-h-[42px] sm:min-h-[36px] flex items-center justify-between gap-2 rounded-lg border border-white/12 bg-white/[0.02] px-3 py-2 text-[12px] text-white/85 hover:text-white hover:bg-white/[0.06] hover:border-white/25 transition-colors ${ring}`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Icon size={14} className="shrink-0" style={{ color: hr ? HR_ACCENT : CORE }} />
                <span className="truncate">{label}</span>
              </span>
              <ArrowUpRight size={13} className="shrink-0 text-white/50" />
            </a>
          ))}
        </div>
      </div>

      {/* Native Share */}
      <div className="mt-4">
        <button
          type="button"
          onClick={onShare}
          className={`w-full min-h-[42px] sm:min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.02] px-3 py-2 text-[12px] text-white/80 hover:text-white hover:bg-white/[0.06] transition-colors ${ring}`}
        >
          {sharedState ? <Check size={14} style={{ color: LANG.node.c2 }} /> : <Share2 size={14} />}
          {sharedState === "shared"
            ? t("Compartido", "Shared")
            : sharedState === "copied"
              ? t("Enlace copiado", "Link copied")
              : t("Compartir perfil", "Share profile")}
        </button>
      </div>

      {/* Always-visible QR cards */}
      <QrCard url={shareUrl} label={t("Portafolio · Maximiliano Caniullán", "Portfolio · Maximiliano Caniullán")} compact />

      <div className="flex items-center justify-center gap-4 mt-5 pt-4 border-t border-white/[0.08]">
        <a href={SOCIAL_LINKS.github} target="_blank" rel="noopener noreferrer" title="GitHub" aria-label="GitHub" className={`w-10 h-10 flex items-center justify-center rounded-full border border-white/10 text-white/70 hover:text-white hover:border-white/30 transition-colors ${ring}`}>
          <Github size={18} />
        </a>
        <a href={SOCIAL_LINKS.linkedin} target="_blank" rel="noopener noreferrer" title="LinkedIn" aria-label="LinkedIn" className={`w-10 h-10 flex items-center justify-center rounded-full border border-white/10 text-white/70 hover:text-white hover:border-white/30 transition-colors ${ring}`}>
          <Linkedin size={18} />
        </a>
        <a href={SOCIAL_LINKS.email} onClick={onMail} title={`${t("Correo", "Email")}: ${CONTACT_EMAIL}`} aria-label={`${t("Enviar un correo a", "Send an email to")} ${CONTACT_EMAIL}`} className={`w-10 h-10 flex items-center justify-center rounded-full border border-white/10 text-white/70 hover:text-white hover:border-white/30 transition-colors ${ring}`}>
          <Mail size={18} />
        </a>
      </div>
      <p className="mt-3 text-center text-[0.6875rem] leading-4 text-white/60">
        {t(
          "Privacidad (ISO 27701): este sitio no usa cookies ni rastreadores; tus preferencias se guardan solo en tu navegador.",
          "Privacy (ISO 27701): this site uses no cookies or trackers; your preferences stay strictly in your browser."
        )}
      </p>
    </div>
  );
}
