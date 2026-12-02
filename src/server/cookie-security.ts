import { headers } from "next/headers";
import { shouldUseSecureCookies } from "@/domain/http/secure-cookies";

/** Whether cookies set while handling the current request should be Secure. */
export async function secureCookies(): Promise<boolean> {
  const request = await headers();
  return shouldUseSecureCookies({
    forwardedProto: request.get("x-forwarded-proto"),
    host: request.get("host"),
    nodeEnv: process.env.NODE_ENV,
  });
}
