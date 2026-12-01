import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  catalogHealth,
  HEALTH_RULES,
  type HealthFinding,
  type HealthGroup,
  type HealthKind,
} from "@/domain/merchant/catalog-health";
import { productEditor, requireMerchant } from "@/server/merchant-session";

export const metadata: Metadata = { title: "Catalog health" };

export default function CatalogHealthPage() {
  return (
    <>
      <h1 className="font-serif text-3xl">Catalog health</h1>
      <p className="mt-1 max-w-3xl text-sm text-muted">
        Problems found in the demo catalog as it is right now, each linked to where it can be fixed.
        Findings are counted, not scored. Sold-out and low-stock options are on the Overview.
      </p>
      <Suspense fallback={<p className="mt-8 text-muted">Checking the catalog…</p>}>
        <Findings />
      </Suspense>
    </>
  );
}

const GROUPS: ReadonlyArray<{ group: HealthGroup; heading: string; empty: string }> = [
  {
    group: "attention",
    heading: "Needs attention",
    empty:
      "Nothing needs attention: no listed product is fully sold out, and no hidden product holds stock.",
  },
  { group: "improve", heading: "Could be improved", empty: "No suggestions." },
];

async function Findings() {
  await requireMerchant();
  const findings = catalogHealth(productEditor().listAll());
  const byKind = new Map<HealthKind, HealthFinding[]>();
  for (const finding of findings) {
    byKind.set(finding.kind, [...(byKind.get(finding.kind) ?? []), finding]);
  }

  return (
    <div className="mt-6 space-y-8">
      {GROUPS.map(({ group, heading, empty }) => {
        const kinds = (Object.keys(HEALTH_RULES) as HealthKind[]).filter(
          (kind) => HEALTH_RULES[kind].group === group && byKind.has(kind),
        );
        return (
          <section key={group} aria-labelledby={`health-${group}`} data-testid={`health-${group}`}>
            <h2 id={`health-${group}`} className="font-medium">
              {heading}
            </h2>
            {kinds.length === 0 ? (
              <p className="mt-1 text-sm text-muted">{empty}</p>
            ) : (
              kinds.map((kind) => {
                const items = byKind.get(kind) ?? [];
                return (
                  <details
                    key={kind}
                    open={group === "attention"}
                    className="mt-3 rounded-sm border border-line bg-white p-4 text-sm"
                    data-testid="health-rule"
                    data-kind={kind}
                  >
                    <summary className="cursor-pointer">
                      <span className="font-medium">{HEALTH_RULES[kind].heading}</span>{" "}
                      <span className="text-muted" data-testid="health-count">
                        ({items.length})
                      </span>
                      <span className="mt-1 block text-xs text-muted">
                        {HEALTH_RULES[kind].explanation}
                      </span>
                    </summary>
                    <ul className="mt-3 divide-y divide-line">
                      {items.map((item) => (
                        <li
                          key={item.productId}
                          className="flex flex-wrap items-baseline justify-between gap-2 py-2"
                          data-testid="health-finding"
                          data-product-id={item.productId}
                        >
                          <span>
                            <span className="font-medium">{item.title}</span>
                            <span className="block text-xs text-muted">{item.detail}</span>
                          </span>
                          <Link href={item.fix.href} className="underline underline-offset-2">
                            {item.fix.label}
                            <span className="sr-only"> for {item.title}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </details>
                );
              })
            )}
          </section>
        );
      })}
    </div>
  );
}
