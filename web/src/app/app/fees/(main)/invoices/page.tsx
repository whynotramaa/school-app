import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireYear } from "@/server/context";
import { loadInvoices } from "../../data";
import { InvoicesClient } from "./invoices-client";

export const metadata: Metadata = { title: "Invoices" };

export default async function InvoicesPage({ searchParams }: PageProps<"/app/fees/invoices">) {
  const ctx = await requireYear();
  return (
    <PageBody>
      <InvoicesClient {...await loadInvoices(ctx, await searchParams)} />
    </PageBody>
  );
}
