import type { Metadata } from "next";
import { PageBody, PageHeader } from "@/components/kit/page";
import { DRIVING } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadDriver } from "./data";
import { DriverClient } from "./driver-client";

export const metadata: Metadata = { title: "Driver" };

export default async function DriverPage({ searchParams }: PageProps<"/app/driver">) {
  const ctx = await requireSchool(DRIVING);
  return (
    <>
      <PageHeader title="Driver" subtitle="Start a trip, share the bus location and mark students on and off." />
      <PageBody narrow>
        <DriverClient {...await loadDriver(ctx, await searchParams)} />
      </PageBody>
    </>
  );
}
