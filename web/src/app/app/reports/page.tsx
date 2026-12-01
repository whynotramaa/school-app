import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/campus";
import { PageBody, PageHeader, Section } from "@/components/kit/page";
import { reportsFor } from "@campus/core/reports";
import { LEADERS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsHub() {
  const ctx = await requireSchool([...LEADERS, "accountant", "coordinator"]);
  const areas = reportsFor(ctx.role);
  return (
    <>
      <PageHeader title="Reports" subtitle="Every report respects your role. Each one exports to Excel." />
      <PageBody>
        {areas.map((area) => (
          <Section key={area.title} title={area.title}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {area.items.map((r) => (
                <Link key={r.href} href={r.href} className="cp-card press hoverable flex h-full items-start gap-4">
                  <span className="min-w-0 flex-1">
                    <span className="label1 block">{r.title}</span>
                    <span className="body3 mt-1.5 block text-ink-2">{r.body}</span>
                  </span>
                  <Icon name="arrow-right" size={18} className="mt-0.5 shrink-0 text-ink-3" />
                </Link>
              ))}
            </div>
          </Section>
        ))}
      </PageBody>
    </>
  );
}
