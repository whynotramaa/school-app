"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, EmptyState, FileDrop, Icon, IconButton } from "@/campus";
import { Confirm } from "@/components/kit/confirm";
import { Dialog } from "@/components/kit/dialog";
import { useAction } from "@/components/kit/use-action";
import { formatBs } from "@campus/core/bs";
import { removePhoto, uploadPhotos } from "../../actions";

type Photo = { key: string; name: string; url: string };

export function AlbumClient({ album, photos, canManage }: { album: { id: string; title: string; heldOn: string }; photos: Photo[]; canManage: boolean }) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const upload = useAction(uploadPhotos, { success: (r) => `${r.count} ${r.count === 1 ? "photo" : "photos"} added`, onSuccess: () => { setFiles([]); router.refresh(); } });
  const remove = useAction(removePhoto, { success: "Photo removed", onSuccess: () => { setOpen(null); router.refresh(); } });
  const current = open === null ? null : photos[open];

  return (
    <div className="flex flex-col gap-10">
      <div>
        <Link href="/app/notices/gallery" className="label2 mb-4 inline-flex items-center gap-1.5 text-ink-3 transition-colors hover:text-ink">
          <Icon name="chevron-left" size={16} />
          All albums
        </Link>
        <h2 className="title1">{album.title}</h2>
        <p className="body2 mt-2 text-ink-2">{formatBs(album.heldOn)} · {photos.length} {photos.length === 1 ? "photo" : "photos"}</p>
      </div>

      {canManage && (
        <div className="flex flex-col gap-4">
          <FileDrop
            label="Drop photos here"
            hint="JPG, PNG or WebP, up to 10 MB each"
            accept="image/jpeg,image/png,image/webp"
            multiple
            files={files.map((f) => ({ name: f.name, size: `${Math.round(f.size / 1024)} KB` }))}
            onFiles={(next) => setFiles([...files, ...next])}
            onRemove={(i) => setFiles(files.filter((_, j) => j !== i))}
          />
          {files.length > 0 && (
            <div>
              <Button icon="upload" loading={upload.pending} onClick={() => upload.run({ albumId: album.id, photos: files })}>
                Upload {files.length} {files.length === 1 ? "photo" : "photos"}
              </Button>
            </div>
          )}
        </div>
      )}

      {photos.length === 0 ? (
        <div className="cp-card"><EmptyState module="events" title="No photos yet" body={canManage ? "Add the first photos from this event above." : "Photos from this event will appear here."} /></div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((p, i) => (
            <li key={p.key}>
              <button type="button" onClick={() => setOpen(i)} className="block aspect-square w-full overflow-hidden rounded-xl bg-bg-secondary" aria-label={`Open ${p.name}`}>
                <img src={p.url} alt={p.name} loading="lazy" className="size-full object-cover transition-transform hover:scale-[1.03]" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={current !== null}
        onOpenChange={(next) => !next && setOpen(null)}
        title={current?.name ?? "Photo"}
        wide
        footer={
          current && (
            <>
              <IconButton icon="chevron-left" label="Previous photo" disabled={open === 0} onClick={() => setOpen(open! - 1)} />
              <IconButton icon="chevron-right" label="Next photo" disabled={open === photos.length - 1} onClick={() => setOpen(open! + 1)} />
              {canManage && (
                <Confirm
                  title="Remove this photo?"
                  body="It disappears from the album for everyone."
                  confirmLabel="Remove photo"
                  danger
                  onConfirm={() => remove.run({ albumId: album.id, key: current.key })}
                  trigger={(openConfirm) => <Button variant="danger" icon="trash" loading={remove.pending} onClick={openConfirm}>Remove</Button>}
                />
              )}
            </>
          )
        }
      >
        {current && <img src={current.url} alt={current.name} className="max-h-[65vh] w-full rounded-lg object-contain" />}
      </Dialog>
    </div>
  );
}
