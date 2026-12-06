import { test as base } from "@playwright/test";

export { expect } from "@playwright/test";

const INTERRUPTED = "is interrupted by another navigation";

/**
 * The shared `test` for every spec. Its `page.goto` retries, up to twice, only when the
 * browser reports the navigation was "interrupted by another navigation". After a Server
 * Action the app refreshes the current route with router.refresh(), and WebKit cancels a
 * page.goto started while that soft refresh commits. Chromium does not. Every other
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
          const interrupted = error instanceof Error && error.message.includes(INTERRUPTED);
          if (!interrupted || attempt >= 3) throw error;
        }
      }
    };
    await provide(page);
  },
});
