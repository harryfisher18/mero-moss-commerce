import type { Product } from "@/domain/commerce/catalog";

/**
 * Catalog health: problems a merchant cleaning up an existing store would want found,
 * computed only from the catalog as it is now. Findings are listed and counted, never
 * turned into a score. Each one links to the page where it can be fixed. Pure functions.
 */

export type HealthKind = "listed_all_sold_out" | "hidden_with_stock" | "no_seo_description";

export type HealthGroup = "attention" | "improve";

export interface HealthRule {
  readonly group: HealthGroup;
  readonly heading: string;
  readonly explanation: string;
}

export const HEALTH_RULES: Readonly<Record<HealthKind, HealthRule>> = {
  listed_all_sold_out: {
    group: "attention",
    heading: "Listed, but every option is sold out",
    explanation: "Shoppers can find these products but cannot buy any option.",
  },
  hidden_with_stock: {
    group: "attention",
    heading: "Hidden from the store, but holding stock",
    explanation: "Draft or archived products with units on hand that nobody can buy.",
  },
  no_seo_description: {
    group: "improve",
    heading: "No search description",
    explanation:
      "Search engines are shown the product summary instead. Content Studio can draft one from the product facts.",
  },
};

export interface HealthFinding {
  readonly kind: HealthKind;
  readonly productId: string;
  readonly title: string;
  readonly detail: string;
  readonly fix: { readonly href: string; readonly label: string };
}

const units = (n: number) => `${String(n)} ${n === 1 ? "unit" : "units"}`;

/** Every finding for the catalog, grouped by rule in a stable order, then by title. */
export function catalogHealth(products: readonly Product[]): HealthFinding[] {
  const findings: HealthFinding[] = [];
  const editor = (product: Product) => ({
    href: `/admin/products/${product.id}`,
    label: "Open in the product editor",
  });

  for (const product of products) {
    const stock = product.variants.reduce((sum, v) => sum + Math.max(0, v.inventoryQuantity), 0);
    const listed = product.status === "active";

    if (listed && product.variants.length > 0 && stock === 0) {
      findings.push({
        kind: "listed_all_sold_out",
        productId: product.id,
        title: product.title,
        detail: `All ${String(product.variants.length)} options are sold out.`,
        fix: editor(product),
      });
    }
    if (!listed && stock > 0) {
      findings.push({
        kind: "hidden_with_stock",
        productId: product.id,
        title: product.title,
        detail: `${product.status === "draft" ? "Draft" : "Archived"}, with ${units(stock)} in stock.`,
        fix: editor(product),
      });
    }
    if (listed && product.seoDescription.trim() === "") {
      findings.push({
        kind: "no_seo_description",
        productId: product.id,
        title: product.title,
        detail: "Uses its summary as the search description.",
        fix: {
          href: `/admin/products/${product.id}/content`,
          label: "Draft one in Content Studio",
        },
      });
    }
  }

  const order = Object.keys(HEALTH_RULES) as HealthKind[];
  return findings.sort(
    (a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.title.localeCompare(b.title),
  );
}
