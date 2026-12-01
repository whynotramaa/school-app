import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { admissionCycles, organization } from "@/db/schema";
import { LogoMark } from "@/components/logo";
import { formatBs, todayIso } from "@campus/core/bs";
import { fileUrl } from "@/server/files";
import { getGrades, getStreams } from "@/server/queries";
import { ApplyForm } from "./apply-form";

export const metadata: Metadata = { title: "Apply" };

export default async function ApplyPage({ params }: PageProps<"/apply/[slug]">) {
  const { slug } = await params;
  const [school] = await db.select().from(organization).where(eq(organization.slug, slug));
  if (!school) notFound();
  const today = todayIso();
  const [cycles, grades, streams, logo] = await Promise.all([
    db
      .select()
      .from(admissionCycles)
      .where(and(eq(admissionCycles.schoolId, school.id), lte(admissionCycles.opensOn, today), gte(admissionCycles.closesOn, today)))
      .orderBy(asc(admissionCycles.closesOn)),
    getGrades(school.id),
    getStreams(school.id),
    fileUrl(school.logo),
  ]);

  return (
    <main className="min-h-dvh bg-canvas px-5 py-10 sm:py-16">
      <div className="mx-auto w-full max-w-2xl">
        <header className="mb-10 flex items-center gap-5">
          {logo ? <img src={logo} alt="" className="size-16 shrink-0 rounded-2xl border border-line bg-bg object-contain" /> : <LogoMark size={64} />}
          <div className="min-w-0">
            <h1 className="moment2">{school.name}</h1>
            <p className="body2 mt-1 text-ink-2">
              Admission application <span lang="ne" className="text-ink-3">· भर्ना आवेदन</span>
            </p>
          </div>
        </header>
        <ApplyForm
          slug={slug}
          cycles={cycles.map((c) => ({ id: c.id, name: c.name, intake: c.intake, closes: formatBs(c.closesOn) }))}
          grades={grades.map((g) => ({ value: g.id, label: g.name, plusTwo: g.levelKind === "plus_two" }))}
          streams={streams.map((s) => ({ value: s.id, label: s.name }))}
        />
      </div>
    </main>
  );
}
