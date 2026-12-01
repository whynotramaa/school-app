import Link from "next/link";
import { EmptyState } from "@/campus";

export default function Forbidden() {
  return (
    <div className="grid min-h-[70dvh] place-items-center px-6">
      <EmptyState module="notices" title="This isn't part of your role" body="Ask your principal for access if you need it." action={<Link href="/app" className="cp-btn cp-btn--primary">Go home</Link>} />
    </div>
  );
}
