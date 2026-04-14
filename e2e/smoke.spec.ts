import { test, expect } from '@playwright/test';

// Real API smoke tests — sequential with delays to avoid rate limiting
// Run with: npx playwright test e2e/smoke.spec.ts

const TEST_ADDRESSES = [
  '서울 동작구 상도로 369',
  '마두역',
  '강남역',
  '부산 부전로 67',
  '제주시 관덕로 8',
];

test.describe.serial('상권스캔 스모크 테스트 (실 API)', () => {
  test.setTimeout(120_000);

  for (const query of TEST_ADDRESSES) {
    test(`${query}`, async ({ page }) => {
      await page.goto('/');

      // 1. Search
      const input = page.getByPlaceholder('주소 또는 지역명을 입력하세요');
      await expect(input).toBeVisible();
      await input.fill(query);

      // 2. Wait for autocomplete dropdown
      const resultButtons = page
        .locator('button')
        .filter({ hasText: /특별시|광역시|도\s|제주/ });
      await expect(resultButtons.first()).toBeVisible({ timeout: 10_000 });

      // 3. Select first result
      await resultButtons.first().click();

      // 4. Verify "개 점포" text appears (report loaded)
      await expect(page.locator('text=/\\d+.*개 점포/')).toBeVisible({
        timeout: 60_000,
      });

      // 5. Verify no error messages
      const errorEl = page.locator('text=불러올 수 없습니다');
      await expect(errorEl).not.toBeVisible({ timeout: 2_000 });

      // 10 second delay between tests to avoid rate limiting
      await page.waitForTimeout(10_000);
    });
  }
});
