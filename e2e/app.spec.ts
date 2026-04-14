import { test, expect } from '@playwright/test';

test.describe('상권스캔 기본', () => {
  test('homepage loads with tagline', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('이 자리에 창업해도 될까?')).toBeVisible();
  });

  test('search input is visible', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByPlaceholder('주소 또는 지역명을 입력하세요'),
    ).toBeVisible();
  });

  test('typing shows autocomplete dropdown', async ({ page }) => {
    await page.goto('/');
    const input = page.getByPlaceholder('주소 또는 지역명을 입력하세요');
    await input.fill('강남역');

    // Wait for autocomplete results to appear
    const dropdown = page.locator('button').filter({ hasText: /특별시|광역시|도\s/ });
    await expect(dropdown.first()).toBeVisible({ timeout: 10_000 });
  });
});
