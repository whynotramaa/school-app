"use client";

import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="data-theme" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
      <Toaster
        position="bottom-center"
        gap={8}
        toastOptions={{ unstyled: true, classNames: { toast: "cp-toast w-full", actionButton: "cp-toast__action", title: "cp-toast__msg" } }}
      />
    </ThemeProvider>
  );
}
