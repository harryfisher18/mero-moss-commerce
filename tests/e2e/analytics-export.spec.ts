import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { query, signInAsMerchant, visible } from "./helpers";

const parse = (csv: string) =>
  csv
    .trimEnd()
    .split("\r\n")
    .map((line) => line.split(","));

test.describe("analytics CSV export", () => {
  test("is merchant-only", async ({ page }) => {
    for (const file of ["funnel", "events"]) {
      const response = await page.request.get(`/admin/analytics/${file}.csv`, {
        maxRedirects: 0,
      });
      expect(response.status()).toBe(307);
      expect(response.headers().location).toContain("/admin/login?next=");
    }
  });

  test("the funnel file matches the page, and the events file matches what was recorded", async ({
    page,
  }) => {
    // A shopper visit, so there is at least one recorded event to export.
    // The view is reported by a beacon after hydration, so wait for the server to accept it.
    const beacon = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/analytics") && response.request().method() === "POST",
    );
    await page.goto("/products/felt-desk-mat");
    expect((await beacon).ok()).toBe(true);

    await signInAsMerchant(page, "/admin/analytics");
    // The report streams in after the page shell; evaluateAll does not wait, so wait for
    // all four funnel steps before reading them.
    const funnelRows = page.locator("[data-testid=funnel-row]:visible");
    await expect(funnelRows).toHaveCount(4);
    const pageSessions = await funnelRows.evaluateAll((rows) =>
      rows.map((row) => [
        row.getAttribute("data-step"),
        row.querySelector("[data-testid=funnel-sessions]")?.textContent?.trim(),
      ]),
    );

    // The link on the page really downloads the file.
    const downloads = visible(page, "analytics-downloads");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      downloads.getByRole("link", { name: "Funnel" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("mero-moss-demo-funnel.csv");
    const funnel = parse(readFileSync(await download.path(), "utf8"));
    expect(funnel[0]).toEqual([
      "step",
      "label",
      "sessions",
      "percent_of_previous",
      "percent_of_first",
      "drop_off",
    ]);
    expect(funnel.slice(1).map((row) => [row[0], row[2]])).toEqual(pageSessions);

    const response = await page.request.get("/admin/analytics/events.csv");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/csv");
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(response.headers()["content-disposition"]).toContain("mero-moss-demo-events.csv");
    const events = parse(await response.text());
    expect(events[0]).toEqual([
      "recorded_at_utc",
      "session_id",
      "event",
      "product_id",
      "quantity",
      "value",
      "currency",
    ]);
    const recorded = query((db) =>
      Number(db.prepare("SELECT COUNT(*) AS n FROM analytics_events").get()?.n),
    );
    expect(events.length - 1).toBe(recorded);
    expect(events.length - 1).toBeGreaterThan(0);
    // No personal data: the only identifier is the anonymous session id.
    for (const row of events.slice(1)) expect(row).toHaveLength(7);
  });
});
