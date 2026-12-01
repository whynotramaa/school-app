import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/campus";
import { PageBody, PageHeader } from "@/components/kit/page";
import { formatBsDateTime } from "@campus/core/time";
import { CLASSROOM } from "@campus/core/roles";
import { loadClassrooms } from "@/server/classroom";
import { requireYear } from "@/server/context";

export const metadata: Metadata = { title: "Classroom" };

export default async function ClassroomPage() {
  const ctx = await requireYear(CLASSROOM);
  const d = await loadClassrooms(ctx);
  if (d.student && d.sectionId) redirect(`/app/classroom/${d.sectionId}`);
  return (
    <>
      <PageHeader title={d.student ? "Class" : "Classes"} subtitle={d.student ? undefined : "Post updates, materials and polls, and chat with each class."} />
      <PageBody>
        {d.student ? (
          <EmptyState module="academics" title="You're not in a class yet" body="Once the school places you in a section, your classroom shows up here." />
        ) : d.classes.length === 0 ? (
          <EmptyState module="academics" title="No classes yet" body="Classes appear once the principal assigns you subjects in a section." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {d.classes.map((c, i) => {
              const last = c.last ? formatBsDateTime(c.last.at) : null;
              return (
                <Link key={c.id} href={`/app/classroom/${c.id}`} className="flex flex-col gap-5 rounded-3xl p-6 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" style={{ background: `var(--pastel-${i % 6})` }}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="headline3 font-serif">{c.label}</h2>
                      <p className="body3 mt-1 truncate text-ink-2">{c.classTeacher ? "Class teacher · " : ""}{c.subjects.join(", ") || "All subjects"}</p>
                    </div>
                    {c.due > 0 && <span className="label3 shrink-0 rounded-full bg-[var(--bg)] px-2.5 py-1 tabular-nums">{c.due} due</span>}
                  </div>
                  <div className="mt-auto flex flex-col gap-1">
                    <span className="label2 tabular-nums text-ink-2">{c.students} students</span>
                    <span className="body3 truncate text-ink-3">{c.last ? `${c.last.authorName}: ${c.last.body}` : "No messages yet"}{last ? ` · ${last.time}` : ""}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </PageBody>
    </>
  );
}
