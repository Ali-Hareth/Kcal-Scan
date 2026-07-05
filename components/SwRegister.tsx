"use client";

import { useEffect } from "react";

export function SwRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Service worker är bara till för installerbarhet – appen funkar utan.
      });
    }
  }, []);
  return null;
}
