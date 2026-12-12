import { useEffect, useState } from "react";

type InstallPrompt = Event & { prompt: () => Promise<void> };

// The browser fires this once per page load, so it is captured at startup and
// shared by every page (a page opened later would otherwise miss it).
let deferred: InstallPrompt | null = null;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferred = event as InstallPrompt;
    listeners.forEach(listener => listener());
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    listeners.forEach(listener => listener());
  });
}

export function useInstallPrompt() {
  const [available, setAvailable] = useState(deferred !== null);
  useEffect(() => {
    const update = () => setAvailable(deferred !== null);
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);

  return {
    available,
    install: async () => {
      if (!deferred) return;
      const prompt = deferred;
      deferred = null;
      listeners.forEach(listener => listener());
      await prompt.prompt();
    },
  };
}
