import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { EmptyState } from "@/campus";
import { db } from "@/db";
import { invitation, organization } from "@/db/schema";
import { ROLES, type Role } from "@campus/core/roles";
import { getSession } from "@/server/context";
import { AcceptButton } from "./accept-button";

export default async function InvitePage({ params }: PageProps<"/invite/[id]">) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect(`/login?next=/invite/${id}`);
  const [invite] = await db
    .select({ email: invitation.email, role: invitation.role, status: invitation.status, expiresAt: invitation.expiresAt, school: organization.name })
    .from(invitation)
    .innerJoin(organization, eq(invitation.organizationId, organization.id))
    .where(eq(invitation.id, id));

  const valid = invite && invite.status === "pending" && invite.expiresAt > new Date();
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-4 py-16">
      <div className="page-in cp-card w-full max-w-md p-10 text-center">
        {valid ? (
          <>
            <span className="cp-side__mark mx-auto size-12 rounded-2xl text-2xl" aria-hidden>{invite.school[0]}</span>
            <h1 className="moment2 mt-6">Join {invite.school}</h1>
            <p className="body2 mt-3 text-ink-2">You&apos;ve been added as {ROLES[invite.role as Role] ?? invite.role}. Signed in as {session.user.email}.</p>
            <AcceptButton id={id} />
          </>
        ) : (
          <EmptyState module="notices" title="This invitation has expired" body="Ask the person who invited you to send a new one." />
        )}
      </div>
    </div>
  );
}
