import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireSchool } from "@/server/context";
import { loadMore } from "../data";
import { MoreClient } from "./more-client";

export const metadata: Metadata = { title: "Rooms, houses and rules" };

export default async function Page() {
  const ctx = await requireSchool();
  return (
    <PageBody>
      <MoreClient {...await loadMore(ctx)} />
    </PageBody>
  );
}
