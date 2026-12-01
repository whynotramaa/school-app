"use client";

import { Button } from "@/campus";
import { useAction } from "./use-action";
import type { ActionResult } from "@campus/core/result";

export function ExportButton({ action, filename, label = "Export" }: { action: () => Promise<ActionResult<string>>; filename: string; label?: string }) {
  const { run, pending } = useAction(action, {
    onSuccess: (base64) => {
      const link = document.createElement("a");
      link.href = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${base64}`;
      link.download = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
      link.click();
    },
  });
  return (
    <Button variant="secondary" icon="download" loading={pending} onClick={() => run(undefined as never)}>
      {label}
    </Button>
  );
}
