import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { CLASSWORK } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadHomework } from "./data";
import { HomeworkClient } from "./homework-client";

export const metadata: Metadata = { title: "Homework" };

export default async function HomeworkPage() {
  const ctx = await requireYear(CLASSWORK);
  return (
    <PageBody>
      <HomeworkClient {...await loadHomework(ctx)} />
    </PageBody>
  );
}
