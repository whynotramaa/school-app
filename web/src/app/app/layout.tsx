import { Shell } from "@/components/shell/shell";
import { navFor } from "@campus/core/nav";
import { ROLES } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { fileUrl } from "@/server/files";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const ctx = await requireSchool();
  return (
    <Shell
      nav={navFor(ctx.roles)}
      school={{ id: ctx.school.id, name: ctx.school.name, logoUrl: await fileUrl(ctx.school.logo) }}
      memberships={ctx.memberships.map((m) => ({ schoolId: m.schoolId, name: m.name }))}
      user={{ name: ctx.user.name, email: ctx.user.email, image: ctx.user.image }}
      roleLabel={ROLES[ctx.role]}
    >
      {children}
    </Shell>
  );
}
