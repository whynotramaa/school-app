import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireSchool } from "@/server/context";
import { loadNotices } from "./data";
import { NoticesClient } from "./notices-client";

export const metadata: Metadata = { title: "Notices" };

export default async function NoticesPage() {
  const ctx = await requireSchool();
  return (
    <PageBody>
      <NoticesClient {...await loadNotices(ctx)} />
    </PageBody>
  );
}
