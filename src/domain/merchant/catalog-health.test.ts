import { describe, expect, it } from "vitest";
import type { Product } from "@/domain/commerce/catalog";
import { money } from "@/domain/commerce/money";
import { catalogHealth, HEALTH_RULES } from "./catalog-health";

function product(
  title: string,
  stock: number[],
  options: { status?: Product["status"]; seo?: string } = {},
): Product {
  const handle = title.toLowerCase().replaceAll(" ", "-");
  return {
    id: `prod_${handle}`,
    handle,
    title,
    categoryHandle: "workspace",
    summary: "A summary.",
    description: "",
    materials: "Oak",
    care: "Wipe clean",
    tags: [],
    status: options.status ?? "active",
    featured: false,
    swatch: "#cccccc",
    seoDescription: options.seo ?? "A search description.",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    variants: stock.map((inventoryQuantity, position) => ({
      id: `${handle}-${String(position)}`,
      productId: `prod_${handle}`,
      sku: `${handle}-${String(position)}`.toUpperCase(),
      title: `Option ${String(position + 1)}`,
      options: { Option: String(position + 1) },
      price: money(1000, "USD"),
      compareAtPrice: null,
      inventoryQuantity,
      position,
    })),
  };
}

describe("catalogHealth", () => {
  it("finds nothing in a healthy catalog", () => {
    expect(
      catalogHealth([
        product("Oak Stand", [3, 0]),
        product("Old Lamp", [0], { status: "archived" }),
      ]),
    ).toEqual([]);
  });

  it("flags listed products where every option is sold out, but not partly sold-out ones", () => {
    const findings = catalogHealth([product("Empty Mat", [0, 0]), product("Half Mat", [0, 2])]);
    expect(findings).toEqual([
      {
        kind: "listed_all_sold_out",
        productId: "prod_empty-mat",
        title: "Empty Mat",
        detail: "All 2 options are sold out.",
        fix: { href: "/admin/products/prod_empty-mat", label: "Open in the product editor" },
      },
    ]);
  });

  it("flags hidden products that still hold stock, counting units", () => {
    const findings = catalogHealth([
      product("Draft Jar", [4, 3], { status: "draft" }),
      product("Archived Mug", [1], { status: "archived" }),
    ]);
    expect(findings.map((f) => [f.kind, f.title, f.detail])).toEqual([
      ["hidden_with_stock", "Archived Mug", "Archived, with 1 unit in stock."],
      ["hidden_with_stock", "Draft Jar", "Draft, with 7 units in stock."],
    ]);
  });

  it("suggests a search description only for listed products, linking to Content Studio", () => {
    const findings = catalogHealth([
      product("Plain Bowl", [5], { seo: "  " }),
      product("Hidden Bowl", [0], { status: "draft", seo: "" }),
    ]);
    expect(findings).toEqual([
      {
        kind: "no_seo_description",
        productId: "prod_plain-bowl",
        title: "Plain Bowl",
        detail: "Uses its summary as the search description.",
        fix: {
          href: "/admin/products/prod_plain-bowl/content",
          label: "Draft one in Content Studio",
        },
      },
    ]);
  });

  it("orders findings by rule, then by title, and every rule has a group and heading", () => {
    const findings = catalogHealth([
      product("Zed Tray", [5], { seo: "" }),
      product("Able Tray", [0], { seo: "" }),
      product("Mid Tray", [2], { status: "draft" }),
    ]);
    expect(findings.map((f) => [f.kind, f.title])).toEqual([
      ["listed_all_sold_out", "Able Tray"],
      ["hidden_with_stock", "Mid Tray"],
      ["no_seo_description", "Able Tray"],
      ["no_seo_description", "Zed Tray"],
    ]);
    for (const rule of Object.values(HEALTH_RULES)) {
      expect(rule.heading.length).toBeGreaterThan(0);
      expect(["attention", "improve"]).toContain(rule.group);
    }
  });
});
