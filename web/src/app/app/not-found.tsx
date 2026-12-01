import Link from "next/link";
import { EmptyState } from "@/campus";

export default function NotFound() {
  return (
    <div className="grid min-h-[70dvh] place-items-center px-6">
      <EmptyState module="academics" title="We couldn't find that" body="It may have been moved or removed, or the link is incomplete." action={<Link href="/app" className="cp-btn cp-btn--primary">Go home</Link>} />
    </div>
  );
}
