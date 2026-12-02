"use client";

import { useEffect } from "react";

/**
 * Registers the offline-fallback service worker (checklist step 388, public/sw.js).
 *
 * Production only, on purpose: in development a service worker sits in front of every request
 * and makes hot reload behave strangely, and the confusing part is that it keeps doing so after
 * you stop the dev server, because it stays installed in the browser. Nothing is rendered.
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    // After load, so registering never competes with the page's own requests
    const register = () => {
      void navigator.serviceWorker.register("/sw.js").catch(() => {
        // An unusable offline page is not worth breaking the app over
      });
    };

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });

    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}
