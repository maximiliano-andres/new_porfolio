/* Records a clean, LinkedIn-ready demo video of the portfolio using Playwright + ffmpeg.
   Usage (from frontend/):
     1. One-time setup:
          npm install --no-save playwright
          npx playwright install chromium
          brew install ffmpeg   # optional: converts .webm → LinkedIn-ready .mp4 (H.264)
     2. Build & record:
          npm run build
          node scripts/record-demo.mjs              # ~75s full desktop showcase (1440×900)
          node scripts/record-demo.mjs --mobile     # ~40s mobile vertical showcase (390×844)
   Output: ../docs/demo-linkedin.mp4 (or .webm if ffmpeg is not installed). */

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = resolve(HERE, "..");
const OUT_DIR = resolve(FRONTEND_DIR, "..", "docs");
const TMP_VIDEO_DIR = resolve(FRONTEND_DIR, ".demo-tmp");
const IS_MOBILE = process.argv.includes("--mobile");
const VIEWPORT = IS_MOBILE ? { width: 390, height: 844 } : { width: 1440, height: 900 };
const PORT = Number(process.env.DEMO_PORT || 4173);
const BASE_URL = process.env.DEMO_URL || `http://127.0.0.1:${PORT}`;
const OUT_STEM = IS_MOBILE ? "demo-linkedin-mobile" : "demo-linkedin";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForServer(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch { /* server still starting */ }
    await wait(250);
  }
  throw new Error(`Preview server did not respond at ${url} within ${timeoutMs}ms`);
}

function startPreview() {
  if (process.env.DEMO_URL) return null;
  if (!existsSync(resolve(FRONTEND_DIR, "dist/index.html"))) {
    throw new Error("dist/index.html not found. Run `npm run build` first.");
  }
  return spawn(
    process.platform === "win32" ? "npx.cmd" : "npx",
    ["vite", "preview", "--host", "127.0.0.1", "--port", String(PORT), "--strictPort"],
    { cwd: FRONTEND_DIR, stdio: "ignore" }
  );
}

async function smoothScroll(page, selector, deltaY, steps = 14) {
  const el = page.locator(selector).first();
  if (!(await el.isVisible().catch(() => false))) return;
  const perStep = deltaY / steps;
  for (let i = 0; i < steps; i++) {
    await el.evaluate((node, dy) => { node.scrollTop += dy; }, perStep);
    await wait(45);
  }
}

async function clickIfVisible(locator, pauseMs = 900) {
  const el = locator.first();
  if (await el.isVisible().catch(() => false)) {
    await el.click();
    await wait(pauseMs);
    return true;
  }
  return false;
}

async function dismissToast(page) {
  const closeToast = page.getByRole("button", { name: /Cerrar notificación/i }).first();
  if (await closeToast.isVisible().catch(() => false)) {
    await closeToast.click();
    await wait(350);
  }
}

async function goHome(page, pauseMs = 1100) {
  const homeBtn = page.getByRole("button", { name: /Volver a la portada/i });
  if (await clickIfVisible(homeBtn, pauseMs)) return;
  await page.keyboard.press("Escape");
  await wait(pauseMs);
}

