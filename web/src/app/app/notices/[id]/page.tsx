import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireSchool } from "@/server/context";
import { loadNotice } from "../data";
import { NoticeDetailClient } from "./detail-client";

export const metadata: Metadata = { title: "Notice" };

export default async function NoticePage({ params }: PageProps<"/app/notices/[id]">) {
  const ctx = await requireSchool();
  return (
    <PageBody>
      <NoticeDetailClient {...await loadNotice(ctx, (await params).id)} />
    </PageBody>
  );
}
