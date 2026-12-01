import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState, StatTile } from "@/campus";
import { PageBody, Section } from "@/components/kit/page";
import { formatBs } from "@campus/core/bs";
import { formatPaisa } from "@campus/core/money";
import { requireYear } from "@/server/context";
import { loadFeesOverview } from "../data";
import { PaymentsTable } from "./payments-table";

export const metadata: Metadata = { title: "Fees" };

export default async function FeesOverviewPage() {
  const ctx = await requireYear();
  const data = await loadFeesOverview(ctx);
  if (!data.hasStructure) {
    return (
      <PageBody>
        <div className="cp-card">
          <EmptyState
            module="fees"
            title="No fee structure yet"
            body="Add fee heads and set amounts per grade, then generate the first month of invoices."
            action={<Link href="/app/fees/structure"><Button>Set up fees</Button></Link>}
          />
        </div>
      </PageBody>
    );
  }

  return (
    <PageBody>
      <Section title={formatBs(data.month, "month")} description="Billed and collected this Bikram Sambat month.">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <StatTile module="fees" label="Billed" value={formatPaisa(data.billed)} />
          <StatTile module="fees" label="Collected" value={formatPaisa(data.collected)} />
          <StatTile module="fees" label="Outstanding, all months" value={formatPaisa(data.owing)} />
        </div>
      </Section>
      <Section title="Recent payments" actions={<Link href="/app/fees/invoices"><Button variant="secondary">Open invoices</Button></Link>}>
        {data.recent.length === 0 ? (
          <div className="cp-card">
            <EmptyState module="fees" title="No payments yet" body="Open an invoice and record a payment to issue the first receipt." action={<Link href="/app/fees/invoices"><Button>Open invoices</Button></Link>} />
          </div>
        ) : (
          <PaymentsTable rows={data.recent} />
        )}
      </Section>
    </PageBody>
  );
}
