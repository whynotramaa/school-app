import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadRegister } from "./data";
import { RegisterClient } from "./register-client";

export const metadata: Metadata = { title: "Certificates" };

export default async function CertificatesPage() {
  const ctx = await requireSchool(RECORDS);
  return (
    <PageBody>
      <RegisterClient {...await loadRegister(ctx)} />
    </PageBody>
  );
}
