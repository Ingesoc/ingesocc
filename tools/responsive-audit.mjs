#!/usr/bin/env node
/**
 * Auditoría responsive automatizada (Fase 0 del fix/responsive-audit).
 *
 * Recorre rutas públicas y admin por viewport, captura pantallas y ejecuta
 * la inspección compartida de tools/audit-shared.mjs (overflow, clipping,
 * interactivos fuera del viewport, solapes, áreas táctiles, texto cortado e
 * imágenes deformadas). La fase admin NO requiere credenciales: supabase-js
 * se intercepta con mocks (tools/audit-fixtures.mjs) y nunca se toca una DB.
 *
 * Fases:
 *   baseline — rutas públicas+admin × 8 viewports: captura + inspección.
 *   states   — estados interactivos (menú móvil abierto, errores de /contacto,
 *              filtros de /proyectos) en 320/390.
 *   landscape— todas las rutas en 844×390 (horizontal móvil).
 *   zoom     — rutas públicas con texto al 200 % (320 y 390).
 *   data001  — contenido dinámico extremo (dataset 'extreme') en públicas y
 *              admin; además 'empty' y 'many' en los listados.
 *
 * Uso:
 *   node tools/responsive-audit.mjs [--out qa-artifacts/baseline]
 *        [--only fase1,fase2] [--dataset extra] [--fail-on-warn]
 *
 * Requiere `pnpm build` previo (sirve dist/ con tools/serve-dist.mjs).
 */
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import { AUDIT_VIEWPORTS, LANDSCAPE_VIEWPORT, inspectInPage } from './audit-shared.mjs';
import { EXTREME_PROJECT_SLUG, EXTREME_SERVICE_SLUG, installNetworkMocks } from './audit-fixtures.mjs';

const ROOT = process.cwd();
const PORT = 4173;
const BASE = `http://localhost:${PORT}`;

// ── CLI ──────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const OUT = join(ROOT, arg('out', 'qa-artifacts/baseline'));
const ONLY = arg('only', 'baseline,states,landscape,zoom,data001').split(',');
const FAIL_ON_WARN = argv.includes('--fail-on-warn');

const PUBLIC_ROUTES = [
  { path: '/', ready: 'section#inicio', file: 'home' },
  { path: '/quienes-somos', ready: 'main section h1', file: 'about' },
  { path: '/servicios', ready: 'main h1', file: 'servicios' },
  { path: '/servicios/proyectos-de-infraestructura', ready: 'main h1', file: 'servicio-detalle' },
  { path: '/proyectos', ready: 'main h1', file: 'proyectos' },
  { path: '/proyectos/casa-ladera', ready: 'main h1', file: 'proyecto-detalle' },
  { path: '/contacto', ready: 'main form', file: 'contacto' },
  { path: '/no-encontrada', ready: 'main h1', file: 'no-encontrada' },
  { path: '/admin/login', ready: 'form', file: 'admin-login' },
  { path: '/admin/recuperar', ready: 'form', file: 'admin-recuperar' },
  { path: '/admin/nueva-contrasena', ready: 'form', file: 'admin-nueva-contrasena' },
];

const ADMIN_ROUTES = [
  { path: '/admin', file: 'admin-dashboard' },
  { path: '/admin/proyectos', file: 'admin-proyectos' },
  { path: '/admin/proyectos/nuevo', file: 'admin-proyecto-nuevo' },
  { path: '/admin/proyectos/p01', file: 'admin-proyecto-editar' },
  { path: '/admin/servicios', file: 'admin-servicios' },
  { path: '/admin/servicios/nuevo', file: 'admin-servicio-nuevo' },
  { path: '/admin/servicios/s01', file: 'admin-servicio-editar' },
  { path: '/admin/contenido', file: 'admin-contenido' },
  { path: '/admin/testimonios', file: 'admin-testimonios' },
  { path: '/admin/testimonios/nuevo', file: 'admin-testimonio-nuevo' },
  { path: '/admin/testimonios/t01', file: 'admin-testimonio-editar' },
  { path: '/admin/mensajes', file: 'admin-mensajes' },
];

/** Rutas para fases acotadas (móvil + tablet: donde aparecen los defectos). */
const KEY_VIEWPORTS = AUDIT_VIEWPORTS.filter((v) => [320, 390, 768].includes(v.width));

