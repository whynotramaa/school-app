"use client";

import { useState } from "react";
import { Chip, SegmentedControl } from "@/campus";
import type { AudienceOptions } from "@/server/audience";

const KINDS = [
  { value: "school", label: "Whole school" },
  { value: "level", label: "Level" },
  { value: "grade", label: "Grade" },
  { value: "section", label: "Section" },
  { value: "route", label: "Bus route" },
  { value: "staff", label: "Staff" },
];

export function AudiencePicker({ options, defaultKind = "school", withStaff = true, error }: { options: AudienceOptions; defaultKind?: string; withStaff?: boolean; error?: string }) {
  const [kind, setKind] = useState(defaultKind);
  const [picked, setPicked] = useState<string[]>([]);
  const choices = kind in options ? options[kind as keyof AudienceOptions] : [];

  return (
    <div className="flex flex-col gap-3">
      <SegmentedControl label="Send to" value={kind} onChange={(next) => { setKind(next); setPicked([]); }} options={withStaff ? KINDS : KINDS.filter((k) => k.value !== "staff")} />
      <input type="hidden" name="audience.kind" value={kind} />
      {picked.map((id) => <input key={id} type="hidden" name="audience.ids" value={id} />)}
      {kind in options && (
        choices.length ? (
          <div className="flex flex-wrap gap-2">
            {choices.map((c) => (
              <Chip key={c.value} selected={picked.includes(c.value)} onClick={() => setPicked(picked.includes(c.value) ? picked.filter((x) => x !== c.value) : [...picked, c.value])}>
                {c.label}
              </Chip>
            ))}
          </div>
        ) : (
          <p className="body3 text-ink-2">Nothing to choose yet. Add these in setup first.</p>
        )
      )}
      {error && <p className="body3 text-error-text">{error}</p>}
    </div>
  );
}
