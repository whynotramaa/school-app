"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, Button, Checkbox, Chip, DataTable, EmptyState, SearchField, Select, StatusPill, TextField } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { FormDialog } from "@/components/kit/form-dialog";
import { ROLES, roleOptions, type Role } from "@campus/core/roles";
import { GENDER_OPTIONS } from "@campus/core/students";
import { addStaff } from "./actions";

type Row = { id: string; name: string; email: string | null; phone: string | null; designation: string | null; status: "active" | "on_leave" | "left"; role: Role | null; access: "member" | "invited" | "none" };

const ACCESS = { member: ["approved", "Can sign in"], invited: ["pending", "Invited"], none: ["not-started", "No login"] } as const;

export function StaffClient({ rows, isOwner }: { rows: Row[]; isOwner: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [showLeft, setShowLeft] = useState(false);
  const [adding, setAdding] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => (showLeft ? r.status === "left" : r.status !== "left") && (!q || r.name.toLowerCase().includes(q) || r.designation?.toLowerCase().includes(q) || r.email?.includes(q)));
  }, [rows, query, showLeft]);

  const dialog = (
    <FormDialog open={adding} onOpenChange={setAdding} title="Add staff member" submitLabel="Add staff" action={addStaff} success="Staff member added" onDone={(r) => router.push(`/app/staff/${r.id}`)}>
      {(errors) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="name" label="Full name" error={errors.name} required autoFocus />
            <TextField name="designation" label="Designation" placeholder="Science teacher" error={errors.designation} />
          </div>
          <Select name="gender" label="Gender" placeholder="Not set" options={GENDER_OPTIONS} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="email" type="email" label="Email" icon="mail" placeholder="teacher@school.edu.np" error={errors.email} />
            <TextField name="phone" type="tel" label="Mobile" icon="phone" placeholder="98XXXXXXXX" error={errors.phone} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select name="role" label="Access" defaultValue="teacher" options={roleOptions(isOwner)} />
            <BsDateField name="joinedOn" label="Joined on" />
          </div>
          <Checkbox name="sendInvite" defaultChecked label="Email an invitation" description="They get a link to sign in with a one-time code." />
        </>
      )}
    </FormDialog>
  );

  if (rows.length <= 1) {
    return (
      <div className="cp-card">
        <EmptyState module="messages" title="Bring your team in" body="Add teachers and office staff. Invited people sign in with a code sent to their email." action={<Button icon="plus" onClick={() => setAdding(true)}>Add staff member</Button>} />
        {dialog}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <SearchField placeholder="Search staff" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-64 flex-1" />
        <Chip selected={showLeft} onClick={() => setShowLeft(!showLeft)}>Former staff</Chip>
        <Button icon="plus" onClick={() => setAdding(true)}>Add staff</Button>
      </div>
      <DataTable
        rows={filtered}
        pageSize={25}
        onRowClick={(r: Row) => router.push(`/app/staff/${r.id}`)}
        columns={[
          {
            key: "name",
            label: "Name",
            sortable: true,
            render: (r: Row) => (
              <span className="flex items-center gap-3">
                <Avatar name={r.name} size={32} status={r.status === "on_leave" ? "away" : undefined} />
                <span>
                  <span className="label1 block">{r.name}</span>
                  <span className="body3 text-ink-2">{r.designation ?? "—"}</span>
                </span>
              </span>
            ),
          },
          { key: "role", label: "Role", render: (r: Row) => (r.role ? ROLES[r.role] : <span className="text-ink-3">—</span>) },
          { key: "phone", label: "Contact", render: (r: Row) => <span><span className="block">{r.email ?? "—"}</span><span className="body3 cp-num text-ink-2">{r.phone}</span></span> },
          { key: "access", label: "Access", render: (r: Row) => <StatusPill status={ACCESS[r.access][0]}>{ACCESS[r.access][1]}</StatusPill> },
        ]}
      />
      {dialog}
    </div>
  );
}
