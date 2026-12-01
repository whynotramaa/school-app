"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Chip, DataTable, Icon, ProgressBar, StatTile, StatusPill } from "@/campus";
import { useAction } from "@/components/kit/use-action";
import { formatBs } from "@campus/core/bs";
import type { noticeDetail } from "@/server/notices";
import { acknowledgeNotice, checkIn, remindUnopened } from "../actions";

type Notice = NonNullable<Awaited<ReturnType<typeof noticeDetail>>>;
type Person = Notice["people"][number];

export function NoticeDetailClient({ notice, canManage }: { notice: Notice; canManage: boolean }) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "opened" | "never">("all");
  const remind = useAction(remindUnopened, { success: (r) => `Reminder queued for ${r.sent} ${r.sent === 1 ? "person" : "people"}`, onSuccess: () => router.refresh() });
  const ack = useAction(acknowledgeNotice, { success: "Acknowledged", onSuccess: () => router.refresh() });
  const mark = useAction(checkIn, { success: "Check-in recorded", onSuccess: () => router.refresh() });

  const opened = notice.people.filter((p) => p.openedAt).length;
  const guardians = notice.people.filter((p) => p.kind === "guardian");
  const safe = guardians.filter((p) => p.checkIn === "safe").length;
  const pickedUp = guardians.filter((p) => p.checkIn === "picked_up").length;
  const rows = useMemo(() => notice.people.filter((p) => (filter === "opened" ? p.openedAt : filter === "never" ? !p.openedAt : true)), [notice.people, filter]);
  const never = notice.people.length - opened;

  return (
    <div className="flex flex-col gap-10">
      <div>
        <Link href="/app/notices" className="label2 mb-4 inline-flex items-center gap-1.5 text-ink-3 transition-colors hover:text-ink">
          <Icon name="chevron-left" size={16} />
          All circulars
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="title1">{notice.title}</h2>
          {notice.emergency && <StatusPill status="overdue">Emergency</StatusPill>}
          {notice.scheduled && <StatusPill status="waiting">Scheduled</StatusPill>}
        </div>
        <p className="body2 mt-2 text-ink-2">
          {notice.label} · {notice.scheduled ? "Goes out" : "Published"} {formatBs(notice.publishedAt.slice(0, 10))}
        </p>
        <div className="cp-card mt-6 whitespace-pre-wrap body1">{notice.body}</div>
        {notice.needsAck && !notice.acknowledgedByMe && (
          <div className="mt-4">
            <Button icon="check-circle" loading={ack.pending} onClick={() => ack.run({ id: notice.id })}>Acknowledge</Button>
          </div>
        )}
      </div>

      {notice.emergency && (
        <section>
          <h3 className="title2 mb-5">Check-in</h3>
          <div className="grid gap-5 sm:grid-cols-3">
            <StatTile label="Safe" value={safe} module="attendance" />
            <StatTile label="Picked up" value={pickedUp} module="transport" />
            <StatTile label="No response" value={guardians.length - safe - pickedUp} module="fees" />
          </div>
        </section>
      )}

      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <h3 className="title2">Read receipts</h3>
            <p className="body2 mt-1 text-ink-2">{opened} of {notice.people.length} opened this notice in the app.</p>
          </div>
          {canManage && never > 0 && !notice.scheduled && (
            <Button variant="secondary" icon="send" loading={remind.pending} onClick={() => remind.run({ id: notice.id })}>Remind unopened</Button>
          )}
        </div>
        <div className="mb-6 max-w-xl"><ProgressBar value={notice.people.length ? (opened / notice.people.length) * 100 : 0} /></div>
        <div className="mb-5 flex flex-wrap gap-2">
          <Chip selected={filter === "all"} count={notice.people.length} onClick={() => setFilter("all")}>Everyone</Chip>
          <Chip selected={filter === "opened"} count={opened} onClick={() => setFilter("opened")}>Opened</Chip>
          <Chip selected={filter === "never"} count={never} onClick={() => setFilter("never")}>Never opened</Chip>
        </div>
        <DataTable
          rows={rows}
          rowKey="key"
          pageSize={25}
          columns={[
            { key: "name", label: "Name", sortable: true, render: (p: Person) => <span><span className="label1 block">{p.name}</span><span className="body3 text-ink-2">{p.detail || (p.kind === "staff" ? "Staff" : "")}</span></span> },
            { key: "kind", label: "Role", render: (p: Person) => (p.kind === "staff" ? "Staff" : "Guardian") },
            {
              key: "openedAt",
              label: "Opened",
              render: (p: Person) =>
                p.openedAt ? (
                  <span className="flex flex-wrap items-center gap-2">
                    {formatBs(p.openedAt.slice(0, 10))}
                    {notice.needsAck && p.acknowledged && <StatusPill status="approved">Acknowledged</StatusPill>}
                  </span>
                ) : p.hasLogin ? (
                  <StatusPill status="due">Never opened</StatusPill>
                ) : (
                  <span className="text-ink-3">No app login</span>
                ),
            },
            ...(notice.emergency
              ? [
                  {
                    key: "checkIn",
                    label: "Check-in",
                    render: (p: Person) =>
                      p.kind === "staff" ? null : p.checkIn ? (
                        <StatusPill status="approved">{p.checkIn === "safe" ? "Safe" : "Picked up"}</StatusPill>
                      ) : canManage && p.guardianId ? (
                        <span className="flex gap-2">
                          <Button size="sm" variant="secondary" loading={mark.pending} onClick={() => mark.run({ id: notice.id, response: "safe", guardianId: p.guardianId! })}>Mark safe</Button>
                          <Button size="sm" variant="secondary" loading={mark.pending} onClick={() => mark.run({ id: notice.id, response: "picked_up", guardianId: p.guardianId! })}>Mark picked up</Button>
                        </span>
                      ) : (
                        <span className="text-ink-3">No response</span>
                      ),
                  },
                ]
              : []),
          ]}
        />
      </section>
    </div>
  );
}
