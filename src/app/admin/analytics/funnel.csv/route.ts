import { funnelCsv } from "@/domain/analytics/csv";
import { analyticsService } from "@/server/analytics";
import { readMerchantSession } from "@/server/merchant-session";

/**
 * The funnel shown on the Analytics page as CSV, for reporting tools.
 * Merchant-only: proxy redirects signed-out visitors, and the session is checked again
 * here, close to the data. Demo-session data only, which the file name says.
 */
export async function GET(): Promise<Response> {
  if (!(await readMerchantSession())) return new Response(null, { status: 401 });
  const service = analyticsService();
  const csv = funnelCsv(service.report().funnel);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="mero-moss-demo-funnel.csv"',
      "Cache-Control": "no-store",
    },
  });
}
