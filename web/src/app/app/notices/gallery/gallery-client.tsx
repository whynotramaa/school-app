"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, EmptyState, Icon, TextField } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { FormDialog } from "@/components/kit/form-dialog";
import { RowMenu } from "@/components/kit/row-menu";
import { formatBs } from "@campus/core/bs";
import { createAlbum, removeAlbum } from "../actions";

type Row = { id: string; title: string; heldOn: string; count: number; cover: string | null };

export function GalleryClient({ rows, canManage }: { rows: Row[]; canManage: boolean }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);

  const dialog = (
    <FormDialog open={creating} onOpenChange={setCreating} title="New album" submitLabel="Create album" success="Album created" action={createAlbum} onDone={(r) => router.push(`/app/notices/gallery/${r.id}`)}>
      {(errors) => (
        <>
          <TextField name="title" label="Event" placeholder="Annual sports day" error={errors.title} required autoFocus />
          <BsDateField name="heldOn" label="Held on" error={errors.heldOn} required />
        </>
      )}
    </FormDialog>
  );

  if (rows.length === 0) {
    return (
      <div className="cp-card">
        <EmptyState module="events" title="No albums yet" body="Create an album for each event and add photos. Only people signed in to your school can see them." action={canManage ? <Button icon="plus" onClick={() => setCreating(true)}>New album</Button> : undefined} />
        {dialog}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {canManage && (
        <div className="flex justify-end">
          <Button icon="plus" onClick={() => setCreating(true)}>New album</Button>
        </div>
      )}
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((a) => (
          <li key={a.id} className="cp-card relative flex flex-col gap-4 !p-4">
            <Link href={`/app/notices/gallery/${a.id}`} className="flex flex-col gap-4">
              <div className="grid aspect-[4/3] place-items-center overflow-hidden rounded-xl bg-bg-secondary text-ink-3">
                {a.cover ? <img src={a.cover} alt="" className="size-full object-cover" /> : <Icon name="image" size={32} />}
              </div>
              <div>
                <div className="label1">{a.title}</div>
                <div className="body3 mt-1 text-ink-2">{formatBs(a.heldOn)} · {a.count} {a.count === 1 ? "photo" : "photos"}</div>
              </div>
            </Link>
            {canManage && (
              <div className="absolute right-6 bottom-6">
                <RowMenu label={a.title} remove={{ action: removeAlbum, id: a.id, what: "Album" }} />
              </div>
            )}
          </li>
        ))}
      </ul>
      {dialog}
    </div>
  );
}
