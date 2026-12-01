"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/campus";
import { useAction } from "@/components/kit/use-action";
import { acceptInvite } from "./actions";

export function AcceptButton({ id }: { id: string }) {
  const router = useRouter();
  const { run, pending } = useAction(acceptInvite, { onSuccess: () => router.replace("/app") });
  return <Button size="lg" block className="mt-8" loading={pending} onClick={() => run(id)}>Accept and continue</Button>;
}
