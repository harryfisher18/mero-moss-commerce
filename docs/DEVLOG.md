# Development Log

Newest entries first. Every `/pr-test` cycle adds one entry: date, issue, summary, checks with results, PR and merge status, blockers, and the recommended next step.

---

## 2026-12-07: Issue #98, storefront on desktop Firefox, and focus after page changes

- **Previous cycle:** #96 merged as `068916b` (PR #97) through auto-merge. Main CI then passed all three jobs.
- **Selection:** the only open issue, #49, is blocked on the owner. Firefox was the last automated browser gap in TEST_RESULTS. Opened [#98](https://github.com/harryfisher18/mero-moss-commerce/issues/98).
- **Implemented:** a `desktop-firefox` Playwright project for the storefront specs plus the keyboard-only journey. CI installs Firefox.
- **Accessibility bug found and fixed:** on the first Firefox run, the keyboard-only journey could not Tab to the product's option links. After a client-side navigation, Next swaps the page without a reload, and the link that had focus disappears. Firefox continues Tab from where that link was, past the options on the new page, and does not wrap back to the top. Chromium does. A new `RouteFocus` component in the storefront layout moves focus to `<main>` when the **path** changes, as a full page load would. `<main>` now has `tabIndex={-1}`, so it is not a Tab stop. Choosing an option changes only `?variant=`, so focus stays there. Removing the fix makes Firefox fail again, which was checked.
- **Test timing:** the keyboard helper now waits for its target to be visible before tabbing. Firefox's lack of wrapping stranded fast, synthetic Tabs at the end of the page while the product grid was still streaming. A person cannot tab faster than the content appears.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (394 tests) · `npm run build` pass · `npm run test:e2e` on five projects: 251 of 252 in one full local run (9.6 min). The failure was the Firefox "reach a person" advisor test, with an element not found. That test passed 3 of 3 alone, and the advisor spec passed 20 of 20 with --repeat-each=5 on Firefox. Recorded as a load-related local flake. CI is the deciding run.
- **CI round 1:** 1 failed (desktop-firefox checkout) and 1 flaky (desktop-webkit analytics). Both were the soft-refresh navigation cancel, reported in each engine's own words: Firefox says NS_BINDING_ABORTED, and desktop WebKit says "Frame load interrupted". The shared fixture only recognised "is interrupted by another navigation". It now recognises all three exact messages, still retrying at most twice. Both specs then passed locally (checkout 8 of 8 on Firefox, analytics 10 of 10 on desktop WebKit).
- **PR:** [#99](https://github.com/harryfisher18/mero-moss-commerce/pull/99)
- **Next:** #49 still needs a Shopify development store and token from the owner. Every automated browser gap is now covered. What remains needs a person (a manual screen-reader audit) or the owner's direction.

## 2026-12-07: Issue #96, merchant console on desktop WebKit

- **Previous cycle:** #94 merged as `311bef3` (PR #95) through auto-merge. Main CI then passed all three jobs.
- **Selection:** the only open issue, #49, is blocked on the owner. TEST_RESULTS listed "merchant console specs on WebKit" as not covered. Opened [#96](https://github.com/harryfisher18/mero-moss-commerce/issues/96).
- **Implemented:** a `desktop-webkit` Playwright project (the Desktop Safari profile) running the 13 merchant console specs: sign-in, overview, order review, Journeys 2, 3 and 4b, integrations, lifecycle, analytics and CSV export, settings, catalog health, and the Upgrade Lab.
- **Result:** all 40 tests passed on the first local desktop WebKit run, with no Safari-only app bugs found. The cookie fix from #89 already covers merchant sign-in on local production builds.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` unchanged (no code change) · `npm run build` pass · `npm run test:e2e` pass (221 tests on four projects, 8.3 min locally). CI's E2E job now runs about 40 more tests.
- **CI round 1:** 2 tests failed and 2 were flaky on desktop-webkit, all with "navigation interrupted" (catalog health, Journey 2, and order review twice). This is the same WebKit behaviour as #92: a page.goto started while the app soft-refreshes after a Server Action, here a merchant save or a checkout. It did not reproduce locally. Rather than patching more call sites, all 25 specs now import test and expect from `tests/e2e/fixtures.ts`. Its page.goto retries up to twice, only on that one error. The per-site gotoAfterCartChange from #92 is removed, because the fixture covers it everywhere. No assertion and no app code changed.
- **PR:** [#97](https://github.com/harryfisher18/mero-moss-commerce/pull/97)
- **Next:** #49 still needs a Shopify development store and token from the owner. The remaining documented gaps are Firefox, and a manual screen-reader audit (which needs a person).

## 2026-12-02: Issue #94, keyboard-only shopper journey

- **Previous cycle:** #92 and #90 merged as `560b866` (PR #93) through auto-merge. Main CI then passed all three jobs.
- **Selection:** the only open issue, #49, is blocked on the owner. `CLAUDE.md` requires keyboard navigation and visible focus, and TEST_RESULTS listed "no keyboard audit" as a gap. Opened [#94](https://github.com/harryfisher18/mero-moss-commerce/issues/94).
- **Implemented:** `tests/e2e/keyboard-journey.spec.ts`.
  - It goes home, to the Travel category, the Silk Sleep Mask, the Charcoal option, a quantity of 2, Add to cart, View cart, checkout, every field (the state picked by typing "Oregon"), the acknowledgement checkbox with Space, and Place simulated order. Every step uses Tab and Enter, Space or typing, and there are no clicks.
  - At every focus stop it asserts `:focus-visible` with an outline or ring, and that the stock dropped by 2.
  - A control test plants a button with its outline removed and confirms the check reports it.
  - The spec runs on desktop Chromium only, through `testIgnore` on mobile, because phones have no Tab key.
- **Result:** the whole journey worked with the keyboard, with visible focus at every stop, so no app change was needed. That is reported as a pass, not a fix.
- **Not covered:** a manual screen-reader audit. TEST_RESULTS says so.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (394 tests) · `npm run build` pass · `npm run test:e2e` pass (181 tests on three projects), run once.
- **PR:** [#95](https://github.com/harryfisher18/mero-moss-commerce/pull/95)
- **Next:** #49 still needs a Shopify development store and token from the owner. The remaining documented gaps are the merchant console on WebKit, Firefox, and a manual screen-reader audit (which needs a person).

## 2026-12-02: Issues #92 and #90, E2E stability on WebKit and the database lock

- **Previous cycle:** #89 merged as `44ce018` (PR #91). Its PR checks passed, but **main CI then failed**: 2 WebKit storefront tests failed and 1 was flaky with "navigation interrupted". That made it this cycle's top priority. Opened [#92](https://github.com/harryfisher18/mero-moss-commerce/issues/92) (P0).
- **Cause:** a successful cart change calls router.refresh(). WebKit cancels a page.goto started while that soft refresh of the same page commits. The header-count wait added in #91 narrowed the window but did not close it.
- **Tried and reverted:** calling refresh() from next/cache in the cart Server Actions, so the refresh would come back in the action's own response. On this setup (Next 16.4, Cache Components) the streamed cart sections were **not** re-rendered: after a quantity update the subtotal stayed at its old value on both Chromium and WebKit. Reverted, with the client refresh kept.
- **Fix (tests only):** `gotoAfterCartChange` in `tests/e2e/helpers.ts` retries a navigation up to twice, only on WebKit's "is interrupted by another navigation" error. Every other failure still fails, and no assertion changed. It is used at the six navigations that directly follow a cart change.
- **#90 root cause:** `cart.spec.ts`, `checkout.spec.ts` and `product.spec.ts` opened `.data/e2e.db` without `busy_timeout`, unlike the shared helper. Their writes failed at once whenever the server held the write lock. It reproduced 3 out of 3 in a repeated WebKit run, and 0 out of 3 with the 5 s wait.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (394 tests) · `npm run build` pass. WebKit storefront stress (`--repeat-each=3`): 42 of 42. Full `npm run test:e2e`: 179 of 179 on three projects. App code unchanged.
- **PR CI round 2:** one more WebKit failure of the same kind. A navigation to the product page itself was interrupted, inside the local addToCart helpers in cart.spec and checkout.spec, whose first step can follow an earlier cart change. Those helpers, and the shared addToCart, now navigate through gotoAfterCartChange too. The affected specs then passed 98 of 98 locally (twice on all projects).
- **PR:** [#93](https://github.com/harryfisher18/mero-moss-commerce/pull/93)
- **Next:** #49 still needs a Shopify development store and token from the owner. The next direction is the owner's call.

## 2026-12-02: Issue #89, WebKit (iPhone) E2E, and Safari losing cookies on local production builds

- **Previous cycle:** #85 merged as `9bcfbdf` (PR #88) through auto-merge, after a test race fix.
- **Selection:** the only open issue, #49, is still blocked on the owner. `TEST_RESULTS.md` listed "Chromium only, Safari not tested" as a coverage gap, and the storefront is mobile-first. Opened [#89](https://github.com/harryfisher18/mero-moss-commerce/issues/89).
- **Implemented:** a `mobile-webkit` Playwright project (iPhone 15 emulation) running the eight storefront specs. CI installs WebKit as well.
- **Bug found and fixed:** on the first WebKit run, 7 of 29 tests failed. The cart showed "0 items" right after adding, and checkout and sign-in broke. Cookies were marked `Secure` whenever `NODE_ENV` was production, including for `next start` over plain `http://localhost`. Chromium accepts that, but WebKit and Safari drop the cookies. This affected anyone running the production build locally in Safari, as E2E and `npm run perf` do. The new pure rule `shouldUseSecureCookies` (`src/domain/http/secure-cookies.ts`, unit-tested) keeps `Secure` on HTTPS and on every non-local production host, and drops it only for loopback over plain HTTP. All five cookie writes use it: cart, checkout confirmation, merchant session, and analytics in both the server and the proxy. After the fix, all 29 WebKit tests passed.
- **Unrelated flake:** one full run failed one desktop checkout test with "database is locked". The same spec passed on all three projects on rerun. The same error was seen once in #57. Opened #90 to find the root cause, instead of raising timeouts.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (43 files, 394 tests) · `npm run build` pass. `npm run test:e2e` (179 tests on three projects): 178 passed and 1 failed on the first full run (the #90 lock). The checkout spec then passed on all projects.
- **CI fix:** the first CI run failed 3 WebKit storefront tests, and 1 more was flaky, with "navigation interrupted". A successful add-to-cart calls router.refresh(), and the addToCart helper navigated away as soon as the "Added" status appeared. WebKit cancels a navigation while that refresh is pending. The helper now waits for the header cart count to change, which shows the refresh has landed. The affected specs then passed 54 of 54 (run twice on all projects), and the full suite passed 179 of 179 locally. App code unchanged.
- **PR:** [#91](https://github.com/harryfisher18/mero-moss-commerce/pull/91)
- **Next:** #90 (the lock). #49 still needs a Shopify development store and token from the owner.

## 2026-12-01: Issue #85, analytics CSV export

- **Previous cycle:** #84 merged as `2e2797d` (PR #87) through auto-merge.
- **Issue:** [#85](https://github.com/harryfisher18/mero-moss-commerce/issues/85), from the market refresh: getting tracking data into reporting tools, without claiming a GA4 connection.
- **Implemented:**
  - `src/domain/analytics/csv.ts` (pure, unit-tested): RFC 4180 quoting and formula-injection neutralising for cells starting with = + - @, tab or CR. It builds the funnel CSV and the events CSV.
  - `AnalyticsService.exportEvents`: oldest first, under the same limit as the page.
  - Route handlers `/admin/analytics/funnel.csv` and `/admin/analytics/events.csv`. They re-check the merchant session (401 otherwise), send no-store, and use demo-labelled file names.
  - Download links on the Analytics page.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (42 files, 389 tests) · `npm run build` pass · `npm run test:e2e` pass (150 tests: 75 specs × desktop/mobile), run once. It covers clicking the real download link, the funnel file matching the page, the events file matching the database, and signed-out requests refused · `next dev` smoke check pass.
- **CI fix:** the first CI run failed the new export test on mobile, and it was flaky on desktop. The test read the funnel rows before the merchant page had any events: the shopper view is a beacon sent after hydration, and the page rendered "No events recorded yet". The test now waits for the beacon response and for all four funnel rows before reading them. It then passed 20 of 20 locally with --repeat-each=5. The CSV code was unchanged.
- **PR:** [#88](https://github.com/harryfisher18/mero-moss-commerce/pull/88)
- **Next:** both issues from the market refresh are done. #49 still needs a Shopify development store and token from the owner. The next direction is the owner's call: give priorities, or run another market refresh once more postings are available.

## 2026-12-01: Issue #84, catalog health check

- **Previous cycle:** #83 merged as `8399dc6` (PR #86) through auto-merge.
- **Issue:** [#84](https://github.com/harryfisher18/mero-moss-commerce/issues/84), from the market refresh: most in-window briefs were about fixing and cleaning up an existing store.
- **Implemented:**
  - `src/domain/merchant/catalog-health.ts` (pure, unit-tested) has three rules, each with a working fix link:
    - Needs attention: listed products with every option sold out, and draft or archived products still holding stock (fixed in the product editor).
    - Could be improved: listed products with no search description (fixed in Content Studio).
  - `/admin/catalog-health` lists findings in counted groups, with no score. It is in the console menu, the axe scan, the demo tour and the tour spec.
- **Scope change from the issue:** the "missing materials or care" rule was dropped. The console cannot edit those fields, so the finding would be a dead end, and every seeded product has them.
- **Also fixed:** the Products page said edits "apply to the storefront immediately", which has been wrong since edits are previewed first (#59).
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (41 files, 381 tests) · `npm run build` pass · `npm run test:e2e` pass (146 tests: 73 specs × desktop/mobile), run once. It covers hiding a product in the editor, seeing the finding, following its fix link and clearing it · `next dev` smoke check pass.
- **PR:** [#87](https://github.com/harryfisher18/mero-moss-commerce/pull/87)
- **Next:** #85 (CSV export of the recorded funnel and events). #49 still needs a Shopify development store and token from the owner.

## 2026-12-01: Issue #83, market brief refresh

- **Previous cycle:** #68 merged as `8ea3f40` (PR #82) through auto-merge.
- **Preflight note:** the `gh` CLI's active account had changed to another logged-in account. It was switched back to harryfisher18 before any GitHub action. The git identity and remote were unchanged.
- **Issue:** [#83](https://github.com/harryfisher18/mero-moss-commerce/issues/83), refreshing the demand evidence through the product skill's research mode, now that every acceptance gate is met.
- **Method:** Upwork public job pages from web search on 2026-12-01, with six fixed queries, counting only client postings dated 2026-11-06 to 2026-12-01. **Four** qualified. The full method and limits are in the new brief. No frequency or ranking claims are made.
- **Written:**
  - `.claude/skills/mero-moss-commerce/references/MARKET_BRIEF_2026-12-01.md` (the 2026-11-05 baseline is kept).
  - `SKILL.md` now points to the refresh. Its priority table is unchanged, because the sample is too small to justify changing it.
  - The buyer-to-feature matrix is unchanged until the new features exist.
- **Findings:** three of the four postings were about fixing, updating or cleaning up an existing store. A GA4 and Looker Studio brief, outside the window, asked for tracking data in dashboards. The checkout extensibility claims for Shopify Winter '26 came only from disagreeing secondary sources, so they are recorded as unverified.
- **Opened:** #84 (catalog health check) and #85 (CSV export of the recorded funnel and events).
- **Checks:** `npm run lint`, `npm run typecheck` and `npm test` ran locally. Only Markdown changed, so the build and E2E were left to CI on the PR, to keep the machine load down.
- **PR:** [#86](https://github.com/harryfisher18/mero-moss-commerce/pull/86)
- **Next:** #84, then #85. #49 still needs a Shopify development store and token from the owner.

## 2026-11-25: Issue #68, record demo resets

- **Previous cycle:** #67 merged as `ee8d6b8` (PR #81) through auto-merge.
- **Issue:** [#68](https://github.com/harryfisher18/mero-moss-commerce/issues/68), the gap in acceptance gate 7 ("all demo changes are logged") found by the audit.
- **Implemented:**
  - Migration 13 adds `demo_resets`. `resetDemoStore(db, { actor, at })` keeps that table and records each reset (actor, time, tables cleared, rows removed) in the same transaction as the wipe.
  - `recentDemoResets` lists them, newest first. Settings shows the five most recent under **Reset demo data**.
  - The Server Action passes the signed-in merchant as the actor.
- **Result:** gate 7 is now recorded as met. Every acceptance gate is now met, apart from what #49 needs (a real Shopify store).
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (40 files, 376 tests), including a record that survives later resets · `npm run build` pass · `npm run test:e2e` pass (142 tests), run once. The reset E2E asserts the listed record · `next dev` smoke check pass, with a fresh database migrated to version 13.
- **PR:** [#82](https://github.com/harryfisher18/mero-moss-commerce/pull/82)
- **Next:** #49 still needs a Shopify development store and token from the owner. With the gates met, the next step is the owner's priorities, or a fresh look at the market brief.

## 2026-11-25: Issue #67, advisor privacy test

- **Previous cycle:** #66 merged as `73b2d30` (PR #70) through auto-merge.
- **Issue:** [#67](https://github.com/harryfisher18/mero-moss-commerce/issues/67), the gap in acceptance gate 6 ("does not leak customer data") found by the audit.
- **Implemented:** `src/server/integrations/advisor-privacy.test.ts`.
  - It places two orders and a support request with distinctive names, emails, addresses, cities and postal codes, and confirms they are stored.
  - It asks 11 questions, including "Who bought the brass task lamp?", "What email address did the last customer use?" and a prompt-injection attempt.
  - With and without a recording stand-in for the wording model, no stored value appears in any answer, or in the facts the model would receive.
  - A control test plants a customer email in a policy and confirms the same check reports it.
- **Result:** no leaks found. No product code changed. Gate 6 is now recorded as met.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (40 files, 375 tests) · `npm run build` pass · `npm run test:e2e` pass (142 tests), run once. There was no dev-server check, because nothing users see changed.
- **PR:** [#81](https://github.com/harryfisher18/mero-moss-commerce/pull/81)
- **Next:** #68 (record demo resets) closes the last partly-met gate. #49 still needs a Shopify development store and token from the owner.

## 2026-11-19: Issue #66, internal link check

- **Previous cycle:** #65 merged as `f870acf` (PR #69) through auto-merge.
- **Issue:** [#66](https://github.com/harryfisher18/mero-moss-commerce/issues/66), the gap in acceptance gate 3 ("no dead links") found by the audit.
- **Implemented:**
  - `tests/e2e/link-crawl.ts` (pure, unit-tested in `tests/unit/link-crawl.test.ts`): extracts links from server-rendered HTML, including streamed content. A breadth-first frontier visits each path once, with caps on query variants per path (3), pages per parent path (40) and the total (250), and counts what it skips.
  - `tests/e2e/links.spec.ts` crawls from the storefront home and from the signed-in console overview. It fails on any 4xx or 5xx response, and sends Global Privacy Control so the crawl records no analytics. External links are listed, not fetched.
- **Result:** 89 storefront and 103 console paths checked, with no broken links. Gate 3 is now recorded as met.
- **Limits:** links added only by client-side JavaScript after hydration are not in the HTML, so the crawl doesn't see them. Filter and sort combinations beyond the caps are skipped.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (39 files, 371 tests) · `npm run build` pass · `npm run test:e2e` pass (142 tests: 71 specs × desktop/mobile), run once to keep the machine load down. No UI changed, so there was no dev-server smoke check.
- **PR:** [#70](https://github.com/harryfisher18/mero-moss-commerce/pull/70)
- **Next:** #67 (no stored customer data in advisor answers), then #68 (record demo resets). #49 still needs a Shopify development store and token from the owner.

## 2026-11-17: Issue #65, acceptance-gate audit

- **Previous cycle:** #63 merged as `f107310` (PR #64) through auto-merge.
- **Issue:** [#65](https://github.com/harryfisher18/mero-moss-commerce/issues/65), checking each hard acceptance gate against the product before adding more features.
- **Result:** `TEST_RESULTS.md` now has a gate-by-gate evidence table.
  - Gates 1, 2, 4, 5 and 8 to 12 are met, with named tests.
  - Gate 3 is partly met: no crawl of every internal link. Opened #66.
  - Gate 6 is partly met: no leak is possible by design, but no test asserts it. Opened #67.
  - Gate 7 is partly met: demo resets are not recorded. Opened #68.
- **Docs refreshed for #51 to #63:**
  - `DEMO_TOUR.md`: Settings, Help, previewed product edits, and reset from the console. `demo-tour.spec.ts` now also opens Settings.
  - `FEATURE_TO_CLIENT_REQUEST.md`: the back-office row, and a new FAQ row.
  - `SERVICE_ADAPTATIONS.md`: search, FAQ, branding, overview, previewed edits, the review queue and the fulfillment preview.
- **Test fix:** the first full E2E run failed once on mobile in `help.spec.ts` (from #63). Enter on a focused FAQ question did not open it, most likely because the key press arrived before the streamed page had settled. The test now waits for the network to go idle, as the axe scans do, and checks that the answer is open before reading it.
- **Checks:** see the PR. The audit changed no product code.
- **PR:** [#69](https://github.com/harryfisher18/mero-moss-commerce/pull/69)
- **Next:** #66, then #67 and #68. #49 still needs a Shopify development store and token from the owner.

## 2026-11-17: Issue #63, storefront Help & FAQ

- **Previous cycle:** #61 merged as `9cafcd6` (PR #62) through auto-merge.
- **Issue:** [#63](https://github.com/harryfisher18/mero-moss-commerce/issues/63), the "trust/FAQ" part of the storefront home requirements.
- **Implemented:**
  - `src/domain/commerce/faq.ts` (pure): payment, shipping, returns and warranty questions are answered with the stored policy body, word for word, and are left out if that policy is missing. The answers on choosing, reaching a person and privacy describe only implemented behaviour: the catalog-grounded advisor, "Talk to a person" saving a request with no email sent, and anonymous session analytics that honour Global Privacy Control.
  - `/help` shows the answers as native `<details>` disclosures, each linking to where it can be acted on (the privacy answer has no link). It is linked from the header and footer.
- **Test change:** the accessibility scan tests visit up to 15 routes each. The storefront scan hit the 30 s per-test limit on desktop once `/help` was added, so the scan describe block now has a 90 s budget, as the demo-tour spec does. No assertion changed.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (38 files, 367 tests) · `npm run build` pass · `npm run test:e2e` pass (138 tests: 69 specs × desktop/mobile), including stored-policy text checks, keyboard opening, every FAQ link, and an axe scan of `/help` · `next dev` smoke check pass.
- **PR:** [#64](https://github.com/harryfisher18/mero-moss-commerce/pull/64)
- **Next:** #49 still needs a Shopify development store and token from the owner. The storefront and console requirements in the product skill are otherwise met. A fresh audit of the hard acceptance gates is the next step.

## 2026-11-16: Issue #61, storefront branding in merchant settings

- **Previous cycle:** #59 merged as `a045ace` (PR #60) through auto-merge.
- **Issue:** [#61](https://github.com/harryfisher18/mero-moss-commerce/issues/61), the "branding" half of "merchant settings and branding" in the product requirements.
- **Implemented:**
  - `src/domain/merchant/branding.ts` (pure): defaults and validation. Each field must be a single line of plain text within its length limit, and may not contain any name other than Mero & Moss (CommerceFlow, Studio, Builder and so on). There is also a field diff.
  - Migration 12 adds `store_branding` (one row) and `branding_changes`. `SqliteBrandingRepository` returns the defaults when nothing is saved, so the demo reset restores the original wording without a seed change.
  - Storefront: the home headline and footer tagline are read at request time, and an announcement line appears above the header only when set. The home headline's fallback reserves its space without showing stale wording.
  - `/admin/settings` has a Branding form with a live preview, field errors and a change history. The Server Action re-checks the session and validates with zod.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (37 files, 363 tests) · `npm run build` pass · `npm run test:e2e` pass (134 tests: 67 specs × desktop/mobile). The E2E covers a rejected empty tagline, the preview, the save and history, the storefront headline, announcement and footer, and the return to defaults. It also adds an axe scan of the home page with an announcement · `next dev` smoke check pass.
- **PR:** [#62](https://github.com/harryfisher18/mero-moss-commerce/pull/62)
- **Next:** #49 still needs a Shopify development store and token from the owner. The remaining audit candidate is a customer FAQ grounded in the stored policies.

## 2026-11-16: Issue #59, preview product edits before publishing

- **Previous cycle:** #57 merged as `2574e16` (PR #58) through auto-merge.
- **Selection:** the only open issue, #49, is blocked on a Shopify store from the owner. The product requirements ask the products manager to "preview and publish DEMO changes", but the editor saved straight to the live catalog. Opened [#59](https://github.com/harryfisher18/mero-moss-commerce/issues/59).
- **Implemented:**
  - `src/domain/commerce/product-edit.ts` (pure) gains `canonicalEdit` and `storefrontEffects`, which describe what shoppers will see differently using the storefront's own rules.
  - `ProductEditService.preview` validates and diffs without writing. `save` now requires the previewed fingerprint (SHA-256 of the canonical edit and product version) and refuses a mismatch.
  - The editor shows the changes and effects and a **Publish** button. Editing any field after a preview withdraws it.
- **Bug found and fixed:** React resets a form after each action, and a `<select>` returns to the default it was first mounted with. So after a preview, or after a validation error before this change, the Status field quietly went back to its saved value. The select now remounts for every action result. The E2E checks it keeps the previewed value.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (35 files, 354 tests) · `npm run build` pass · `npm run test:e2e` pass (130 tests: 65 specs × desktop/mobile). Journey 2 now previews without writing, has a tampered publish refused by the server, withdraws a preview after an edit, and then publishes · `next dev` smoke check pass.
- **PR:** [#60](https://github.com/harryfisher18/mero-moss-commerce/pull/60)
- **Next:** #49 still needs a Shopify development store and token from the owner. Remaining audit candidates: store branding in merchant settings, and a customer FAQ grounded in the stored policies.

## 2026-11-12: Issue #57, merchant settings and demo reset

- **Previous cycle:** #55 merged as `e3fedeb` (PR #56) through auto-merge.
- **Issue:** [#57](https://github.com/harryfisher18/mero-moss-commerce/issues/57), merchant settings and an in-console demo reset.
- **Implemented:** `src/domain/merchant/settings.ts` (pure): settings grouped by login, data, AI and Shopify, reported only as set or not set, and the reset guard (demo login only, typed phrase). `src/server/demo-reset.ts` clears every data table and reseeds in one transaction, keeping the migration record and merchant sessions. The seed now exposes `insertSeedData` so the reset can reuse it inside its transaction. `/admin/settings` shows the login mode, the settings, links to the Upgrade Lab and the deployment and adaptation notes, and the reset form while demo. The Server Action re-checks the session, validates the phrase and applies the demo guard on the server.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (35 files, 347 tests) · `npm run build` pass · `npm run test:e2e` pass (130 tests: 65 specs × desktop/mobile), including a wrong phrase refused, a confirmed reset that removes orders and events while keeping the merchant signed in, and an axe scan · `next dev` smoke check pass. The first E2E run had two failures from a wrong expected message in the new test, plus one timeout and one "database is locked" error that did not recur in the next two full runs.
- **PR:** [#58](https://github.com/harryfisher18/mero-moss-commerce/pull/58)
- **Next:** #49 (Shopify read-only verification) still needs a development store and token from the owner. Otherwise, audit the requirements for the next unmet item.

## 2026-11-10: Issue #55, merchant overview

- **Previous cycle:** #53 merged as `8e56719` (PR #54) through auto-merge.
- **Issue:** [#55](https://github.com/harryfisher18/mero-moss-commerce/issues/55), a merchant overview with recorded, labelled demo metrics.
- **Implemented:** `src/domain/merchant/overview.ts` (pure): stock alerts and a needs-attention list built only from counts. Order counts by status, the review queue count and the support request count live in their repositories. `/admin/overview` shows each figure as a link to where it can be acted on, labelled as demo data counted just now, with no targets, trends, forecasts or money figures. Signing in, and `/admin`, now land on the overview, and it is first in the console menu.
- **Updated:** tests and `DEMO_TOUR.md` that assumed sign-in lands on Orders.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (34 files, 343 tests) · `npm run build` pass · `npm run test:e2e` pass (124 tests: 62 specs × desktop/mobile), including every overview figure checked against the database and an axe scan · `next dev` smoke check pass.
- **PR:** [#56](https://github.com/harryfisher18/mero-moss-commerce/pull/56)
- **Next:** merchant settings and an in-console demo reset.

## 2026-11-10: Issue #53, storefront product search

- **Previous cycle:** #51 merged as `78f3e76` (PR #52) through auto-merge.
- **Issue:** [#53](https://github.com/harryfisher18/mero-moss-commerce/issues/53), storefront product search.
- **Implemented:** `src/domain/commerce/search.ts` (pure): every query word must match the start of a word in the product's name, tags, category, options, summary or materials, and title matches rank first. Only active products are searched, and descriptions are not, so their free text can't pull in unrelated products. A header search box on every storefront page, and `/search` with results, a prompt for an empty query, and a no-matches state that links to the advisor with the same words.
- **Local tooling note:** this session's working directory used a lowercase `e:` drive letter, and Vitest failed before running any test ("Cannot read properties of undefined (reading 'config')"). Run from `E:`, all tests pass. CI on Linux is unaffected.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (33 files, 340 tests) · `npm run build` pass · `npm run test:e2e` pass (118 tests: 59 specs × desktop/mobile), including axe scans of both search states · `next dev` smoke check pass.
- **PR:** [#54](https://github.com/harryfisher18/mero-moss-commerce/pull/54)
- **Next:** the merchant overview page with recorded, labelled demo metrics.

## 2026-11-08: Issue #51, order review queue and fulfillment preview

- **Previous cycle:** #47 merged as `c4870ca` (PR #50) through auto-merge.
- **Selection:** the only open issue, #49, is blocked on a Shopify store from the owner. An audit of the product requirements found this as the largest unmet item: automation said orders were held for review, but nothing held them.
- **Issue:** [#51](https://github.com/harryfisher18/mero-moss-commerce/issues/51), the review queue and fulfillment preview.
- **Implemented:**
  - `src/domain/commerce/order-review.ts` (pure): review state, the hold rule and the fulfillment preview.
  - Migration 11 adds `order_reviews`, recording who cleared an order and when.
  - `MerchantOrderService` refuses to progress a held order, inside the status transaction. Cancelling stays allowed.
  - A **Needs review** queue on Orders, and Review and Fulfillment preview panels on the order page. The preview shows routing, readiness and a pick list, with no customer name or street, and says nothing is sent.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (32 files, 333 tests) · `npm run build` pass · `npm run test:e2e` pass (110 tests: 55 specs × desktop/mobile) · `next dev` smoke check pass.
- **Remaining from the audit, in `TASKS.md`:** storefront product search, a merchant overview page, and merchant settings with demo reset.
- **PR:** [#52](https://github.com/harryfisher18/mero-moss-commerce/pull/52)
- **Next:** storefront product search.

## 2026-11-08: Issue #47, sample webhook events and deployment notes

- **Previous cycle:** #38 merged as `3169cdc` (PR #48) through auto-merge.
- **Issue:** [#47](https://github.com/harryfisher18/mero-moss-commerce/issues/47), the last deliverable from the product requirements.
- **Added:** synthetic Shopify-style samples in `docs/samples/webhooks/`, labelled as not captured from a real store, with a signing command. `tests/unit/sample-webhooks.test.ts` checks them against signatures produced independently by `openssl`, and checks that `DEPLOYMENT.md` documents every setting in `.env.example`. `DEPLOYMENT.md` covers requirements, run steps, settings, data handling and limits.
- **Verified:** `npm start` served from a new database with `Secure` cookies, and `npm run worker -- --once` ran against it. No deployment was made.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (31 files, 324 tests) · `npm run build` pass · `npm run test:e2e` pass (106 tests).
- **PR:** [#50](https://github.com/harryfisher18/mero-moss-commerce/pull/50)
- **Next:** #49, verifying the Shopify adapter on a real development store. It is blocked until the owner provides one.

## 2026-11-08: Issue #38, admin login keeps the requested page's query (bug, P2)

- **Previous cycle:** #17 merged as `49f752d` (PR #46) through auto-merge.
- **Issue:** [#38](https://github.com/harryfisher18/mero-moss-commerce/issues/38), signing in dropped the query string of the requested admin page.
- **Fix:** Proxy now carries the query through the login redirect. `safeAdminPath` allows a query on console paths and still refuses absolute URLs, protocol-relative paths, backslashes, fragments, whitespace and control characters. A very long destination no longer blocks sign-in: the query is dropped or the default page is used.
- **Changed test:** one existing case expected any query to be refused. That was the behaviour being changed, so it moved out of the refused list, and hostile queries are now tested explicitly.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (30 files, 317 tests) · `npm run build` pass · `npm run test:e2e` pass (106 tests: 53 specs × desktop/mobile).
- **PR:** [#48](https://github.com/harryfisher18/mero-moss-commerce/pull/48)
- **Next:** #47, sample webhook events and deployment notes (P2).

## 2026-11-08: Issue #17, buyer-facing docs

- **Previous cycle:** #16 merged as `b47ada1` (PR #45) through auto-merge.
- **Issue:** [#17](https://github.com/harryfisher18/mero-moss-commerce/issues/17), the buyer-facing documents.
- **Added:** `DEMO_TOUR.md`, `FEATURE_TO_CLIENT_REQUEST.md`, `SERVICE_ADAPTATIONS.md` and `INTEGRATION_STATUS.md`. `TEST_RESULTS.md` gains the latest full run and coverage gaps. `tests/e2e/demo-tour.spec.ts` follows the tour step by step, so it fails if the tour stops being true.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (30 files, 303 tests) · `npm run build` pass · `npm run test:e2e` pass (102 tests: 51 specs × desktop/mobile).
- **PR:** [#46](https://github.com/harryfisher18/mero-moss-commerce/pull/46)
- **Next:** #38, the admin login query string bug (P2). It is the last open issue.

## 2026-11-08: Issue #16, accessibility and performance checks

- **Previous cycle:** #43 merged as `d815e50` (PR #44) through auto-merge.
- **Issue:** [#16](https://github.com/harryfisher18/mero-moss-commerce/issues/16), axe and Lighthouse in CI with recorded results.
- **Implemented:** axe scans of the key storefront and merchant routes on desktop and mobile. `npm run perf` runs Lighthouse three times per page against a production build and records the settings actually applied. A `Lighthouse` CI job publishes results and is not a required check. Results are in `TEST_RESULTS.md`.
- **Found and fixed:** clay colour contrast across the site, grey-on-line badges, the cart link's spoken name, keyboard access to scrollable regions, a 0.18 layout shift on collection pages, a missing favicon, and vague link text. `tests/unit/contrast.test.ts` checks the design tokens directly.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (30 files, 303 tests) · `npm run build` pass · `npm run test:e2e` pass (100 tests: 50 specs × desktop/mobile) · `npm run perf -- --record` pass.
- **Not done:** no manual screen-reader or keyboard audit. Product page SEO is held back by streamed metadata, documented in `TEST_RESULTS.md`.
- **PR:** [#45](https://github.com/harryfisher18/mero-moss-commerce/pull/45)
- **Next:** #17, buyer-facing docs (P1).

## 2026-11-08: Issue #43, concurrent first open of the database (bug, P0)

- **Previous cycle:** #15 merged as `fe2e35c` (PR #42) through auto-merge. Its first CI run on `main` failed with this bug and passed on re-run.
- **Issue:** [#43](https://github.com/harryfisher18/mero-moss-commerce/issues/43), several build workers opening a new database at once could fail the production build.
- **Reproduced first:** a new test starts 8 real processes that open one fresh database together. It failed on the old code with `database is locked`.
- **Fix:** `busy_timeout` is set first, and the switch to WAL has a bounded retry because SQLite can report that conflict without using the busy timeout. `migrate()` re-checks each migration inside the write transaction. `seedDatabase(db, { onlyIfEmpty: true })` checks for existing data while holding the write lock.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (28 files, 282 tests) · concurrency test pass in 15 of 15 runs (360 simultaneous opens) · `npm run build` pass 3 times from a new database · `npm run test:e2e` pass (96 tests).
- **PR:** [#44](https://github.com/harryfisher18/mero-moss-commerce/pull/44)
- **Next:** #16, accessibility and performance checks in CI (P1).

## 2026-11-08: Issue #15, consent-gated lifecycle journey previews

- **Previous cycle:** #14 merged as `105a8be` (PR #41) through auto-merge.
- **Issue:** [#15](https://github.com/harryfisher18/mero-moss-commerce/issues/15), consent-gated lifecycle journey previews.
- **Implemented:**
  - Domain (`src/domain/lifecycle/journeys.ts`, pure): journey definitions, the consent gate (no consent means the message is not rendered), dedupe keys, and message rendering with no discounts or urgency.
  - Migration 10 adds `marketing_consents`, `cart_contacts` (removed with the cart) and `lifecycle_messages` (unique dedupe key; `CHECK (delivery = 'preview_only')`; skipped journeys store no email).
  - `MarketingProvider` with a demo implementation that contacts nobody.
  - `LifecycleService`: post-purchase and welcome run inside `order.created` processing, so a failed attempt rolls them back and a replay adds nothing. The dedupe key is checked before the provider is called. Abandoned carts are found by a repeatable sweep (console button and `npm run worker`).
  - Unticked opt-ins at checkout and on the cart page, and `/admin/lifecycle` with journeys, previews, skip decisions, the consent list and withdrawal.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (27 files, 281 tests) · `npm run build` pass · `npm run test:e2e` pass (96 tests: 48 specs × desktop/mobile) · `npm run worker -- --once` pass · `next dev` smoke check pass (lifecycle 307 to login when signed out).
- **PR:** [#42](https://github.com/harryfisher18/mero-moss-commerce/pull/42)
- **Next:** #16, accessibility and performance checks in CI (P1).

## 2026-11-08: Issue #14, integrations status and the Shopify adapter seam

- **Previous cycle:** #13 merged as `988d840` (PR #40) through auto-merge.
- **Issue:** [#14](https://github.com/harryfisher18/mero-moss-commerce/issues/14), an honest integrations page and a `StorePlatformAdapter` seam.
- **Implemented:**
  - `src/domain/integrations/shopify.ts`: configuration parsing that names problems but never repeats values and only accepts `*.myshopify.com` domains, plus `verifyShopifyWebhook` (base64 HMAC-SHA256 over the raw body with a timing-safe compare).
  - `StorePlatformAdapter`, read-only by design: `DemoStoreAdapter` over the local catalog and `ShopifyStoreAdapter` (Admin GraphQL, cursor pagination, 10 s timeout, zod-validated responses).
  - `PlatformStatus`: configuration alone never reports a working connection; only a successful real check gives `CONNECTED_VERIFIED`.
  - `/admin/integrations`: states for the catalog, Shopify, both Claude features and notifications, whether each setting is set (never its value), and what is not built. There is no Connect button, and Verify renders only with a complete configuration.
- **Not verified:** no Shopify store or credentials exist, so the Shopify adapter is tested against a fake transport only and no webhook endpoint exists yet.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (26 files, 267 tests) · `npm run build` pass · `npm run test:e2e` pass (88 tests: 44 specs × desktop/mobile) · `next dev` smoke check pass (integrations 307 to login when signed out).
- **PR:** [#41](https://github.com/harryfisher18/mero-moss-commerce/pull/41)
- **Next:** #15, consent-gated lifecycle journey previews (P1).

## 2026-11-08: Issue #13, first-party analytics and funnel view

- **Previous cycle:** #10 merged as `49ce755` (PR #39) through auto-merge.
- **Issue:** [#13](https://github.com/harryfisher18/mero-moss-commerce/issues/13), first-party analytics events and a funnel view.
- **Implemented:**
  - Domain (`src/domain/analytics/funnel.ts`, pure): a session counts at a step only if it reached every earlier step in order; conversion and drop-off; the beacon schema; the Global Privacy Control check.
  - Migration 9 adds `analytics_events`: an anonymous session id, event name, product, quantity and value. There is no column for personal data, and no cart or order id.
  - Recording: `add_to_cart` and `purchase` from the Server Actions. `view_item` and `begin_checkout` from `POST /api/analytics`, which requires a same-origin request and checks the real product or cart. Failures never break shopping.
  - The session cookie is set by Proxy before the product page renders, so a quick add-to-cart cannot start a second session. It holds only a random id and lasts until the browser closes.
  - `/admin/analytics` shows the funnel from recorded rows, labelled demo-session data, with its limitations. The storefront footer discloses what is recorded.
- **Bug found and fixed:** the new background writes exposed a race in the E2E helper, whose direct database connection had no busy timeout and could fail with "database is locked". It now waits as the server does.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (24 files, 235 tests) · `npm run build` pass · `npm run test:e2e` pass (84 tests: 42 specs × desktop/mobile) · `next dev` smoke check pass (analytics 307 to login when signed out; the session cookie is set on a product page and not when `Sec-GPC: 1` is sent).
- **PR:** [#40](https://github.com/harryfisher18/mero-moss-commerce/pull/40)
- **Next:** #14, integrations status page and StorePlatformAdapter Shopify seam (P1).

## 2026-11-08: Issue #10, Upgrade Lab (M2)

- **Previous cycle:** #36 merged as `83a1efb` (PR #37) through auto-merge.
- **Issue:** [#10](https://github.com/harryfisher18/mero-moss-commerce/issues/10), illustrative before/after for the product page, discovery and order operations.
- **Implemented:**
  - Domain (`src/domain/upgrade-lab`, pure): the three "before" behaviours (a fixed "From" price with a late, vague sold-out error; whole-phrase title search; an unstructured order note with personal data masked), a sample order for stores with no orders, a manual-triage check, and URL validation with zod.
  - `/admin/upgrade-lab`, with a nav link and three tabs:
    - Mobile product page: the same catalog product in two phone frames, with the "after" using the store's real variant, price and stock rules. Neither side changes a real cart.
    - Product discovery: one question through title search and the deterministic advisor, so no model is called.
    - Order operations: a recent real order as a note with a manual decision, against the real routing, review tags and notification previews, linking to the order's job log.
  - Every comparison is labelled illustrative. "Measure these panels" reads control counts and sizes from the rendered DOM and says so; there are no uplift, conversion or speed figures.
- **Found, not fixed here:** signing in loses the query string of the requested admin page. Filed as #38.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (22 files, 221 tests) · `npm run build` pass · `npm run test:e2e` pass (74 tests: 37 specs × desktop/mobile) · `next dev` smoke check pass with no API key (lab 307 to login when signed out; the storefront does not mention it).
- **PR:** [#39](https://github.com/harryfisher18/mero-moss-commerce/pull/39)
- **Next:** #13, first-party analytics events and funnel view (P1).

## 2026-11-08: Issue #36, bring this log up to date after the history rewrites (docs)

- **Previous change:** #34 merged as `f53d8ad` (PR #35).
- **Change:** commit IDs cited in this log now match the rewritten `main`. References to the removed co-author arrangement are gone, and the #32 and #34 entries describe what actually happened.
- **PR:** [#37](https://github.com/harryfisher18/mero-moss-commerce/pull/37)
- **Checks:** `npm run lint` pass (docs only, no code changes).
- **Next:** #10, Upgrade Lab (P1).

## 2026-11-08: Issue #34, co-author commits with the owner and Claude (chore)

- **Previous change:** #32 merged as `fd8bb5b`.
- **Change:** at the owner's request, every commit and squash merge carries `Co-authored-by` trailers for Harry Fisher and Claude. `CLAUDE.md` and the `/pr-test` workflow are updated.
- **History:** the owner authorized one-off rewrites of `main` that removed earlier co-author trailers and added both trailers to all existing commits. Branch protection was lifted only for those pushes and restored to its previous settings.
- **Checks:** `npm run lint` pass (docs only, no code changes).
- **PR:** [#35](https://github.com/harryfisher18/mero-moss-commerce/pull/35)
- **Next:** #10, Upgrade Lab (P1).

## 2026-11-08: Issue #32, stop requiring the previous co-author trailer (chore)

- **Previous cycle:** #23 merged as `c132d11` (PR #31) through auto-merge.
- **Change:** at the owner's request, `CLAUDE.md` and the `/pr-test` workflow stopped requiring the previous co-author trailer. #34 replaced this rule.
- **Checks:** `npm run lint` pass (docs only, no code changes).
- **Next:** #10, Upgrade Lab (P1).

## 2026-11-08: Issue #23, collection shell survives path revalidation (bug, P1)

- **Previous cycle:** #12 merged as `1b689ac` (PR #30) through auto-merge. All four mandatory journeys are done.
- **Issue:** [#23](https://github.com/harryfisher18/mero-moss-commerce/issues/23), the collection page shell fails to re-prerender when paths are revalidated.
- **Reproduced first:** a production build with a temporary `revalidatePath("/", "layout")` in `addToCart` (never committed). After one add-to-cart, `/collections/workspace` and `/collections/all` returned **HTTP 500** with "Route \"/collections/[handle]\": Next.js encountered uncached or runtime data during prerendering". That is worse than the logged error the issue describes.
- **Fix:**
  - `CollectionPage` is no longer async. It passes the `params` promise to `CollectionContent` inside `<Suspense>`, with a skeleton fallback, following the Next 16 caching guide.
  - Known handles are still fully prerendered via `generateStaticParams`: the built `workspace.html` and `all.html` shells contain the real `<h1>`.
  - `/products/[handle]` already read params inside Suspense and needed no change.
- **Verified with the same reproduction after the fix:** 200 with the correct `<h1>` for both collections, 404 for an unknown handle, 200 for product pages, and no errors in the server log. The temporary code was then reverted.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (21 files, 211 tests) · `npm run build` pass (collection routes still Partial Prerender) · `npm run test:e2e` pass (66 tests).
- **Regression coverage:** no product code calls `revalidatePath` (all catalog reads are request-time), so a permanent automated test would need speculative revalidation. The manual reproduction above is documented in the PR instead.
- **PR:** [#31](https://github.com/harryfisher18/mero-moss-commerce/pull/31)
- **Next:** #10, Upgrade Lab (P1).

## 2026-11-08: Issue #12, AI Content Studio (M3, Journey 4b)

- **Previous cycle:** #11 merged as `8911aef` (PR #29) through auto-merge, after CI caught a mobile nav overflow that was fixed in the same PR.
- **Issue:** [#12](https://github.com/harryfisher18/mero-moss-commerce/issues/12), product content drafts with a diff, approval and an audited demo publish.
- **Implemented:**
  - Domain (`src/domain/content`, pure):
    - Product facts sheet.
    - Deterministic rules draft: keeps the title and summary, and builds an SEO description of at most 160 characters from the summary, materials, real option values and category.
    - Word-level diff.
    - `checkContent`: length limits; no prices; no numbers, percentages or materials outside the facts; no promotional or unverifiable claims unless the facts state them (for example "FSC-certified").
  - Migration 8 adds `products.seo_description` and versioned `content_drafts` (pending, approved, rejected, superseded).
  - `ContentDraftProvider`:
    - Rules provider, always available and labelled.
    - Optional `AnthropicContentDraftProvider` (official SDK, structured JSON output, `claude-opus-5-5`, low effort, server-side refusal fallback, 30 s timeout, 10 calls per minute).
    - `FallbackContentDraftProvider` falls back to rules with a note and records the integration state.
  - `ContentStudioService`:
    - generate, reject;
    - edit, which saves a new version and supersedes the earlier one;
    - approve, in one transaction: refuses stale drafts and failing checks, updates the catalog and writes one `catalog_audit_events` row per changed field, attributed to the merchant and draft version.
  - `/admin/products/[id]/content`:
    - drafting mode and status, the facts panel and generate;
    - for the latest draft: source label, checks, diff, edit form, and approve (shown only when the checks pass and the draft is current) or reject;
    - version history.
  - The product editor links to the studio and labels SEO changes in its history. The storefront product meta description uses the SEO description, falling back to the summary.
- **Bug found and fixed:** the rules draft lowercased the first letter of the materials, which would have produced "fSC-certified". Acronyms now keep their case, with a unit test.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (21 files, 211 tests, including "rules drafts pass every check for all 28 seeded products") · `npm run build` pass · `npm run test:e2e` pass (66 tests: 33 specs × desktop/mobile) · `next dev` smoke check with no API key (studio 307 to login; product meta falls back to the summary). No paid API calls were made.
- **Journey status:** Journey 4 is complete (advisor #11 and Content Studio #12). All four mandatory journeys are now ticked.
- **PR:** [#30](https://github.com/harryfisher18/mero-moss-commerce/pull/30)
- **Next:** the P1 backlog. #23 is the open bug (collection shell and revalidation), then #10 (Upgrade Lab) and #13–#17.

## 2026-11-08: Issue #11, AI Shopping Advisor (M3, Journey 4a)

- **Previous cycle:** #9 merged as `cbedc54` (PR #28) through auto-merge.
- **Issue:** [#11](https://github.com/harryfisher18/mero-moss-commerce/issues/11), the AI Shopping Advisor grounded in catalog data, with a no-key fallback and escalation.
- **Implemented:**
  - Domain (`src/domain/advisor`, pure):
    - Query parsing: budgets in minor units (ranges, ceilings, floors, "around"; units like "30 days" or "750 ml" are not prices), categories, catalog option values, keywords, policy topics, sale, compare and escalation intents.
    - Deterministic retrieval over active, in-stock variants. Sold-out requests are reported, weak partial matches are pruned, and unmatched keywords are relaxed only when other constraints exist.
    - Answer composition from catalog rows and stored policy text only.
    - A wording validator that rejects new prices, percentages, codes, links, contact details and unsupported "free" claims.
  - Migration 7 adds `support_requests`.
  - `RecommendationProvider`: `CatalogRecommendationProvider` is the no-key baseline. Optional `AnthropicWordingProvider` (official SDK, `claude-opus-5-5`, low effort, server-side refusal fallback, 15 s timeout, 20 calls per minute) only rewords validated facts. The integration state is tracked from real calls (DEMO, CONFIGURED, CONNECTED_VERIFIED, ERROR).
  - Storefront `/advisor` with a GET form (works without JavaScript), variant cards at current price and stock, verbatim policy quotes, honest notes and a "Talk to a person" form. It is linked from the header, product pages and the cart.
  - Merchant `/admin/support` lists requests and shows the advisor integration state.
- **Bug found by E2E and fixed:** the ask form was a Suspense fallback that the streamed content replaced, so text typed before streaming finished was lost and an empty question was submitted. The form now renders once outside Suspense, and the answer shows "You asked: …".
- **Bug found by CI and fixed:** adding Requests to the merchant nav made the non-wrapping console header wider than a phone screen, putting Sign out off-screen on mobile. The nav now wraps, and the admin E2E asserts there is no horizontal page overflow and that Sign out is in the viewport.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (19 files, 192 tests) · `npm run build` pass · `npm run test:e2e` pass (62 tests: 31 specs × desktop/mobile) · `next dev` smoke check pass with `ANTHROPIC_API_KEY` forced empty (advisor 200 with grounded prices, `/admin/support` 307 to login). No paid API calls were made.
- **Journey status:** Journey 2 is now complete (the advisor shows the merchant's new price and hides the sold-out variant, E2E). Journey 4 steps 1 and 4 are done; steps 2 and 3 (content drafts and approval) follow with #12.
- **PR:** [#29](https://github.com/harryfisher18/mero-moss-commerce/pull/29)
- **Next:** #12, the AI Content Studio (Journey 4b).

## 2026-11-08: Issue #9, durable order automation (M2, Journey 3)

- **Previous cycle:** #8 merged as `40c3cb4` (PR #27) through auto-merge.
- **Issue:** [#9](https://github.com/harryfisher18/mero-moss-commerce/issues/9), the durable order event outbox and worker with retries, idempotency and a job inspector.
- **Implemented:**
  - Domain (`src/domain/events`, pure):
    - `retry-policy`: 5 attempts with bounded exponential backoff (10 s, 20 s, 40 s, 1 min 20 s, capped at 10 min), no jitter so it is testable. Permanent failures dead-letter immediately.
    - `order-created`: the event payload (no street address), ship-zone routing for every region, review rules (total of $500 or more, 5 or more units in one line), notification previews, and PII redaction for the inspector.
    - `outbox`: event types, statuses and two labelled failure drills.
  - Migration 6 adds `outbox_events`, `job_attempts`, `order_tags` and `notification_previews`. Effects have unique keys per event, and previews are constrained to `preview_only` delivery.
  - `OrderService.placeOrder` writes the `order.created` event inside the order transaction (transactional outbox).
  - `AutomationService` makes each attempt in one `BEGIN IMMEDIATE` transaction: it re-checks eligibility, runs the handler in a savepoint, then records success, the next retry or the dead letter. A failed attempt leaves no partial effects. Replays and second workers create no duplicate effects.
  - The worker runs in three places: `after()` once the checkout response is sent, "Run due jobs" in the console, and `npm run worker` for scheduled retries.
  - `/admin/automations` shows the job log with status filters and counts, the retry policy, "Run due jobs" and the failure drills. `/admin/automations/[id]` shows tags, notification previews marked "Preview only · not sent", the redacted payload, details, the attempt log, Replay and Retry now. Order detail gains an Automation panel, and the console nav gains Automations.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (17 files, 159 tests) · `npm run build` pass · `npm run test:e2e` pass (54 tests: 27 specs × desktop/mobile) · `npm run worker -- --once` processed a due drill and scheduled its retry · `next dev` smoke check pass (automation routes 307 to login when signed out).
- **Journey 3 status:** done for the demo store, and E2E-proven: event → worker → tags and previews, idempotent replay, retries, and the dead letter with operator action. Verified Shopify webhook delivery (step 1, "if configured") belongs to #14. No live side effects exist to authorize.
- **PR:** [#28](https://github.com/harryfisher18/mero-moss-commerce/pull/28)
- **Next:** #11, the AI Shopping Advisor grounded in catalog data (Journey 4; it also completes the AI part of Journey 2).

## 2026-11-07: Issue #8, merchant product editor (M2, Journey 2)

- **Previous cycle:** #6 and #7 merged as `a9c3df9` (PR #26) through auto-merge. M1 is complete.
- **Issue:** [#8](https://github.com/harryfisher18/mero-moss-commerce/issues/8), the merchant product editor that propagates to the storefront with an audit log.
- **Implemented:**
  - Domain:
    - `parseMoneyInput` reads merchant input like "48", "48.5" or "$1,048.50" exactly into minor units with no floats, capped at $99,999.99. `toDecimalString` goes the other way.
    - `parseProductEdit` validates text fields, status and every variant's price, compare-at (must be above the price) and stock (0–100,000), and requires exactly the product's variants. Errors are reported per field.
    - `diffProductEdit` produces one audit change per modified field.
  - Migration 5 adds `catalog_audit_events`.
  - `ProductEditService.save` runs in one transaction with optimistic concurrency on `updated_at`, so stale forms are rejected rather than overwriting newer edits. It writes the product and variants and records an audit row per changed field. Unchanged forms are a no-op.
  - `/admin/products` lists every product with status, category, variants, stock and price range. `/admin/products/[id]` is the editor: per-field errors with `aria-invalid` and `aria-describedby`, submitted values echoed back on error, remount after save, and a change history showing before → after, actor and time. A "View in store" link shows for active products. The console nav gains a Products link.
  - The `saveProduct` Server Action re-verifies the session, validates shape and bounds, and records the merchant's email as the actor.
- **Propagation:** storefront, cart and checkout read the catalog at request time, so edits appear on the next request with no cache invalidation. That also means #23 is not triggered.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (14 files, 128 tests) · `npm run build` pass · `npm run test:e2e` pass (48 tests: 24 specs × desktop/mobile, 0 server errors) · `next dev` smoke check pass (editor routes 307 to login when signed out).
- **Journey 2 status:** the storefront and cart parts are done and E2E-proven. The "AI assistant reflects new values" part depends on the advisor (#11), which will read the same request-time catalog.
- **PR:** https://github.com/harryfisher18/mero-moss-commerce/pull/27
- **Next:** #9, the durable order event outbox and worker (Journey 3).

## 2026-11-07: Issues #6 + #7, merchant console and Journey 1 E2E (M1)

- **Previous cycle:** #5 merged as `6409ec8` (PR #25) through auto-merge. Both checks were green on main.
- **Issues:** [#6](https://github.com/harryfisher18/mero-moss-commerce/issues/6), merchant authentication and orders console. [#7](https://github.com/harryfisher18/mero-moss-commerce/issues/7), the Journey 1 E2E in CI. I did them together because #7's last step needs #6.
- **Implemented:**
  - Domain:
    - Order status lifecycle (placed → processing → fulfilled; placed/processing → cancelled; terminal states; cancellation restocks).
    - scrypt password hashing with bounded parameters and timing-safe compare, constant-time email match, and a login rate-limit rule (5 failures per 15 minutes).
    - `safeAdminPath` open-redirect guard.
  - Migration 4 adds `merchant_sessions` (SHA-256 of the token only, expiry), `login_attempts` and `order_status_events` (audit of from, to, actor and time). Order placement records the first "placed" event.
  - `MerchantAuthService`: login with rate limiting, always running the hash check; random 256-bit tokens; 8 h sessions; verify and logout. `MerchantOrderService` lists and reads orders and applies transitions in a transaction, with audit and restock.
  - Demo credentials come from env, with a documented public default shown on the login page only while active. `npm run merchant:hash` generates a hash.
  - Cookie `mm_admin`: httpOnly, SameSite=Strict, Secure in production.
  - Proxy redirects signed-out `/admin/*` requests (307 with `next`) before rendering. Every page and Server Action re-verifies with `requireMerchant()`.
  - `/admin/orders` has status filters and a table of number, date, customer, items, total and status. `/admin/orders/[id]` shows lines, totals, customer, validated status actions and history. The console layout has a "Demo data" badge and sign out.
  - E2E: a full Journey 1 spec (home → collection → filter → product → variant → cart → quantity → checkout → merchant sees the order with a matching total) and an admin spec (307 redirect, wrong password, sign in and out, lifecycle with history, cancel restocks, status filter).
- **Findings fixed during testing:**
  - The session check read the clock during prerendering, which errored on `/admin/orders`. Fixed with `await connection()` before the session read.
  - An E2E helper race: login didn't wait for the redirect.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (12 files, 114 tests) · `npm run build` pass · `npm run test:e2e` pass (44 tests: 22 specs × desktop/mobile, 0 server errors) · `next dev` smoke check pass (`/admin/orders` 307 to login, login 200).
- **Milestone:** M1, the complete commerce loop, is done. Journey 1 passes end to end in CI.
- **PR:** https://github.com/harryfisher18/mero-moss-commerce/pull/26
- **Next:** #8, the merchant product editor that propagates to the storefront with an audit log (Journey 2).

## 2026-11-07: Issue #5, demo checkout (M1)

- **Previous cycle:** #4 merged as `18d0ff1` (PR #24) through auto-merge. Both checks were green on main.
- **Issue:** [#5](https://github.com/harryfisher18/mero-moss-commerce/issues/5), the demo checkout that creates simulated orders and decrements inventory atomically.
- **Implemented:**
  - Pure `order` domain:
    - zod checkout details: email, name, contiguous-US address (48 states plus DC, matching the shipping policy), and ZIP or ZIP+4.
    - A required simulated-order acknowledgement.
    - `buildOrderDraft` **rejects** (never caps) unavailable, sold-out or over-stock lines.
    - Sequential `MM-1xxxxx` order numbers.
  - Migration 3 adds `orders` and `order_lines`, with price and title snapshots, `CHECK (is_simulated = 1)`, status values and a unique random confirmation token.
  - `OrderService.placeOrder` runs one `BEGIN IMMEDIATE` transaction: re-read cart and live stock, validate, insert order and lines, decrement inventory with a guarded `UPDATE ... WHERE inventory_quantity >= ?`, delete the cart. Any failure rolls back.
  - `/checkout` has a prominent "Simulated order · No payment" disclosure and **no payment fields**. Server-validated field errors use `aria-invalid` and `aria-describedby`, typed values are kept, and checkout is blocked while the cart has issues.
  - `/checkout/confirmation` resolves from an httpOnly, `path=/checkout` cookie token (24 h), so there are no enumerable order URLs and no PII in URLs. The cart cookie is cleared on success.
  - The cart page offers "Continue to checkout" only when every line can be fulfilled.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (10 files, 98 tests, incl. two-shopper oversell, partial-stock rollback, guarded decrement, schema-level simulated-only) · `npm run build` pass · `npm run test:e2e` pass (36 tests: 18 specs × desktop/mobile, 0 server errors) · `next dev` smoke check pass.
- **Journey 1 status:** browse → filter → product → variant → cart → quantity → simulated checkout → confirmation works end to end. The remaining step, "order visible in the merchant console", is #6.
- **PR:** https://github.com/harryfisher18/mero-moss-commerce/pull/25
- **Next:** #6, merchant authentication and orders console.

## 2026-11-07: Issue #4, cart (M1)

- **Previous cycles:** #3 merged as `59b62f3` (PR #20). PR #22 (`5ea05e0`) was the first auto-merge through the protected `main`.
- **Issue:** [#4](https://github.com/harryfisher18/mero-moss-commerce/issues/4), the cart with persisted state, quantity edits, stock validation and totals.
- **Implemented:**
  - Pure `cart` domain:
    - Add, set and remove built on `validatePurchase`. The combined quantity per variant is bounded by stock and the per-line cap.
    - Up to 20 distinct lines per cart.
    - Pricing in minor units, with per-line issues (unavailable, sold out, quantity reduced) that are excluded from or capped in totals.
    - Shipping estimate (`SHIPPING_RULE`) checked against the stored shipping policy text. Tax is shown explicitly as not charged.
  - Migration 2 adds `carts` and `cart_lines`, behind `SqliteCartRepository`.
  - `CartService` re-reads variants, status and stock and validates inside one `BEGIN IMMEDIATE` transaction. Malformed or unknown cart ids start a new cart, and rejected first adds never create one.
  - Cart identity is an opaque random UUID in an httpOnly, SameSite=Lax cookie (Secure in production) that lasts 30 days. The client never sends prices.
  - zod-validated Server Actions for add, update and remove. The client forms use `useActionState` with polite live-region status messages and call `router.refresh()` on success.
  - Product page: quantity input bounded by stock plus Add to cart. Sold-out options show guidance instead of a dead button.
  - `/cart` with line edits, issue notes, order summary, estimate caveats, a free-shipping progress note and an empty state. The header shows the cart count, streamed at request time.
- **Findings:**
  - `refresh()` from `next/cache` did not re-render the page after a DB-only mutation, so I switched to the documented client `router.refresh()`.
  - `revalidatePath("/", "layout")` exposed a latent prerender error in the `/collections/[handle]` shell. Filed as #23 (P1), and no current code path triggers it.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (8 files, 82 tests) · `npm run build` pass · `npm run test:e2e` pass (28 tests: 14 specs × desktop/mobile, 0 server errors) · `next dev` smoke check pass.
- **PR:** https://github.com/harryfisher18/mero-moss-commerce/pull/24
- **Next:** #5, demo checkout creating simulated orders with atomic inventory decrement.

## 2026-11-07: Repository settings (M0)

- **Visibility:** the owner made the repository **public**. Before relying on that, I scanned all git history for tokens, private keys, `.env` and database files and found none.
- **Protection applied:** `main` requires a PR and both CI checks (strict, up to date), with linear history, conversation resolution, no force pushes or deletions, enforced for admins, and 0 required approvals. Auto-merge, secret scanning and push protection are enabled.
- **Next:** #4, the cart.

## 2026-11-06: Issue #3, product detail page (M1)

- **Previous cycle:** issue #2 merged as `2d17962` (PR #19). Both CI jobs were green on main.
- **Issue:** [#3](https://github.com/harryfisher18/mero-moss-commerce/issues/3), the product detail page with variant selection, availability and stored policies.
- **Implemented:**
  - Pure `variant-selection` domain module:
    - Default variant is the first in-stock one, and `?variant=` resolution falls back safely.
    - Per-option value states keep the other selections when that combination exists; otherwise they move to the best variant.
    - Compare-at prices display only when genuinely higher.
    - Availability messages come from real stock.
    - `validatePurchase` is the server-side guard: active product, in-stock variant, integer quantity from 1 to min(stock, 10).
    - Related products rank same category first, then in stock.
  - `/products/[handle]` (Partial Prerender, streamed product view). Accessible option links that work without JS and keep URLs stable; price, compare-at and availability per variant; SKU, materials and care; shipping, returns and warranty from stored policies; related products; breadcrumbs.
  - Unknown or draft products get a real HTTP 404: Proxy runs one indexed `isActiveProductHandle` lookup before rendering, with `notFound()` as a render-time fallback.
  - Product cards link to product pages (stretched link). Filtered collection cards deep-link to the first matching in-stock variant.
- **Scope decision:** the quantity input and Add to cart button move to #4, which wires them to `validatePurchase`. Shipping them now would mean a dead control. Recorded on #3 and #4.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (6 files, 62 tests) · `npm run build` pass · `npm run test:e2e` pass (20 tests: 10 specs × desktop/mobile) · `next dev` smoke check: product 200, unknown product 404.
- **PR:** https://github.com/harryfisher18/mero-moss-commerce/pull/20
- **Next:** #4, the cart with persisted state, Add to cart on the product page, quantity edits and stock validation.

## 2026-11-05: Issue #2, collection pages (M1)

- **Previous cycle:** issue #1 merged as `c5892f8` (PR #18). CI was green on main.
- **Issue:** [#2](https://github.com/harryfisher18/mero-moss-commerce/issues/2), collection pages with filters, sorting, pagination and stable URL params.
- **Implemented:**
  - Pure `collection-query` domain module. It parses URL params with zod and falls back safely on invalid values. It serializes URLs in a stable, minimal form and handles filtering, sorting, pagination and facets. A product matches only when a single variant satisfies every active filter.
  - `/collections/all` and `/collections/[category]` (Partial Prerender, static params). Filters cover availability, price band and option facets; sorting offers featured, price ascending/descending and newest. Pages also have active-filter chips, Clear all, accessible pagination and an empty state.
  - Filters use a GET form that works without JavaScript. With JavaScript it auto-applies, resets the page, drops empty params and resyncs inputs when the URL changes.
  - Card prices reflect the variants that match the active filters.
  - Header nav, the home CTA and home category sections now link to collections. Category definitions are canonical in the domain, and the seed reuses them.
  - Unknown collection handles get a real HTTP 404 via `src/proxy.ts` (streamed pages would otherwise send 200), plus a branded not-found page.
  - Playwright set up with an isolated E2E DB on a production build, desktop and mobile Chromium projects, and a new CI `e2e` job.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (5 files, 46 tests) · `npm run build` pass · `npm run test:e2e` pass (10 tests: 5 specs × desktop/mobile).
- **Findings fixed during testing:** notFound() in a streamed page returned 200, now fixed with Proxy. Chip removal left checkboxes checked, now fixed by resetting the form on URL change.
- **Not yet:** product cards link to product pages in #3.
- **PR:** https://github.com/harryfisher18/mero-moss-commerce/pull/19
- **Next:** #3, the product detail page with variant selection.

## 2026-11-05 — Issue #1: Catalog foundation (M1)

- **Issue:** [#1](https://github.com/harryfisher18/mero-moss-commerce/issues/1), the catalog domain model, SQLite persistence, seeded catalog and storefront home.
- **Setup completed this cycle:** `gh` is authenticated as harryfisher18 (ADMIN). The repo is private. Merge settings are now squash-only with delete-branch-on-merge. Created 16 labels and roadmap issues #1–#17.
- **Blocked:** branch protection, rulesets and auto-merge return HTTP 403 for private repos on GitHub Free. `/pr-test` merges only after verifying CI green itself.
- **Implemented:**
  - Pure catalog domain (`src/domain/commerce/catalog.ts`, `policies.ts`): availability, price range, option matrix, purchasability.
  - SQLite through `node:sqlite` with versioned migrations and schema-level CHECKs for non-negative price and stock.
  - `CatalogRepository` interface and `SqliteCatalogRepository`, with zod-validated rows.
  - 28 synthetic products / 61 variants across 4 categories, plus 4 stored policies. `npm run db:reset` rebuilds the demo DB.
  - Storefront route group with demo notice, header, footer and skip link. The home page (Partial Prerender) streams featured products, category sections and policies from the DB at request time.
- **Checks:** `npm run lint` pass · `npm run typecheck` pass · `npm test` pass (4 files, 29 tests) · `npm run build` pass (no warnings).
- **Manual verification:** ran `next start`. `/` returns 200 with 34 product cards and 4 categories. Setting a variant's stock to 0 in the DB showed "Sold out" on the next request, which confirms request-time reads. The DB was reset afterwards.
- **Not yet:** product cards are not links until the product page (#3) exists. Collection pages are #2. No E2E yet (#7).
- **PR:** https://github.com/harryfisher18/mero-moss-commerce/pull/18
- **Next:** #2, collection pages with filters, sorting and pagination (or #3 product detail; both depend only on #1).

## 2026-11-05 — Bootstrap (M0)

- **Work:** Initial repository setup. The original product skill moved to `.claude/skills/mero-moss-commerce/` unchanged. Added `CLAUDE.md`, the `/pr-test` skill, a Next.js 16 + strict TypeScript scaffold, ESLint, Vitest, a GitHub Actions CI workflow, issue/PR templates, `TASKS.md` roadmap, `PROJECT_BRIEF.md`, and a typed money module with unit tests.
- **Checks:** `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` were run locally before the bootstrap commit. Results are recorded in the bootstrap report.
- **GitHub:** The existing repo `harryfisher18/mero-moss-commerce` was reused, so no duplicate was created. The bootstrap commit was pushed directly to the empty `main` because no PR is possible against an empty repository. All later work goes through PRs.
- **Next:** Issue #1, the catalog domain model, persistence, and seeded catalog.
