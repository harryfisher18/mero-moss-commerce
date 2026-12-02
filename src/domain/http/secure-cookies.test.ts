import { describe, expect, it } from "vitest";
import { isLoopbackHost, shouldUseSecureCookies } from "./secure-cookies";

describe("shouldUseSecureCookies", () => {
  it("always uses Secure over HTTPS, including behind a proxy", () => {
    expect(
      shouldUseSecureCookies({
        forwardedProto: "https",
        host: "localhost:3000",
        nodeEnv: "development",
      }),
    ).toBe(true);
    expect(
      shouldUseSecureCookies({
        forwardedProto: "https, http",
        host: "shop.example",
        nodeEnv: "production",
      }),
    ).toBe(true);
  });

  it("keeps Secure for any non-local production host, even if a request claims plain HTTP", () => {
    expect(
      shouldUseSecureCookies({
        forwardedProto: "http",
        host: "shop.example",
        nodeEnv: "production",
      }),
    ).toBe(true);
    expect(
      shouldUseSecureCookies({ forwardedProto: null, host: null, nodeEnv: "production" }),
    ).toBe(true);
  });

  it("drops Secure for a production build served over HTTP on this machine, so Safari keeps the cookies", () => {
    for (const host of ["localhost:3100", "127.0.0.1:3000", "[::1]:3000", "LOCALHOST"]) {
      expect({
        host,
        secure: shouldUseSecureCookies({ forwardedProto: "http", host, nodeEnv: "production" }),
      }).toEqual({
        host,
        secure: false,
      });
    }
  });

  it("never uses Secure outside production over HTTP", () => {
    expect(
      shouldUseSecureCookies({
        forwardedProto: "http",
        host: "shop.example",
        nodeEnv: "development",
      }),
    ).toBe(false);
  });
});

describe("isLoopbackHost", () => {
  it("does not mistake look-alike hosts for this machine", () => {
    expect(isLoopbackHost("localhost.example.com")).toBe(false);
    expect(isLoopbackHost("127.0.0.1.nip.io")).toBe(false);
    expect(isLoopbackHost("mylocalhost:3000")).toBe(false);
  });
});
