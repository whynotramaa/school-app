import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { CLASSWORK } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadDiary } from "../data";
import { DiaryClient } from "./diary-client";

export const metadata: Metadata = { title: "Class diary" };

export default async function DiaryPage() {
  const ctx = await requireYear(CLASSWORK);
  return (
    <PageBody narrow>
      <DiaryClient {...await loadDiary(ctx)} />
    </PageBody>
  );
}
