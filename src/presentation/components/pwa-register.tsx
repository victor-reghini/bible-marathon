"use client";

import { useEffect } from "react";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface Window {
    __pwaInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export function PwaRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      const isProd = process.env.NODE_ENV === "production";
      const host = window.location.hostname;
      const isLocalhost =
        host === "localhost" || host === "127.0.0.1" || host === "[::1]";

      if (isProd && !isLocalhost) {
        navigator.serviceWorker.register("/sw.js").catch(() => {
          // Silent fallback if SW registration is unavailable
        });
      } else {
        // Never keep cached Service Worker chunks in local development
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .catch(() => {});

        if ("caches" in window) {
          caches
            .keys()
            .then((keys) =>
              Promise.all(
                keys
                  .filter((k) => k.startsWith("bible-marathon-"))
                  .map((k) => caches.delete(k)),
              ),
            )
            .catch(() => {});
        }
      }
    }

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      window.__pwaInstallPrompt = event as BeforeInstallPromptEvent;
      window.dispatchEvent(new Event("pwa-install-available"));
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  return null;
}
