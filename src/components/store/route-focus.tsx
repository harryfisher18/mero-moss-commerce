"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * After a client-side navigation to a different page, moves focus to the main content, as
 * a full page load would reset it. Without this, Firefox continues Tab from where the
 * clicked link used to be, which can be past controls near the top of the new page. Only
 * a change of path counts: choosing an option (a new ?variant= on the same page) keeps
 * focus where it is. Renders nothing.
 */
export function RouteFocus({ targetId }: { targetId: string }) {
  const pathname = usePathname();
  const previous = useRef(pathname);
  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    document.getElementById(targetId)?.focus({ preventScroll: true });
  }, [pathname, targetId]);
  return null;
}
