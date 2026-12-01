"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { action, UserError } from "@/server/action";

export const signOutSession = action(null, z.object({ id: z.string().min(1) }), async ({ id }) => {
  const h = await headers();
  const target = (await auth.api.listSessions({ headers: h })).find((s) => s.id === id);
  if (!target) throw new UserError("That session is already gone.");
  await auth.api.revokeSession({ headers: h, body: { token: target.token } });
  revalidatePath("/app/account/sessions");
});

export const signOutOthers = action(null, z.object({}), async () => {
  await auth.api.revokeOtherSessions({ headers: await headers() });
  revalidatePath("/app/account/sessions");
});
