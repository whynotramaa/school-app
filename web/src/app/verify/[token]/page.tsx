import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { certificates, organization, students } from "@/db/schema";
import { Icon } from "@/campus";
import { formatBs } from "@campus/core/bs";
import { KINDS } from "@campus/core/certificates";
import { nptDay } from "@/server/front-office";
import { allow, clientIp } from "@/server/rate-limit";

export const metadata: Metadata = { title: "Verify certificate", robots: { index: false } };

export default async function VerifyPage({ params }: PageProps<"/verify/[token]">) {
  const { token } = await params;
  if (!(await allow(`verify:${await clientIp()}`, 30, 60))) {
    return (
      <main className="grid min-h-dvh place-items-center bg-canvas px-5 py-10">
        <div className="cp-card sm:p-8">
          <h1 className="moment2">Too many checks</h1>
          <p className="body2 mt-3 text-ink-2">Wait a minute, then open the link again.</p>
        </div>
      </main>
    );
  }
  const [row] = await db
    .select({ kind: certificates.kind, createdAt: certificates.createdAt, revokedAt: certificates.revokedAt, student: students.name, school: organization.name })
    .from(certificates)
    .innerJoin(students, eq(certificates.studentId, students.id))
    .innerJoin(organization, eq(certificates.schoolId, organization.id))
    .where(eq(certificates.token, token));

  return (
    <main className="min-h-dvh bg-canvas px-5 py-10"><div className="mx-auto flex min-h-[80dvh] w-full max-w-lg flex-col justify-center">
      <div className="cp-card flex flex-col gap-6 sm:p-8">
        {!row ? (
          <>
            <h1 className="moment2">Not found</h1>
            <p className="body2 text-ink-2">This link doesn&apos;t match any certificate. Check the code or ask the school to confirm.</p>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <Icon name={row.revokedAt ? "x-circle" : "check-circle"} size={24} />
              <h1 className="moment2">{row.revokedAt ? "Revoked" : "Valid"}</h1>
            </div>
            <p className="body2 text-ink-2">{row.revokedAt ? "The school has withdrawn this certificate. Do not accept it." : "The school issued this certificate."}</p>
            <dl className="flex flex-col gap-4">
              {[
                ["School", row.school],
                ["Certificate", KINDS[row.kind].label],
                ["Student", row.student],
                ["Issued", `${formatBs(nptDay(row.createdAt))} BS`],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-line pt-4">
                  <dt className="label2 text-ink-3">{k}</dt>
                  <dd className="label1">{v}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </div>
    </div></main>
  );
}
