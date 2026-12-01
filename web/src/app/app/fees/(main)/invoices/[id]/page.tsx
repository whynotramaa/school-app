import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireYear } from "@/server/context";
import { loadInvoiceDetail } from "../../../data";
import { InvoiceDetail } from "./invoice-detail";

export const metadata: Metadata = { title: "Invoice" };

export default async function InvoicePage({ params }: PageProps<"/app/fees/invoices/[id]">) {
  const ctx = await requireYear();
  return (
    <PageBody>
      <InvoiceDetail {...await loadInvoiceDetail(ctx, (await params).id)} />
    </PageBody>
  );
}
