import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireSchool } from "@/server/context";
import { loadProfile } from "./data";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "School profile" };

export default async function ProfilePage() {
  const ctx = await requireSchool();
  return (
    <PageBody>
      <div className="mx-auto max-w-5xl">
        <ProfileForm {...await loadProfile(ctx)} />
      </div>
    </PageBody>
  );
}
