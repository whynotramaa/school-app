"use client";

import { useEffect } from "react";

export function useNewShortcut(onNew: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "n" && !(e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [role=dialog]")) && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        onNew();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNew, enabled]);
}