function startServer() {
  const child = spawn(process.execPath, ['tools/serve-dist.mjs'], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PORT: String(PORT) },
  });
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('server timeout')), 15000);
    child.stdout.on('data', (d) => {
      if (String(d).includes('Serving')) {
        clearTimeout(timer);
        resolve(child);
      }
    });
    child.on('exit', (code) => reject(new Error(`server exit ${code}`)));
  });
}

async function settle(page, ready) {
  await page.waitForSelector(ready ?? 'app-root', { timeout: 30_000 }).catch(() => undefined);
  await page.evaluate(() =>
    Promise.race([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise((resolve) => setTimeout(resolve, 1200)),
    ]),
  );
  // Consume las animaciones de forma determinista: las finitas (hero-reveal)
  // al estado final (medir a mitad de animación da solapes transitorios) y
  // las infinitas (scroll-cue, pulse) pausadas en t=0 (capturas estables).
  await page
    .evaluate(() => {
      for (const a of document.getAnimations({ subtree: true })) {
        try {
          const t = a.effect?.getTiming?.() ?? {};
          if (t.iterations === Infinity) {
            a.currentTime = 0;
            a.pause();
          } else if (a.playState !== 'finished') {
            a.finish();
          }
        } catch {
          /* animaciones scroll-driven u otras no controlables */
        }
      }
    })
    .catch(() => undefined);
  await page.waitForTimeout(300);
}

/** Recorre la página para materializar imágenes lazy y vuelve arriba. */
async function scrollThrough(page) {
  await page.evaluate(() =>
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
  );
  await page.waitForTimeout(250);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(150);
}

class Auditor {
  constructor(browser) {
    this.browser = browser;
    this.issues = [];
    this.shots = 0;
  }

  async run({ phase, route, viewport, dataset = null, auth = false, login = false, state = null, zoom = null, screenshot = true, ready }) {
    const context = await this.browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
    });
    await installNetworkMocks(context, { dataset, auth });
    const page = await context.newPage();
    const tag = `${route.file}${state ? `_${state}` : ''}@${viewport.label}`;

    try {
      if (login) {
        await page.goto(`${BASE}/admin/login`, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('form input[type="email"]', { timeout: 20_000 });
        await page.fill('input[type="email"]', 'qa-admin@ingesocc.test');
        await page.fill('input[type="password"]', 'qa-password');
        await page.click('button[type="submit"]');
        await page.waitForURL('**/admin', { timeout: 15_000 });
      }

      await page.goto(BASE + route.path, { waitUntil: 'domcontentloaded', timeout: 30_000 });
      await settle(page, ready ?? route.ready);
      if (page.url().endsWith('/admin/login') && route.path !== '/admin/login') {
        this.issues.push({
          phase, route: route.path, viewport: viewport.label, url: page.url(),
          kind: 'guard', level: 'FAIL', detail: 'redirigió a /admin/login (el mock de sesión no aplicó)', selector: '-',
        });
        return;
      }
      await scrollThrough(page);

      if (zoom) {
        await page.addStyleTag({ content: `html { font-size: ${zoom}% !important; }` });
        await page.waitForTimeout(150);
      }

      const found = await page.evaluate(inspectInPage);
      for (const issue of found) {
        this.issues.push({ phase, route: route.path, viewport: viewport.label, url: page.url(), ...issue });
      }
      console.log(`  [${phase}] ${tag} → ${found.length} incidencias`);

      if (screenshot) {
        await page.screenshot({ path: join(OUT, `${tag}.png`), fullPage: true });
        this.shots++;
      }
    } catch (error) {
      this.issues.push({
        phase, route: route.path, viewport: viewport.label, url: BASE + route.path,
        kind: 'error', level: 'FAIL', detail: String(error.message || error), selector: '-',
      });
    } finally {
      await context.close();
    }
  }
}

