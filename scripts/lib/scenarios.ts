import type { Page } from '@playwright/test';

// Shared search flow used by both E2E tests and screenshot capture.
// If the search UI changes, update this single file.

export async function searchAndOpen(page: Page, query: string): Promise<void> {
  await page.goto('/');
  const input = page.getByPlaceholder('주소 또는 지역명을 입력하세요');
  await input.waitFor({ state: 'visible', timeout: 10_000 });
  await input.fill(query);

  const result = page
    .locator('button')
    .filter({ hasText: /특별시|광역시|도\s|제주/ })
    .first();
  await result.waitFor({ state: 'visible', timeout: 15_000 });
  await result.click();

  // Wait for report to load
  await page.locator('text=/\\d+.*개 점포/').waitFor({ timeout: 60_000 });
}

export async function openCommercialTab(page: Page): Promise<void> {
  // Already on report screen — commercial tab is the default landing
  // If app changes to multi-tab, click here.
  await page.waitForTimeout(500);
}

export async function scrollToCategories(page: Page): Promise<void> {
  // PieChart / category breakdown lives below the summary
  const target = page.locator('text=/업종.*분포|카테고리|업종별/').first();
  if (await target.isVisible().catch(() => false)) {
    await target.scrollIntoViewIfNeeded();
  } else {
    await page.evaluate(() => window.scrollTo(0, 500));
  }
  await page.waitForTimeout(300);
}

export async function selectCategoryForCompetition(page: Page): Promise<void> {
  // Pick a popular category to trigger competition analysis
  const select = page.locator('select').first();
  if (await select.isVisible().catch(() => false)) {
    // 음식 → 치킨 (best-effort)
    await select.selectOption({ label: '음식' }).catch(() => {});
    const second = page.locator('select').nth(1);
    if (await second.isVisible().catch(() => false)) {
      await second.selectOption({ index: 1 }).catch(() => {});
    }
  }
  await page.waitForTimeout(1500);
  // Scroll to show competition card
  const card = page.locator('text=/경쟁.*밀도|등급/').first();
  if (await card.isVisible().catch(() => false)) {
    await card.scrollIntoViewIfNeeded();
  }
}

export async function scrollToPopulation(page: Page): Promise<void> {
  const target = page.locator('text=/유동인구|인구|시간대/').first();
  if (await target.isVisible().catch(() => false)) {
    await target.scrollIntoViewIfNeeded();
  } else {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  }
  await page.waitForTimeout(500);
}
