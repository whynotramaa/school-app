"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Select, TextField } from "@/campus";
import { useAction } from "@/components/kit/use-action";
import { createSchool } from "./actions";

const toSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

export function OnboardingForm({ defaultName, currentBsYear }: { defaultName: string; currentBsYear: number }) {
  const router = useRouter();
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const { onSubmit, pending, errors } = useAction(createSchool, {
    onSuccess: () => {
      router.replace("/app?welcome=1");
      router.refresh();
    },
  });

  return (
    <form
      className="cp-card web p-8"
      onSubmit={onSubmit}
    >
      <h1 className="moment2">Let&apos;s set up your school</h1>
      <p className="body2 mt-3 text-ink-2">We&apos;ll create your grades from Nursery to Grade 12, NEB grading, leave types and a default bell schedule. You can change all of it later.</p>
      <div className="mt-10 flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField name="yourName" label="Your name" defaultValue={defaultName} autoComplete="name" error={errors.yourName} required />
          <TextField name="designation" label="Your role" placeholder="Principal" error={errors.designation} required />
        </div>
        <TextField
          name="schoolName"
          label="School name"
          placeholder="Lalitpur Valley Academy"
          error={errors.schoolName}
          required
          onChange={(e) => !slugTouched && setSlug(toSlug(e.target.value))}
        />
        <TextField
          name="slug"
          label="Web address"
          value={slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(toSlug(e.target.value));
          }}
          error={errors.slug}
          hint="Parents apply for admission at this address."
          suffix={<span className="body3 shrink-0 text-ink-3">.campus.app</span>}
          required
        />
        <Select
          name="bsYear"
          label="Current academic year"
          defaultValue={String(currentBsYear)}
          options={[currentBsYear - 1, currentBsYear, currentBsYear + 1].map((y) => ({ value: String(y), label: `BS ${y}` }))}
          error={errors.bsYear}
        />
      </div>
      <Button type="submit" size="lg" block loading={pending} className="mt-8">Create school</Button>
    </form>
  );
}
