const { test, expect } = require('@playwright/test');

test('landing page loads successfully', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/UniVerse/i);
  await expect(page.getByRole('heading', { name: /Empowering Minds/i })).toBeVisible();
});

test('hero CTA navigates to about page', async ({ page }) => {
  await page.goto('/');
  await page.locator('a[href="/about"]').first().click();
  await expect(page).toHaveURL(/\/about$/);
});
