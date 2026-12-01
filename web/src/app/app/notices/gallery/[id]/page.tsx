import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireSchool } from "@/server/context";
import { loadAlbum } from "../../data";
import { AlbumClient } from "./album-client";

export const metadata: Metadata = { title: "Album" };

export default async function AlbumPage({ params }: PageProps<"/app/notices/gallery/[id]">) {
  const ctx = await requireSchool();
  return (
    <PageBody>
      <AlbumClient {...await loadAlbum(ctx, (await params).id)} />
    </PageBody>
  );
}
