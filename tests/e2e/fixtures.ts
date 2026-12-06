import { test as base } from "@playwright/test";

export { expect } from "@playwright/test";

/**
 * How each engine reports a navigation cancelled by another one: Chromium and WebKit's
 * "interrupted by another navigation", WebKit's "Frame load interrupted", and Firefox's
 * NS_BINDING_ABORTED.
 */
const INTERRUPTED = [
  "is interrupted by another navigation",
  "Frame load interrupted",
  "NS_BINDING_ABORTED",
];

/**
 * The shared `test` for every spec. Its `page.goto` retries, up to twice, only when the
 * browser reports the navigation was cancelled by another navigation. After a Server
 * Action the app refreshes the current route with router.refresh(), and WebKit cancels a
 * page.goto started while that soft refresh commits, and Firefox does too. Every other
 * navigation failure still fails the test, and no assertion is affected.
 */
export const test = base.extend({
  page: async ({ page }, provide) => {
    const goto = page.goto.bind(page);
    page.goto = async (url, options) => {
      for (let attempt = 1; ; attempt++) {
        try {
          return await goto(url, options);
        } catch (error) {
          const interrupted =
            error instanceof Error && INTERRUPTED.some((text) => error.message.includes(text));
          if (!interrupted || attempt >= 3) throw error;
        }
      }
    };
    await provide(page);
  },
});
