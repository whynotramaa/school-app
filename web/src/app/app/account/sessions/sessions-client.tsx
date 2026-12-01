"use client";

import { Button, StatusPill } from "@/campus";
import { useAction } from "@/components/kit/use-action";
import { formatBsDateTime } from "@campus/core/time";
import { signOutOthers, signOutSession } from "./actions";

type Row = { id: string; device: string; ip: string; lastActive: string; current: boolean };

export function SessionsClient({ rows }: { rows: Row[] }) {
  const one = useAction(signOutSession, { success: "Session signed out." });
  const others = useAction(signOutOthers, { success: "Other sessions signed out." });
  const t = (at: string) => {
    const x = formatBsDateTime(at);
    return `${x.date}, ${x.time}`;
  };
  return (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-col gap-4">
        {rows.map((r) => (
          <li key={r.id} className="cp-card flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
            <div className="min-w-0">
              <p className="label1 flex items-center gap-3">
                {r.device}
                {r.current && <StatusPill status="approved">This device</StatusPill>}
              </p>
              <p className="body3 mt-1.5 text-ink-2">{r.ip} · Last active {t(r.lastActive)}</p>
            </div>
            {!r.current && (
              <Button variant="secondary" loading={one.pending} onClick={() => one.run({ id: r.id })}>Sign out</Button>
            )}
          </li>
        ))}
      </ul>
      {rows.length > 1 && (
        <div>
          <Button variant="danger" loading={others.pending} onClick={() => others.run({})}>Sign out other sessions</Button>
        </div>
      )}
    </div>
  );
}
