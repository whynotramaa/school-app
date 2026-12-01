import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireSchool } from "@/server/context";
import { loadYears } from "../data";
import { YearsClient } from "./years-client";

export const metadata: Metadata = { title: "Years and terms" };

export default async function Page({ searchParams }: PageProps<"/app/setup/years">) {
  const ctx = await requireSchool();
  return (
    <PageBody narrow>
      <YearsClient {...await loadYears(ctx)} missingCurrent={(await searchParams).missing === "1"} />
    </PageBody>
  );
}
