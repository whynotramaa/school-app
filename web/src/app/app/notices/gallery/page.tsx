import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireSchool } from "@/server/context";
import { loadGallery } from "../data";
import { GalleryClient } from "./gallery-client";

export const metadata: Metadata = { title: "Gallery" };

export default async function GalleryPage() {
  const ctx = await requireSchool();
  return (
    <PageBody>
      <GalleryClient {...await loadGallery(ctx)} />
    </PageBody>
  );
}
