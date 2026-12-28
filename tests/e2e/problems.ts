import { test as base, type Page } from '@playwright/test';

/**
 * WebKit's timing complaint about the font preload, and nothing else. The preview server sends
 * `no-cache`, so WebKit fetches the font again and calls the preload unused when the machine is
 * slow. The live site's headers don't cause it.
 */
const FONT_PRELOAD =
  /^The resource http:\/\/127\.0\.0\.1:\d+\/fonts\/martian-mono\.woff2 was preloaded using link preload but not used within a few seconds from the window's load event\. Please make sure it wasn't preloaded for nothing\.$/;

/** Adds the page's uncaught errors and console messages of these types to `problems`. */
export function collectProblems(
  page: Page,
  problems: string[] = [],
  types: string[] = ['error'],
  ignore: (text: string) => boolean = () => false,
) {
  page.on('console', (message) => {
    const text = message.text();
    if (types.includes(message.type()) && !FONT_PRELOAD.test(text) && !ignore(text))
      problems.push(text);
  });
  page.on('pageerror', (error) => problems.push(error.message));
  return problems;
}

/** `test`, failing on any console error, warning or policy violation. */
export const test = base.extend<{ quiet: void }>({
  quiet: [
    async ({ page }, use) => {
      const problems = collectProblems(page, [], ['error', 'warning']);
      await use();
      base.expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});
