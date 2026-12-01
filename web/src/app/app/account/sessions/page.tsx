import type { Metadata } from "next";
import { headers } from "next/headers";
import { PageBody, PageHeader } from "@/components/kit/page";
import { auth } from "@/lib/auth";
import { deviceName } from "@campus/core/device";
import { requireSchool } from "@/server/context";
import { SessionsClient } from "./sessions-client";

export const metadata: Metadata = { title: "Sessions" };

export default async function SessionsPage() {
  await requireSchool();
  const h = await headers();
  const [list, current] = await Promise.all([auth.api.listSessions({ headers: h }), auth.api.getSession({ headers: h })]);
  const rows = list
    .map((s) => ({ id: s.id, device: deviceName(s.userAgent), ip: s.ipAddress ?? "Unknown", lastActive: new Date(s.updatedAt).toISOString(), current: s.token === current?.session.token }))
    .sort((a, b) => Number(b.current) - Number(a.current) || b.lastActive.localeCompare(a.lastActive));
  return (
    <>
      <PageHeader title="Sessions" subtitle="Devices where you are signed in. Sign out any you do not recognise." />
      <PageBody narrow>
        <SessionsClient rows={rows} />
      </PageBody>
    </>
  );
}
