"use client";

import { Button } from "@/campus";

export function PrintButton({ label }: { label: string }) {
  return <Button icon="printer" onClick={() => window.print()}>{label}</Button>;
}
