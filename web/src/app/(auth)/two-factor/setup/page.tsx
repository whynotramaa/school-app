import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Set up two-step login" };

export default async function SetupPage() {
  redirect("/app");
}
