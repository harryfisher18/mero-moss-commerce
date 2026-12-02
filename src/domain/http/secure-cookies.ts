/**
 * Whether cookies set for this request should carry the Secure attribute. Pure function.
 *
 * Browsers only store Secure cookies over HTTPS. Chromium makes an exception for
 * http://localhost, but Safari does not, so a production build served over plain HTTP on
 * the local machine (npm start, E2E, Lighthouse) would lose its cart, checkout and sign-in
 * cookies in Safari. Real deployments are unaffected: they are served over HTTPS, or behind
 * a proxy that says so, and any non-local production host keeps Secure cookies.
 */

export interface CookieRequestFacts {
  /** The X-Forwarded-Proto header. Next.js fills it in from the socket when absent. */
  readonly forwardedProto: string | null;
  readonly host: string | null;
  readonly nodeEnv: string | undefined;
}

const LOOPBACK_HOST = /^(localhost|127(?:\.\d{1,3}){3}|\[::1\])(:\d+)?$/i;

export function isLoopbackHost(host: string | null): boolean {
  return host !== null && LOOPBACK_HOST.test(host.trim());
}

export function shouldUseSecureCookies({
  forwardedProto,
  host,
  nodeEnv,
}: CookieRequestFacts): boolean {
  // The first value is the client-facing hop when several proxies append to the header.
  const proto = forwardedProto?.split(",")[0]?.trim().toLowerCase();
  if (proto === "https") return true;
  if (nodeEnv !== "production") return false;
  return !isLoopbackHost(host);
}
