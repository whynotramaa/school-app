import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { TRANSPORT } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadBoard } from "./data";
import { BoardClient } from "./board-client";

export const metadata: Metadata = { title: "Live board" };

export default async function Page() {
  const ctx = await requireSchool(TRANSPORT);
  return (
    <PageBody>
      <BoardClient {...await loadBoard(ctx)} />
    </PageBody>
  );
}
