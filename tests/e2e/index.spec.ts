import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { collectProblems } from './problems';

test('index page loads cleanly and passes axe', async ({ page }) => {
  const errors = collectProblems(page);

  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('Discount Calculator');

  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations).toEqual([]);
  expect(errors).toEqual([]);
});