async function main() {
  if (!existsSync(join(ROOT, 'dist', 'ingesocc-web', 'browser', 'index.html'))) {
    console.error('No se encontró dist/. Ejecuta pnpm build primero.');
    process.exit(1);
  }
  await mkdir(OUT, { recursive: true });
  const server = await startServer();
  const browser = await chromium.launch({ headless: true });
  const auditor = new Auditor(browser);
  const phases = new Set(ONLY);

  const wants = (name) => phases.has(name);
  const auditAllViewports = (phase, routes, { dataset = null, auth = false, login = false, viewports = AUDIT_VIEWPORTS, ...rest }) =>
    Promise.resolve().then(async () => {
      for (const vp of viewports) {
        for (const route of routes) {
          await auditor.run({ phase, route, viewport: vp, dataset, auth, login, ...rest });
        }
      }
    });

  try {
    // ── FASE baseline: públicas (seed) + admin (mock normal) ──
    if (wants('baseline')) {
      await auditAllViewports('baseline', PUBLIC_ROUTES, { dataset: null });
      await auditAllViewports('baseline', ADMIN_ROUTES, { dataset: 'normal', auth: true, login: true });
    }

    // ── FASE states: estados interactivos en móvil ──
    if (wants('states')) {
      const home = PUBLIC_ROUTES[0];
      const proyectos = PUBLIC_ROUTES[4];
      const contacto = PUBLIC_ROUTES[6];
      for (const vp of [AUDIT_VIEWPORTS[0], AUDIT_VIEWPORTS[2]]) {
        // Menú móvil abierto
        const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
        await installNetworkMocks(ctx, { dataset: null });
        const page = await ctx.newPage();
        await page.goto(BASE + home.path, { waitUntil: 'domcontentloaded' });
        await settle(page, home.ready);
        await page.getByRole('button', { name: /abrir menú/i }).click().catch(() => {});
        await page.waitForTimeout(400);
        const found = await page.evaluate(inspectInPage);
        for (const issue of found) {
          auditor.issues.push({ phase: 'states', route: '/ (menú abierto)', viewport: vp.label, url: page.url(), ...issue });
        }
        await page.screenshot({ path: join(OUT, `home_menu-open@${vp.label}.png`), fullPage: true });
        auditor.shots++;
        await ctx.close();

        // Errores de validación de /contacto
        const ctx2 = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
        await installNetworkMocks(ctx2, { dataset: null });
        const page2 = await ctx2.newPage();
        await page2.goto(BASE + contacto.path, { waitUntil: 'domcontentloaded' });
        await settle(page2, contacto.ready);
        await page2.locator('button[type="submit"]').first().click().catch(() => {});
        await page2.waitForTimeout(400);
        const found2 = await page2.evaluate(inspectInPage);
        for (const issue of found2) {
          auditor.issues.push({ phase: 'states', route: '/contacto (errores)', viewport: vp.label, url: page2.url(), ...issue });
        }
        await page2.screenshot({ path: join(OUT, `contacto_errores@${vp.label}.png`), fullPage: true });
        auditor.shots++;
        await ctx2.close();

        // Filtros de /proyectos
        const ctx3 = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
        await installNetworkMocks(ctx3, { dataset: null });
        const page3 = await ctx3.newPage();
        await page3.goto(BASE + proyectos.path, { waitUntil: 'domcontentloaded' });
        await settle(page3, proyectos.ready);
        const chips = page3.locator('button[aria-pressed]');
        const n = await chips.count();
        for (let i = 0; i < Math.min(n, 4); i++) {
          await chips.nth(i).click().catch(() => {});
          await page3.waitForTimeout(150);
        }
        const found3 = await page3.evaluate(inspectInPage);
        for (const issue of found3) {
          auditor.issues.push({ phase: 'states', route: '/proyectos (filtros)', viewport: vp.label, url: page3.url(), ...issue });
        }
        await page3.screenshot({ path: join(OUT, `proyectos_filtros@${vp.label}.png`), fullPage: true });
        auditor.shots++;
        await ctx3.close();
      }
    }

    // ── FASE landscape: horizontal móvil ──
    if (wants('landscape')) {
      await auditAllViewports('landscape', PUBLIC_ROUTES, { dataset: null, viewports: [LANDSCAPE_VIEWPORT] });
      await auditAllViewports('landscape', ADMIN_ROUTES, { dataset: 'normal', auth: true, login: true, viewports: [LANDSCAPE_VIEWPORT] });
    }

    // ── FASE zoom: texto 200 % en móvil ──
    if (wants('zoom')) {
      const zoomVps = AUDIT_VIEWPORTS.filter((v) => [320, 390].includes(v.width));
      await auditAllViewports('zoom', PUBLIC_ROUTES, { dataset: null, viewports: zoomVps, zoom: 200, screenshot: false });
      await auditAllViewports('zoom', ADMIN_ROUTES, { dataset: 'normal', auth: true, login: true, viewports: zoomVps, zoom: 200, screenshot: false });
    }

    // ── FASE data001: contenido extremo / vacío / muchos ──
    if (wants('data001')) {
      const extremePublic = [
        PUBLIC_ROUTES[0], // home (content blocks extremos)
        PUBLIC_ROUTES[2], // /servicios
        { path: `/servicios/${EXTREME_SERVICE_SLUG}`, ready: 'main h1', file: 'servicio-detalle-extremo' },
        PUBLIC_ROUTES[4], // /proyectos
        { path: `/proyectos/${EXTREME_PROJECT_SLUG}`, ready: 'main h1', file: 'proyecto-detalle-extremo' },
        PUBLIC_ROUTES[6], // /contacto
      ];
      await auditAllViewports('data001', extremePublic, { dataset: 'extreme', viewports: KEY_VIEWPORTS });

      const extremeAdmin = [
        { path: '/admin/proyectos', file: 'admin-proyectos-extremo' },
        { path: '/admin/proyectos/x01', file: 'admin-proyecto-editar-extremo' },
        { path: '/admin/servicios', file: 'admin-servicios-extremo' },
        { path: '/admin/servicios/xs1', file: 'admin-servicio-editar-extremo' },
        { path: '/admin/contenido', file: 'admin-contenido-extremo' },
        { path: '/admin/mensajes', file: 'admin-mensajes-extremo' },
        { path: '/admin/testimonios', file: 'admin-testimonios-extremo' },
        { path: '/admin/testimonios/xt1', file: 'admin-testimonio-editar-extremo' },
      ];
      await auditAllViewports('data001', extremeAdmin, { dataset: 'extreme', auth: true, login: true, viewports: KEY_VIEWPORTS });

      // Estados vacío / muchos en listados públicos y admin.
      const listRoutes = [PUBLIC_ROUTES[2], PUBLIC_ROUTES[4]];
      await auditAllViewports('data001-empty', listRoutes, { dataset: 'empty', viewports: [AUDIT_VIEWPORTS[0], AUDIT_VIEWPORTS[2]] });
      await auditAllViewports('data001-many', listRoutes, { dataset: 'many', viewports: [AUDIT_VIEWPORTS[0], AUDIT_VIEWPORTS[2]] });
      await auditAllViewports(
        'data001-many',
        [{ path: '/admin/proyectos', file: 'admin-proyectos-muchos' }, { path: '/admin/servicios', file: 'admin-servicios-muchos' }],
        { dataset: 'many', auth: true, login: true, viewports: [AUDIT_VIEWPORTS[0], AUDIT_VIEWPORTS[2]] },
      );
    }
  } finally {
    await browser.close();
    server.kill();
  }

  // ── Reporte ──
  const reportPath = join(ROOT, 'qa-artifacts', 'audit-report.json');
  await mkdir(join(ROOT, 'qa-artifacts'), { recursive: true });
  await writeFile(reportPath, JSON.stringify(auditor.issues, null, 2), 'utf8');

  const fails = auditor.issues.filter((i) => i.level === 'FAIL');
  const warns = auditor.issues.filter((i) => i.level === 'WARN');
  const byKind = {};
  for (const issue of auditor.issues) {
    const key = `${issue.kind}`;
    byKind[key] = (byKind[key] ?? 0) + 1;
  }

  console.log(`\nAuditoría completa: ${auditor.shots} capturas en ${OUT}`);
  console.log(`Incidencias: ${auditor.issues.length} (${fails.length} FAIL · ${warns.length} WARN)`);
  for (const [kind, count] of Object.entries(byKind).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${kind}: ${count}`);
  }
  console.log(`Reporte: ${reportPath}\n`);

  const dedup = new Map();
  for (const f of fails) {
    const key = `${f.kind} | ${f.detail}`;
    if (!dedup.has(key)) dedup.set(key, f);
  }
  for (const f of dedup.values()) {
    console.log(`✗ [${f.phase}] ${f.route} @ ${f.viewport} — ${f.detail}`);
  }
  if (warns.length > 0) {
    const dedupW = new Map();
    for (const w of warns) {
      const key = `${w.kind} | ${w.detail}`;
      if (!dedupW.has(key)) dedupW.set(key, w);
    }
    console.log(`\n⚠ Avisos (primeros 30 de ${warns.length}):`);
    for (const w of [...dedupW.values()].slice(0, 30)) {
      console.log(`⚠ [${w.phase}] ${w.route} @ ${w.viewport} — ${w.detail}`);
    }
  }

  const exitFails = FAIL_ON_WARN ? auditor.issues.length : fails.length;
  process.exit(exitFails > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
