import { expect, test, type Page } from '@playwright/test';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

const PUBLIC_ROUTES = ['/', '/access'] as const;

const PERSONAL_ROUTES = [
  '/personal',
  '/personal/onboarding',
  '/personal/my-heart',
  '/personal/ecg',
  '/personal/tracker',
  '/personal/journey',
  '/personal/insights',
  '/personal/connect',
] as const;

const CLINICAL_ROUTES = [
  '/overview',
  '/patients',
  '/patients/new',
  '/patients/pt-1042',
  '/assessments/new',
  '/risk-analysis',
  '/ecg-studio',
  '/ai-intelligence',
  '/research',
  '/settings',
] as const;

async function switchRoleViaStorage(page: Page, role: 'individual' | 'researcher') {
  await page.goto('/access');
  const cardLabel = role === 'individual' ? 'Individual User' : 'Researcher';
  await page.getByRole('button', { name: new RegExp(cardLabel, 'i') }).first().click();
  await page.getByRole('button', { name: new RegExp(`Enter as ${cardLabel}`, 'i') }).click();
  await page.waitForURL(role === 'individual' ? /\/personal/ : /\/overview/);
}

async function assertRouteHealthy(page: Page, route: string) {
  await page.goto(route, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#root')).not.toBeEmpty();
  await expect(page.locator('h1').first()).toBeVisible({ timeout: 15_000 });

  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    textLen: (document.getElementById('root')?.innerText ?? '').trim().length,
  }));

  expect(metrics.textLen, `${route} rendered empty content`).toBeGreaterThan(20);
  expect(
    metrics.scrollWidth,
    `${route} overflowed horizontally (${metrics.scrollWidth} > ${metrics.innerWidth})`,
  ).toBeLessThanOrEqual(metrics.innerWidth);
}

for (const vp of VIEWPORTS) {
  test(`all 20 routes render cleanly with zero overflow and zero runtime errors on ${vp.name} (${vp.width}x${vp.height})`, async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: vp.width, height: vp.height });

    for (const route of PUBLIC_ROUTES) {
      await assertRouteHealthy(page, route);
    }

    await switchRoleViaStorage(page, 'individual');
    for (const route of PERSONAL_ROUTES) {
      await assertRouteHealthy(page, route);
      if (vp.name === 'mobile' && route === '/personal') {
        const brandSpan = page.locator('header a[href="/personal"] span', {
          hasText: 'CardioSentinel',
        });
        await expect(brandSpan).toBeVisible();
        const fitsWithoutTruncation = await brandSpan.evaluate(
          (el) => el.scrollWidth <= el.clientWidth + 1,
        );
        expect(fitsWithoutTruncation, 'Mobile /personal brand wordmark should not truncate').toBe(
          true,
        );
      }
    }

    await switchRoleViaStorage(page, 'researcher');
    for (const route of CLINICAL_ROUTES) {
      await assertRouteHealthy(page, route);
    }

    expect(pageErrors, `Uncaught pageerror(s): ${pageErrors.join(' | ')}`).toEqual([]);
    expect(consoleErrors, `Console error(s): ${consoleErrors.join(' | ')}`).toEqual([]);
  });
}

test('role switching, physiological Zod validation, and ECG keyboard accessibility work end-to-end', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  // 1. Controlled role switching via /access
  await switchRoleViaStorage(page, 'individual');
  await expect(page).toHaveURL(/\/personal/);

  await page.goto('/access');
  await page.getByRole('button', { name: /Administrator/i }).first().click();
  await page.getByRole('button', { name: /Enter as Administrator/i }).click();
  await expect(page).toHaveURL(/\/ai-intelligence/);

  // 2. Physiological Zod validation in Personal Tracker
  await switchRoleViaStorage(page, 'individual');
  await page.goto('/personal/tracker');
  await page.getByRole('button', { name: /Log Entry/i }).click();
  await page.locator('#trk-sbp').fill('80');
  await page.locator('#trk-dbp').fill('90');
  await page.getByRole('button', { name: /Add Measurement/i }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: /Systolic BP must strictly exceed Diastolic BP/i }),
  ).toBeVisible();

  // 3. ECG Studio keyboard shortcut 'c' toggles calipers
  await switchRoleViaStorage(page, 'researcher');
  await page.goto('/ecg-studio');
  const ecgCanvasRegion = page.getByRole('region', {
    name: /Interactive ECG waveform canvas/i,
  });
  await expect(ecgCanvasRegion).toBeVisible({ timeout: 15_000 });
  await ecgCanvasRegion.focus();
  await page.keyboard.press('c');
  await expect(
    page.getByRole('button', { name: /Toggle ECG interval calipers/i }),
  ).toHaveAttribute('aria-pressed', 'true');
});
