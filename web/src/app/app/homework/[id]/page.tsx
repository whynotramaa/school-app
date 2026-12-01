import type { Metadata } from "next";
import { Icon, Tag } from "@/campus";
import { PageBody, Section } from "@/components/kit/page";
import { formatBs } from "@campus/core/bs";
import { CLASSWORK } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadHomeworkDetail } from "../data";
import { ReadStatus } from "../read-status";

export const metadata: Metadata = { title: "Homework" };

export default async function HomeworkDetail({ params }: PageProps<"/app/homework/[id]">) {
  const ctx = await requireYear(CLASSWORK);
  const hw = await loadHomeworkDetail(ctx, (await params).id);
  return (
    <PageBody narrow>
      <div className="flex flex-col gap-10">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <Tag module="homework">{hw.subject}</Tag>
            <span className="body2 text-ink-2">{hw.section}</span>
          </div>
          <h2 className="title1">{hw.title}</h2>
          <p className="body2 mt-2 text-ink-2">Due {formatBs(hw.dueOn)}{hw.teacher ? ` · Posted by ${hw.teacher}` : ""}</p>
          {hw.body && <p className="body1 mt-6 whitespace-pre-wrap">{hw.body}</p>}
          {hw.attachments.length > 0 && (
            <ul className="mt-6 flex flex-col gap-2">
              {hw.attachments.map((a) => (
                <li key={a.url ?? a.name}>
                  <a href={a.url ?? undefined} target="_blank" rel="noreferrer" className="label2 inline-flex items-center gap-2 text-brand-text">
                    <Icon name="file" size={16} />
                    {a.name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Section title="Read status" description={`${hw.split.read.length} of ${hw.total} guardians have opened this.`}>
          <div className="cp-card">
            <ReadStatus split={hw.split} />
          </div>
        </Section>
      </div>
    </PageBody>
  );
}
