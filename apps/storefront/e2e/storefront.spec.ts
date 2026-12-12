import { expect, test } from '@playwright/test';

test.describe('PURAVI E2E Storefront Flow', () => {
  test('guest can browse, search, add to bag, and reach checkout login gate', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // Navigate to Store
    await page.getByRole('link', { name: 'Shop All Drops' }).click();
    await expect(page).toHaveURL(/\/store/);

    // Open first product
    const firstProduct = page.locator('article a').first();
    await firstProduct.click();
    await expect(page).toHaveURL(/\/product\//);

    // Add to bag
    await page.getByRole('button', { name: /Add to Bag/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    // Proceed to Checkout -> should prompt login for guest
    await page.getByRole('button', { name: /Checkout/i }).click();
    await expect(page).toHaveURL(/\/checkout/);
    await expect(page.getByText(/Sign In to Checkout/i)).toBeVisible();
  });

  test('mobile viewport (375px) has no horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);
  });
});
