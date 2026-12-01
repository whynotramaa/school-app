import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireYear } from "@/server/context";
import { loadRefunds } from "../../data";
import { RefundsClient } from "./refunds-client";

export const metadata: Metadata = { title: "Refunds" };

export default async function RefundsPage() {
  const ctx = await requireYear();
  return (
    <PageBody>
      <RefundsClient {...await loadRefunds(ctx)} />
    </PageBody>
  );
}
