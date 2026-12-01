"use client";

import Link from "next/link";
import { Button } from "@/campus";

export function PrintActions({ back }: { back: string }) {
  return (
    <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
      <Link href={back}><Button variant="secondary" icon="chevron-left">Back to invoice</Button></Link>
      <Button icon="printer" onClick={() => window.print()}>Print</Button>
    </div>
  );
}
