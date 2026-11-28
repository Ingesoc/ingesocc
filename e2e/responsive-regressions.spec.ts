import { expect, test, type Page } from '@playwright/test';
import { inspectInPage } from '../tools/audit-shared.mjs';
import { installNetworkMocks } from '../tools/audit-fixtures.mjs';

const VIEWPORTS = [
  { width: 320, height: 568, label: '320' },
  { width: 390, height: 844, label: '390' },
  { width: 768, height: 1024, label: '768' },
  { width: 1024, height: 768, label: '1024' },
];

interface ResponsiveIssue {
  kind: string;
  level: string;
  detail: string;
}

async function settle(page: Page): Promise<void> {
  await page.waitForLoadState('domcontentloaded');
  await page.locator('main').first().waitFor({ timeout: 6_000 }).catch(() => undefined);
  await page.evaluate(() =>
    Promise.race([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise((resolve) => setTimeout(resolve, 1200)),
    ]),
  );
  await page.waitForTimeout(300);
}

async function expectResponsiveClean(
  page: Page,
  context: string,
  ignoreTargetSmall = false,
): Promise<void> {
  const issues = await page.evaluate<ResponsiveIssue[]>(inspectInPage);
  const relevant = ignoreTargetSmall
    ? issues.filter((issue) => issue.kind !== 'target-small')
    : issues;
  expect(
    relevant.map((issue) => `${issue.level} ${issue.kind}: ${issue.detail}`),
    `${context} debe quedar sin incidencias responsive`,
  ).toEqual([]);
}

async function loginWithMock(page: Page): Promise<void> {
  await page.goto('/admin/login', { waitUntil: 'domcontentloaded' });
  await page.locator('#email').fill('qa-admin@ingesocc.test');
  await page.locator('#password').fill('qa-password');
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/admin$/);
  await settle(page);
}

test.beforeEach(async ({ page }) => {
  await installNetworkMocks(page, { dataset: 'normal', auth: true });
});

test.describe('Responsive · regresiones corregidas', () => {
  for (const vp of VIEWPORTS) {
    test.describe(`público ${vp.label}`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      test('zoom 200% sin desbordamiento ni targets pequeños', async ({ page }) => {
        for (const path of ['/', '/servicios', '/proyectos', '/contacto', '/no-encontrada']) {
          await page.goto(path, { waitUntil: 'domcontentloaded' });
          await settle(page);
          await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
          await page.waitForTimeout(150);
          await expectResponsiveClean(page, `${vp.label} · ${path} · zoom 200%`);
        }
      });
    });
  }

  test.describe('menú público 320px', () => {
    test.use({ viewport: { width: 320, height: 568 } });

    test('abre sin solapar el header y con target de 44px', async ({ page }) => {
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await settle(page);

      const open = page.getByRole('button', { name: 'Abrir menú' });
      const openBox = await open.boundingBox();
      expect(openBox?.width ?? 0).toBeGreaterThanOrEqual(44);
      expect(openBox?.height ?? 0).toBeGreaterThanOrEqual(44);

      await open.click();
      const nav = page.getByRole('navigation', { name: 'Menú móvil' });
      await expect(nav).toBeVisible();

      const headerBox = await page.locator('header').first().boundingBox();
      const firstLinkBox = await nav.locator('a').first().boundingBox();
      expect(firstLinkBox?.y ?? 0).toBeGreaterThanOrEqual((headerBox?.y ?? 0) + (headerBox?.height ?? 0) - 1);

      const paddingTop = await nav.locator('div').first().evaluate((el) => parseFloat(getComputedStyle(el).paddingTop));
      expect(paddingTop).toBeGreaterThanOrEqual(96);
      await expectResponsiveClean(page, '320 · menú público abierto', true);
    });
  });

  test.describe('panel admin 320px', () => {
    test.use({ viewport: { width: 320, height: 568 } });

    test('drawer, logout y zoom 200% sin incidencias', async ({ page }) => {
      await loginWithMock(page);

      const menuBox = await page.getByRole('button', { name: 'Abrir menú del panel' }).boundingBox();
      expect(menuBox?.width ?? 0).toBeGreaterThanOrEqual(44);
      expect(menuBox?.height ?? 0).toBeGreaterThanOrEqual(44);

      const logoutBox = await page.getByRole('button', { name: /Cerrar sesión/i }).boundingBox();
      expect(logoutBox?.width ?? 0).toBeGreaterThanOrEqual(44);
      expect(logoutBox?.height ?? 0).toBeGreaterThanOrEqual(44);

      await page.getByRole('button', { name: 'Abrir menú del panel' }).click();
      const drawer = page.getByRole('dialog', { name: 'Navegación móvil del panel' });
      await expect(drawer).toBeVisible();
      const headerBox = await page.locator('app-admin-layout header').first().boundingBox();
      const drawerBox = await drawer.boundingBox();
      expect(drawerBox?.y ?? 0).toBeGreaterThanOrEqual((headerBox?.y ?? 0) + (headerBox?.height ?? 0) - 1);
      await expectResponsiveClean(page, '320 · panel admin con drawer abierto');

      await page.getByRole('button', { name: 'Cerrar menú del panel' }).click();
      await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
      await page.waitForTimeout(150);
      await expectResponsiveClean(page, '320 · panel admin zoom 200%');
    });
  });

  test.describe('panel admin 1440px', () => {
    test.use({ viewport: { width: 1440, height: 900 } });

    test('sidebar no duplica el contenido', async ({ page }) => {
      await loginWithMock(page);
      const asideBox = await page.locator('aside').first().boundingBox();
      const mainBox = await page.locator('main').first().boundingBox();
      expect(asideBox?.width ?? 0).toBeCloseTo(256, 0);
      expect(mainBox?.x ?? 0).toBeCloseTo((asideBox?.x ?? 0) + (asideBox?.width ?? 0), 0);
      await expectResponsiveClean(page, '1440 · panel admin');
    });
  });
});
