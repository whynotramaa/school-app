import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/server/context";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getSession()) redirect("/app");
  const { new: isNew, next } = await searchParams;
  return <LoginForm isNew={isNew === "1"} next={typeof next === "string" && next.startsWith("/") ? next : "/app"} />;
}