async function recordDesktop(page) {
  // 1. Portada + cambio de perfil TI → RRHH (~6.5s)
  await wait(2600);
  await clickIfVisible(page.locator('[data-hero] [data-audience-id="rrhh"]'), 2200);

  // 2. Ficha para RRHH: Kit + QR + ¿Encajo con tu oferta? + Screening Express (~18s)
  await clickIfVisible(page.locator('[data-hero-action="primary"]'), 2000);
  const hrScroll = '[data-win="hr"] .overflow-y-auto';
  await smoothScroll(page, hrScroll, 380);
  await wait(1600); // Kit reclutador + QR visibles
  await smoothScroll(page, hrScroll, 340);
  await wait(800);

  for (const chip of ["Java", "Spring Boot", "Python", "PostgreSQL", "Docker", "AWS"]) {
    await clickIfVisible(page.locator('[data-win="hr"] button', { hasText: chip }), 380);
  }
  await smoothScroll(page, hrScroll, 340);
  await wait(2600); // Ver resultado de compatibilidad + proyectos que lo respaldan

  await smoothScroll(page, hrScroll, 420);
  await wait(1200);
  await clickIfVisible(page.locator('[data-win="hr"] button', { hasText: /mayor logro medible/i }), 2200);
  await clickIfVisible(page.locator('[data-win="hr"] button', { hasText: /Java, Python o Node/i }), 2000);

  // 3. Volver a Inicio y cambiar a Perfil TI (~3.5s)
  await goHome(page, 1200);
  await dismissToast(page);
  await clickIfVisible(page.locator('[data-hero] [data-audience-id="ti"]'), 1500);

  // 4. Sobre mí + Experiencia (~9.5s)
  await clickIfVisible(page.locator('[data-dock-id="about"]:visible'), 1800);
  await smoothScroll(page, '[data-win="about"] .overflow-y-auto', 360);
  await wait(1800);
  await page.keyboard.press("Escape");
  await wait(600);

  await clickIfVisible(page.locator('[data-dock-id="experience"]:visible'), 2000);
  await smoothScroll(page, '[data-win="experience"] .overflow-y-auto', 380);
  await wait(2200);
  await page.keyboard.press("Escape");
  await wait(600);

  // 5. Skills basado en evidencia (columna PROYECTOS) (~8.5s)
  await clickIfVisible(page.locator('[data-dock-id="skills"]:visible'), 1800);
  for (const tech of ["Python", "Spring Boot", "PostgreSQL"]) {
    await clickIfVisible(page.locator(`[data-win="skills"] [data-tech="${tech}"]`), 1400);
  }
  await smoothScroll(page, '[data-win="skills"] .overflow-y-auto', 260);
  await wait(1200);
  await page.keyboard.press("Escape");
  await wait(600);

  // 6. Proyectos + Caso de estudio detallado (~9.5s)
  await clickIfVisible(page.locator('[data-dock-id="projects"]:visible'), 2000);
  await clickIfVisible(page.locator('[data-win="projects"] button', { hasText: /BUK|Migración/i }), 2000);
  await smoothScroll(page, '[data-win="project-detail"] .overflow-y-auto', 420);
  await wait(2400);
  await goHome(page, 900);

  // 7. Menú CORE → Simulador interactivo (>1h → <10 min) (~10s)
  if (await clickIfVisible(page.locator('[data-tour="core-desktop"]'), 1300)) {
    if (await clickIfVisible(page.getByRole("button", { name: /Simulador/i }), 1500)) {
      const slider = page.locator('[data-win="simulator"] input[type="range"]').first();
      if (await slider.isVisible().catch(() => false)) {
        await slider.fill("8");
        await wait(600);
      }
      const switches = page.locator('[data-win="simulator"] [role="switch"]');
      const swCount = await switches.count();
      for (let i = 0; i < swCount; i++) {
        await switches.nth(i).click();
        await wait(550);
      }
      await clickIfVisible(page.locator('[data-win="simulator"] button', { hasText: /Ejecutar/i }), 3400);
      await page.keyboard.press("Escape");
      await wait(700);
    }
  }

  // 8. Terminal.exe (~7.5s)
  if (await clickIfVisible(page.locator('[data-dock-id="terminal"]:visible'), 1200)) {
    const input = page.locator('[data-win="terminal"] input').first();
    if (await input.isVisible().catch(() => false)) {
      await input.type("neofetch", { delay: 75 });
      await page.keyboard.press("Enter");
      await wait(2200);
      await input.type("skills", { delay: 75 });
      await page.keyboard.press("Enter");
      await wait(2200);
    }
    await page.keyboard.press("Escape");
    await wait(600);
  }

  // 9. Hobbies (natación / MTB) (~5s)
  if (await clickIfVisible(page.locator('[data-dock-id="hobbies"]:visible'), 1600)) {
    await clickIfVisible(page.locator('[data-win="hobbies"] [role="tab"]', { hasText: /Mountain|Bici/i }), 1400);
    await smoothScroll(page, '[data-win="hobbies"] .overflow-y-auto', 260);
    await wait(1600);
    await page.keyboard.press("Escape");
    await wait(600);
  }

  // 10. Contacto (plantillas 1 toque + códigos QR visibles) + cierre (~6.5s)
  await clickIfVisible(page.locator('[data-dock-id="contact"]:visible'), 1600);
  await smoothScroll(page, '[data-win="contact"] .overflow-y-auto', 280);
  await wait(3400);
}

