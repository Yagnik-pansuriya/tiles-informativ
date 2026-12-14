"use client";

import { useEffect } from "react";

// Registers public/sw.js, which keeps every GLB model in the browser's Cache Storage for a year.
// Production only: a worker in dev would serve stale models while you edit them.
export default function ModelCache() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  }, []);
  return null;
}
