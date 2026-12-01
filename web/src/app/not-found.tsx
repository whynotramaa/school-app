import Link from "next/link";
import { EmptyState } from "@/campus";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-6">
      <EmptyState module="academics" title="Page not found" body="Check the address, or head back to the start." action={<Link href="/" className="cp-btn cp-btn--primary">Go to Campus</Link>} />
    </div>
  );
}
