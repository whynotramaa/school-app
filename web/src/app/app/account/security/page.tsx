import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Two-step login" };

export default async function SecurityPage() {
  redirect("/app");
}
