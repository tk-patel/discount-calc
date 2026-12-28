// Throwaway, with src/pages/dev/keypad.astro.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/dev/keypad/');
});

test('keys type into the focused field without moving focus', async ({ page }) => {
  const first = page.getByLabel('First value');
  const second = page.getByLabel('Second value');
  const key = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(first).toHaveAttribute('inputmode', 'none');

  await first.tap();
  for (const name of ['1', '2', '.', '5']) await key(name).tap();
  await expect(first).toHaveValue('12.5');
  await expect(first).toBeFocused();

  await key('Delete').tap();
  await expect(first).toHaveValue('12.');

  await second.tap();
  await key('7').tap();
  await key('0').tap();
  await expect(second).toHaveValue('70');
  await expect(first).toHaveValue('12.');
  await expect(second).toBeFocused();

  // Typing happens at the caret and replaces a selection.
  await second.selectText();
  await key('9').tap();
  await expect(second).toHaveValue('9');
});

test('native paste works', async ({ page }) => {
  const first = page.getByLabel('First value');
  const second = page.getByLabel('Second value');
  await first.fill('1,299.00');
  await first.selectText();
  await page.keyboard.press('ControlOrMeta+c');
  await second.focus();
  await page.keyboard.press('ControlOrMeta+v');
  await expect(second).toHaveValue('1,299.00');
});

test('is noindex and passes axe', async ({ page }) => {
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations).toEqual([]);
});
