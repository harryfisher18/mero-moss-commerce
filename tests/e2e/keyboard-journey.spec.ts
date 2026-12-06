import { type Locator, type Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { stockOf } from "./helpers";

const MASK = "var_mm-tr-ssm-chr"; // Silk Sleep Mask, Charcoal

interface FocusStop {
  readonly name: string;
  readonly visible: boolean;
}

/** The focused element's short description, and whether its focus can be seen. */
async function focusStop(page: Page): Promise<FocusStop> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return { name: "(body)", visible: true };
    const style = getComputedStyle(el);
    const outline = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
    const ring = style.boxShadow !== "none" && style.boxShadow !== "";
    const label =
      el.getAttribute("aria-label") ||
      el.textContent?.trim().slice(0, 40) ||
      el.getAttribute("name") ||
      el.tagName;
    return {
      name: `${el.tagName.toLowerCase()} "${label}"`,
      visible: el.matches(":focus-visible") && (outline || ring),
    };
  });
}

/**
 * Presses Tab until `target` has focus, as a keyboard user would. Every element focused on
 * the way must show visible focus. Fails if the target cannot be reached within `max` presses.
 */
async function tabTo(page: Page, target: Locator, max = 80): Promise<void> {
  // A keyboard user tabs to what they can see. Streamed content must have arrived first:
  // Firefox does not wrap Tab back to the top, so tabbing past content still loading strands
  // focus at the end of the page.
  await expect(target).toBeVisible();
  const invisible: string[] = [];
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const stop = await focusStop(page);
    if (!stop.visible) invisible.push(stop.name);
    if (await target.evaluate((el) => el === document.activeElement)) {
      expect(invisible, "focus stops without a visible focus indicator").toEqual([]);
      return;
    }
  }
  throw new Error(`Could not reach ${String(target)} with ${String(max)} Tab presses`);
}

/** Tabs to a text field and types into it, replacing anything already there. */
async function typeInto(page: Page, field: Locator, text: string): Promise<void> {
  await tabTo(page, field);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(text);
}

/**
 * Journey 1 with the keyboard only: no clicks anywhere. It covers reaching each control,
 * operating it, and seeing where focus is. It does not replace a manual screen-reader audit.
 */
test("a shopper can place an order with only the keyboard, seeing focus at every step", async ({
  page,
}) => {
  const stockBefore = stockOf(MASK);

  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Primary" });
  await tabTo(page, nav.getByRole("link", { name: "Travel" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/collections\/travel-essentials$/);
  // A page change puts focus at the start of the main content, as a full page load would.
  await expect(page.locator("main")).toBeFocused();

  await tabTo(page, page.getByRole("link", { name: "Silk Sleep Mask" }).first());
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/products\/silk-sleep-mask/);
  await expect(page.locator("main")).toBeFocused();

  const detail = page.locator("[data-testid=product-detail]:visible");
  await tabTo(page, detail.getByRole("link", { name: /^Charcoal/ }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`variant=${MASK}`));

  const addForm = page.locator("[data-testid=add-to-cart]:visible");
  await typeInto(page, addForm.getByLabel("Quantity"), "2");
  await tabTo(page, addForm.getByRole("button", { name: "Add to cart" }));
  await page.keyboard.press("Enter");
  await expect(addForm.getByRole("status")).toContainText("You now have 2 items.");

  await tabTo(page, addForm.getByRole("link", { name: "View cart" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/cart$/);

  await tabTo(page, page.getByRole("link", { name: "Continue to checkout" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/checkout$/);

  const form = page.locator("form:visible", { has: page.getByLabel("Email", { exact: true }) });
  await typeInto(page, form.getByLabel("Email", { exact: true }), "keys@example.com");
  await typeInto(page, form.getByLabel("Full name"), "Kim Keys");
  await typeInto(page, form.getByLabel("Address", { exact: true }), "1 Main St");
  await typeInto(page, form.getByLabel("City"), "Portland");
  // A native select picks the matching option as you type its name.
  await tabTo(page, form.getByLabel("State"));
  await page.keyboard.type("Oregon");
  await expect(form.getByLabel("State")).toHaveValue("OR");
  await typeInto(page, form.getByLabel(/ZIP/), "97205");
  await tabTo(page, form.getByRole("checkbox", { name: /simulated order/ }));
  await page.keyboard.press("Space");
  await expect(form.getByRole("checkbox", { name: /simulated order/ })).toBeChecked();
  await tabTo(page, form.getByRole("button", { name: "Place simulated order" }));
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/checkout\/confirmation/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/order/i);
  expect(stockOf(MASK)).toBe(stockBefore - 2);
});

test("the focus check catches a control whose focus cannot be seen", async ({ page }) => {
  // Control for the journey above: a control with its outline removed must be reported.
  await page.goto("/help");
  await page.evaluate(() => {
    const button = document.createElement("button");
    button.textContent = "Invisible focus";
    button.style.outline = "none";
    button.style.boxShadow = "none";
    document.body.prepend(button);
  });
  await page.keyboard.press("Tab");
  expect(await focusStop(page)).toEqual({ name: 'button "Invisible focus"', visible: false });
});
