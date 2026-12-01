import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { CLASSWORK } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadThread } from "../data";
import { ThreadClient } from "./thread-client";

export const metadata: Metadata = { title: "Conversation" };

export default async function ThreadPage({ params }: PageProps<"/app/messages/[id]">) {
  const ctx = await requireSchool(CLASSWORK);
  return (
    <PageBody narrow>
      <ThreadClient {...await loadThread(ctx, (await params).id)} />
    </PageBody>
  );
}
