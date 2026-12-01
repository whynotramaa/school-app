import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { CLASSWORK } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadInbox } from "./data";
import { MessagesClient } from "./messages-client";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  const ctx = await requireYear(CLASSWORK);
  return (
    <PageBody>
      <MessagesClient {...await loadInbox(ctx)} />
    </PageBody>
  );
}
