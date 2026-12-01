"use client";

import { useState } from "react";
import { Banner, Button, TextField } from "@/campus";
import { useAction } from "@/components/kit/use-action";
import { saveProfile } from "./actions";

type Profile = {
  tagline?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  panNo?: string | null;
  establishedBs?: number | null;
  brandColor: string;
};

function Group({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-12 gap-y-6 border-b border-line py-10 first:pt-2 last:border-b-0 lg:grid-cols-[260px_minmax(0,1fr)]">
      <div className="lg:pt-1">
        <h2 className="title2">{title}</h2>
        <p className="body2 mt-2 max-w-sm text-ink-2">{description}</p>
      </div>
      <div className="cp-card flex flex-col gap-6 p-6 sm:p-8">{children}</div>
    </section>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-6 sm:grid-cols-2 sm:gap-5">{children}</div>;
}

export function ProfileForm({ canEdit, name, profile, logoUrl, signatureUrl }: { canEdit: boolean; name: string; profile: Profile; logoUrl: string | null; signatureUrl: string | null }) {
  const { onSubmit, pending, errors } = useAction(saveProfile, { success: "School profile saved" });
  const [color, setColor] = useState(profile.brandColor);
  const [logoPreview, setLogoPreview] = useState(logoUrl);

  return (
    <form onSubmit={onSubmit} className="flex flex-col">
      {!canEdit && (
        <div className="mb-8">
          <Banner tone="info">Only the owner or principal can change the school profile.</Banner>
        </div>
      )}
      <fieldset disabled={!canEdit} className="min-w-0">
        <Group title="Identity" description="How your school appears in the parent app, on receipts and on report cards.">
          <div className="flex flex-wrap items-center gap-5">
            <label className="group relative grid size-20 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-2xl border border-line bg-bg-secondary">
              {logoPreview ? <img src={logoPreview} alt="School logo" className="size-full object-contain" /> : <span className="serif text-3xl text-ink-3">{name[0]}</span>}
              <input
                type="file"
                name="logo"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setLogoPreview(URL.createObjectURL(file));
                }}
              />
            </label>
            <div className="min-w-0 flex-1 basis-48">
              <p className="label1">School logo</p>
              <p className="body3 mt-1.5 text-ink-2">Square PNG or JPG, at least 256px. Click the tile to upload.</p>
            </div>
          </div>
          <TextField name="name" label="School name" placeholder="Sunrise Secondary School" defaultValue={name} error={errors.name} required />
          <TextField name="tagline" label="Motto or tagline" placeholder="Learning for life" defaultValue={profile.tagline ?? ""} error={errors.tagline} />
          <Row>
            <TextField name="establishedBs" label="Established (BS)" placeholder="2045" inputMode="numeric" defaultValue={profile.establishedBs ?? ""} error={errors.establishedBs} />
            <TextField name="panNo" label="PAN number" placeholder="301234567" defaultValue={profile.panNo ?? ""} error={errors.panNo} />
          </Row>
        </Group>

        <Group title="Contact" description="Printed on receipts and shown to guardians who need to reach the office.">
          <TextField name="address" label="Address" placeholder="Ward 4, Jawalakhel, Lalitpur" defaultValue={profile.address ?? ""} error={errors.address} icon="pin" />
          <Row>
            <TextField name="phone" label="Phone" type="tel" placeholder="01-5550123" defaultValue={profile.phone ?? ""} error={errors.phone} icon="phone" />
            <TextField name="email" label="Email" type="email" placeholder="office@school.edu.np" defaultValue={profile.email ?? ""} error={errors.email} icon="mail" />
          </Row>
          <TextField name="website" label="Website" placeholder="https://school.edu.np" defaultValue={profile.website ?? ""} error={errors.website} icon="link" />
        </Group>

        <Group title="Brand and signature" description="Accents for the parent app and the signature printed on report cards and certificates.">
          <div className="cp-field">
            <label className="cp-field__label" htmlFor="brandColor">Brand colour</label>
            <div className="flex items-center gap-3">
              <input id="brandColor" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-12 shrink-0 cursor-pointer rounded-[var(--radius-sm)] border border-line-2 bg-transparent p-1" />
              <TextField name="brandColor" value={color} onChange={(e) => setColor(e.target.value)} error={errors.brandColor} placeholder="#349dff" className="w-36" aria-label="Brand colour hex" />
            </div>
            <p className="cp-field__msg">Used for the parent app header and report card accents.</p>
          </div>
          <div className="cp-field">
            <label className="cp-field__label" htmlFor="signature">Principal&apos;s signature</label>
            <div className="flex flex-wrap items-center gap-4">
              {signatureUrl && <img src={signatureUrl} alt="Current signature" className="h-12 rounded-md border border-line bg-white px-2" />}
              <input id="signature" type="file" name="signature" accept="image/png,image/jpeg,image/webp" className="body3 min-w-0 text-ink-2 file:mr-3 file:h-9 file:cursor-pointer file:rounded-full file:border file:border-line-2 file:bg-transparent file:px-4 file:text-[13px] file:font-medium file:text-ink" />
            </div>
            <p className="cp-field__msg">A clear PNG on a white background.</p>
          </div>
        </Group>
      </fieldset>
      {canEdit && (
        <div className="mt-2 flex items-center justify-end gap-4 border-t border-line pt-8 pb-4">
          <p className="body3 mr-auto hidden text-ink-3 sm:block">Changes apply everywhere the profile appears.</p>
          <Button type="submit" loading={pending}>Save profile</Button>
        </div>
      )}
    </form>
  );
}
