import type { Metadata } from "next";
import { PageBody, PageHeader } from "@/components/kit/page";
import { CLASSROOM } from "@campus/core/roles";
import { loadChannels, loadChat, loadClass } from "@/server/classroom";
import { requireYear } from "@/server/context";
import { ClassClient } from "./class-client";

export const metadata: Metadata = { title: "Classroom" };

export default async function ClassPage({ params }: PageProps<"/app/classroom/[id]">) {
  const ctx = await requireYear(CLASSROOM);
  const { id } = await params;
  const [data, chat, channels] = await Promise.all([loadClass(ctx, id), loadChat(ctx, id), loadChannels(ctx, id)]);
  return (
    <>
      <PageHeader
        title={data.label}
        subtitle={`${data.students} students · ${data.subjects.length} subjects · ${data.pending.length} due`}
        back={ctx.role === "student" ? undefined : { href: "/app/classroom", label: "All classes" }}
      />
      <PageBody>
        <ClassClient data={data} chat={chat.messages} channels={channels.channels} />
      </PageBody>
    </>
  );
}
