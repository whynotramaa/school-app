"use client";

import { useId, useState } from "react";
import { Popover } from "radix-ui";
import { Icon, IconButton } from "@/campus";
import { BS_MONTHS, BS_YEAR_RANGE, adToBs, bsToAd, daysInBsMonth, formatAd, formatBs, todayIso, weekday } from "@campus/core/bs";

type FieldShell = { label?: React.ReactNode; hint?: React.ReactNode; error?: string; className?: string };

function Shell({ id, label, hint, error, className, children }: FieldShell & { id: string; children: React.ReactNode }) {
  const msg = error || hint;
  return (
    <div className={`cp-field ${error ? "is-error" : ""} ${className ?? ""}`}>
      {label && <label className="cp-field__label" htmlFor={id}>{label}</label>}
      {children}
      {msg && (
        <div className="cp-field__msg" id={`${id}m`}>
          {error && <Icon name="alert" size={16} />}
          {msg}
        </div>
      )}
    </div>
  );
}

export function TextArea({ label, hint, error, className, ...rest }: FieldShell & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className}>
      <div className="cp-field__box cp-field__area">
        <textarea id={id} className="cp-field__input min-h-20 resize-y py-0" aria-invalid={!!error || undefined} {...rest} />
      </div>
    </Shell>
  );
}

const WEEK = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function BsDateField({ label, hint, error, className, name, defaultValue, required, onChange }: FieldShell & {
  name: string;
  defaultValue?: string | null;
  required?: boolean;
  onChange?: (iso: string) => void;
}) {
  const id = useId();
  const [value, setValue] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);
  const initial = adToBs(value || todayIso());
  const [view, setView] = useState({ year: initial.year, month: initial.month });
  const selected = value ? adToBs(value) : null;
  const today = adToBs(todayIso());

  const days = daysInBsMonth(view.year, view.month);
  const lead = weekday(bsToAd({ year: view.year, month: view.month, day: 1 }));

  function shift(delta: number) {
    const index = view.year * 12 + view.month - 1 + delta;
    const year = Math.floor(index / 12);
    if (year < BS_YEAR_RANGE[0] || year > BS_YEAR_RANGE[1]) return;
    setView({ year, month: (index % 12) + 1 });
  }

  function choose(iso: string) {
    const bs = adToBs(iso);
    setView({ year: bs.year, month: bs.month });
    setValue(iso);
    onChange?.(iso);
    setOpen(false);
  }

  return (
    <Shell id={id} label={label} hint={hint ?? (value ? `${formatAd(value)} AD` : undefined)} error={error} className={className}>
      <input type="hidden" name={name} value={value} required={required} />
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button id={id} type="button" className="cp-field__box w-full text-left" aria-invalid={!!error || undefined}>
            <Icon name="calendar" size={18} />
            <span className={`cp-field__input flex items-center ${value ? "" : "text-ink-3"}`}>{value ? formatBs(value) : "Pick a date"}</span>
            <Icon name="chevron-down" size={16} />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content className="pop cp-root w-[308px] p-4" align="start" sideOffset={6}>
            <div className="mb-4 flex items-center justify-between">
              <IconButton icon="chevron-left" label="Previous month" size="sm" onClick={() => shift(-1)} />
              <span className="title3">{BS_MONTHS[view.month - 1]} {view.year}</span>
              <IconButton icon="chevron-right" label="Next month" size="sm" onClick={() => shift(1)} />
            </div>
            <div className="grid grid-cols-7 gap-0.5 text-center">
              {WEEK.map((d) => <span key={d} className="label3 py-1 text-ink-3">{d}</span>)}
              {Array.from({ length: lead }, (_, i) => <span key={`l${i}`} />)}
              {Array.from({ length: days }, (_, i) => {
                const day = i + 1;
                const isSelected = selected?.year === view.year && selected.month === view.month && selected.day === day;
                const isToday = today.year === view.year && today.month === view.month && today.day === day;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => choose(bsToAd({ year: view.year, month: view.month, day }))}
                    className={`cp-num grid h-9 place-items-center rounded-full text-sm transition-colors ${isSelected ? "bg-brand font-semibold text-[var(--on-brand)]" : isToday ? "font-semibold text-brand-text ring-1 ring-line-2" : "hover:bg-hover"}`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex justify-between border-t border-line pt-3">
              <button type="button" className="label2 rounded-md px-2 py-1 text-brand-text hover:bg-hover" onClick={() => choose(todayIso())}>Today</button>
              {value && !required && <button type="button" className="label2 rounded-md px-2 py-1 text-ink-2 hover:bg-hover" onClick={() => { setValue(""); setOpen(false); }}>Clear</button>}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </Shell>
  );
}