async function recordMobile(page) {
  await wait(2200);
  await clickIfVisible(page.locator('[data-hero] [data-audience-id="rrhh"]'), 1800);
  await clickIfVisible(page.locator('[data-hero-action="primary"]'), 1800);

  const hrScroll = '[data-win="hr"] .overflow-y-auto';
  await smoothScroll(page, hrScroll, 420);
  await wait(1200);
  for (const chip of ["Java", "Spring Boot", "Python", "PostgreSQL", "AWS"]) {
    await clickIfVisible(page.locator('[data-win="hr"] button', { hasText: chip }), 350);
  }
  await smoothScroll(page, hrScroll, 340);
  await wait(2200);
  await smoothScroll(page, hrScroll, 420);
  await wait(1600);

  await goHome(page, 1000);
  if (await clickIfVisible(page.locator('[data-tour="core-mobile"]'), 1200)) {
    if (await clickIfVisible(page.getByRole("button", { name: /Simulador/i }), 1400)) {
      const slider = page.locator('[data-win="simulator"] input[type="range"]').first();
      if (await slider.isVisible().catch(() => false)) {
        await slider.fill("8");
        await wait(500);
      }
      const switches = page.locator('[data-win="simulator"] [role="switch"]');
      const swCount = await switches.count();
      for (let i = 0; i < swCount; i++) {
        await switches.nth(i).click();
        await wait(450);
      }
      await clickIfVisible(page.locator('[data-win="simulator"] button', { hasText: /Ejecutar/i }), 3000);
      await goHome(page, 800);
    }
  }

  await clickIfVisible(page.locator('[data-dock-id="contact"]:visible'), 1300);
  await smoothScroll(page, '[data-win="contact"] .overflow-y-auto', 280);
  await wait(2600);
}

async function run() {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    console.error("Playwright is not installed. Run:\n  npm install --no-save playwright && npx playwright install chromium");
    process.exit(1);
  }

  mkdirSync(OUT_DIR, { recursive: true });
  rmSync(TMP_VIDEO_DIR, { recursive: true, force: true });
  mkdirSync(TMP_VIDEO_DIR, { recursive: true });

  const preview = startPreview();
  const startedAt = Date.now();
  try {
    await waitForServer(BASE_URL);
    console.log(`Recording ${VIEWPORT.width}×${VIEWPORT.height} demo from ${BASE_URL}...`);

    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 1,
      recordVideo: { dir: TMP_VIDEO_DIR, size: VIEWPORT },
      locale: "es-CL",
    });

    await context.addInitScript(() => {
      try {
        window.localStorage.setItem("boot_seen", "1");
        window.localStorage.setItem("tour_seen", "1");
        window.localStorage.setItem("lang", "es");
        window.localStorage.setItem("audience", "ti");
      } catch { /* ignore */ }
    });

    const page = await context.newPage();
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });

    if (IS_MOBILE) await recordMobile(page);
    else await recordDesktop(page);

    const video = page.video();
    await context.close();
    await browser.close();

    const rawWebm = await video.path();
    const outWebm = resolve(OUT_DIR, `${OUT_STEM}.webm`);
    const outMp4 = resolve(OUT_DIR, `${OUT_STEM}.mp4`);
    const elapsed = Math.round((Date.now() - startedAt) / 1000);

    const hasFfmpeg = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0;
    if (hasFfmpeg) {
      const conv = spawnSync(
        "ffmpeg",
        [
          "-y", "-i", rawWebm,
          "-c:v", "libx264", "-preset", "slow", "-crf", "20",
          "-pix_fmt", "yuv420p", "-movflags", "+faststart",
          "-an", outMp4,
        ],
        { stdio: "inherit" }
      );
      if (conv.status !== 0) throw new Error("ffmpeg conversion failed");
      console.log(`\n✓ Video listo para LinkedIn (~${elapsed}s): ${outMp4}`);
    } else {
      renameSync(rawWebm, outWebm);
      console.log(`\n✓ Video grabado (~${elapsed}s) en: ${outWebm}`);
      console.log("  Instala ffmpeg (`brew install ffmpeg`) y conviértelo a MP4 para LinkedIn con:");
      console.log(`  ffmpeg -y -i "${outWebm}" -c:v libx264 -crf 20 -pix_fmt yuv420p -movflags +faststart "${outMp4}"`);
    }
  } finally {
    if (preview) preview.kill();
    rmSync(TMP_VIDEO_DIR, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
