"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, DataTable, EmptyState } from "@/campus";
import { RowMenu } from "@/components/kit/row-menu";
import { useNewShortcut } from "@/components/kit/use-new-shortcut";
import { formatPaisa } from "@campus/core/money";
import { removeRoute } from "../actions";
import { RouteDialog, type RouteValues } from "./route-dialog";

type Row = RouteValues & { stops: number; students: number; bus: string | null };

export function RoutesClient({ rows, buses }: { rows: Row[]; buses: { value: string; label: string }[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const openNew = useCallback(() => setEditing("new"), []);
  useNewShortcut(openNew);

  const dialog = <RouteDialog editing={editing} onClose={() => setEditing(null)} buses={buses} onSaved={(id) => !editing || editing === "new" ? router.push(`/app/transport/routes/${id}`) : router.refresh()} />;

  if (!rows.length) {
    return (
      <div className="cp-card">
        <EmptyState module="transport" title="Create your first route" body="A route has a bus, a monthly fee and ordered stops. Students are assigned to stops afterwards." action={<Button icon="plus" onClick={openNew}>Add route</Button>} />
        {dialog}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <Button icon="plus" onClick={openNew}>Add route</Button>
      </div>
      <DataTable
        rows={rows}
        pageSize={25}
        onRowClick={(r: Row) => router.push(`/app/transport/routes/${r.id}`)}
        columns={[
          { key: "name", label: "Route", sortable: true, render: (r: Row) => <span className="label1">{r.name}</span> },
          { key: "bus", label: "Bus", render: (r: Row) => r.bus ?? <span className="text-ink-3">No bus</span> },
          { key: "stops", label: "Stops", sortable: true, render: (r: Row) => <span className="cp-num">{r.stops}</span> },
          { key: "students", label: "Students", sortable: true, render: (r: Row) => <span className="cp-num">{r.students}</span> },
          { key: "monthlyFee", label: "Monthly fee", sortable: true, align: "right", render: (r: Row) => <span className="cp-num">{formatPaisa(r.monthlyFee)}</span> },
          { key: "actions", label: "", align: "right", width: 56, render: (r: Row) => <RowMenu label={r.name} onEdit={() => setEditing(r)} remove={{ action: removeRoute, id: r.id, what: "Route" }} /> },
        ]}
      />
      {dialog}
    </div>
  );
}
