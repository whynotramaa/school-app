import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadIssue } from "../data";
import { IssueClient } from "./issue-client";

export const metadata: Metadata = { title: "Issue certificate" };

export default async function IssuePage() {
  const ctx = await requireSchool(RECORDS);
  return (
    <PageBody narrow>
      <IssueClient {...await loadIssue(ctx)} />
    </PageBody>
  );
}
