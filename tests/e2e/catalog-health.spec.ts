import { type Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { query, signInAsMerchant, visible } from "./helpers";

const TOTE = "prod_canvas-laundry-tote";

const toteStock = () =>
  query((db) =>
    Number(
      db.prepare("SELECT SUM(inventory_quantity) AS n FROM variants WHERE product_id = ?").get(TOTE)
        ?.n,
    ),
  );

const listedWithoutSeo = () =>
  query((db) =>
    Number(
      db
        .prepare(
          "SELECT COUNT(*) AS n FROM products WHERE status = 'active' AND trim(seo_description) = ''",
        )
        .get()?.n,
    ),
  );

/** Changes the tote's status through the real editor: preview, then publish. */
async function setToteStatus(page: Page, status: "draft" | "active") {
  const editor = visible(page, "product-editor");
  await editor.getByLabel("Status").selectOption(status);
  await editor.getByRole("button", { name: "Preview changes" }).click();
  await editor
    .getByTestId("edit-preview")
    .getByRole("button", { name: "Publish 1 change" })
    .click();
  await expect(visible(page, "editor-status")).toHaveText(
    "Published 1 change. The storefront now shows the update.",
  );
}

const finding = (page: Page) =>
  page.locator(
    `[data-testid=health-rule][data-kind=hidden_with_stock]:visible [data-product-id=${TOTE}]`,
  );

test.describe("catalog health", () => {
  test("is merchant-only", async ({ page }) => {
    const response = await page.request.get("/admin/catalog-health", { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers().location).toContain("/admin/login?next=");
  });

  test("counts real findings, and a fix in the editor clears them", async ({ page }) => {
    try {
      await signInAsMerchant(page, "/admin/catalog-health");
      const suggestions = page.locator(
        "[data-testid=health-rule][data-kind=no_seo_description]:visible",
      );
      await expect(suggestions.getByTestId("health-count")).toHaveText(
        `(${String(listedWithoutSeo())})`,
      );
      await expect(finding(page)).toHaveCount(0);

      // Hide the tote while it still has stock: the health check reports it.
      await page.goto(`/admin/products/${TOTE}`);
      await setToteStatus(page, "draft");
      await page.goto("/admin/catalog-health");
      await expect(finding(page)).toContainText(
        `Draft, with ${String(toteStock())} units in stock.`,
      );

      // The finding links to the fix. Listing the product again clears it.
      await finding(page)
        .getByRole("link", { name: /Open in the product editor/ })
        .click();
      await expect(page).toHaveURL(new RegExp(`/admin/products/${TOTE}$`));
      await setToteStatus(page, "active");
      await page.goto("/admin/catalog-health");
      await expect(finding(page)).toHaveCount(0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    } finally {
      query((db) => {
        db.prepare("UPDATE products SET status = 'active' WHERE id = ?").run(TOTE);
      });
    }
  });
});
