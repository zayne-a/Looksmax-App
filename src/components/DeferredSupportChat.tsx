"use client";

// Support chat is global but never first-paint critical. Load its
// bundle after idle so homepage hydration does not pay for it.
// Same component, same design, appears moments later.
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const SupportChat = dynamic(() => import("./SupportChat"), { ssr: false });

export default function DeferredSupportChat() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const idle = window.requestIdleCallback?.bind(window);
    if (idle) {
      const id = idle(() => setReady(true), { timeout: 2500 });
      return () => window.cancelIdleCallback?.(id);
    }
    const timer = setTimeout(() => setReady(true), 2000);
    return () => clearTimeout(timer);
  }, []);
  return ready ? <SupportChat /> : null;
}
