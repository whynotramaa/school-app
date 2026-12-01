"use client";

import { useMemo, useState } from "react";
import { Button, DataTable, EmptyState, SearchField, Select } from "@/campus";
import { ExportButton } from "@/components/kit/export-button";
import { FormDialog } from "@/components/kit/form-dialog";
import { assignSection, assignStudent, exportAssignments } from "../actions";

type Row = {
  studentId: string;
  name: string;
  admissionNo: string;
  sectionId: string;
  section: string;
  pickupStopId: string | null;
  dropStopId: string | null;
  pickup: string | null;
  drop: string | null;
  pickupRouteId: string | null;
  dropRouteId: string | null;
  pickupRoute: string | null;
  dropRoute: string | null;
};
type Option = { value: string; label: string };

export function AssignmentsClient({ rows, routes, stops, sections }: { rows: Row[]; routes: Option[]; stops: Option[]; sections: Option[] }) {
  const [query, setQuery] = useState("");
  const [routeId, setRouteId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [editing, setEditing] = useState<Row | null>(null);
  const [bulk, setBulk] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!q || r.name.toLowerCase().includes(q) || r.admissionNo.toLowerCase().includes(q)) &&
        (!sectionId || r.sectionId === sectionId) &&
        (!routeId || r.pickupRouteId === routeId || r.dropRouteId === routeId),
    );
  }, [rows, query, routeId, sectionId]);

  if (!stops.length) {
    return (
      <div className="cp-card">
        <EmptyState module="transport" title="Add stops before assigning students" body="Create a route and its stops first. Then each student gets a pickup stop and a drop stop." />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-4">
        <SearchField placeholder="Search students" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-64 flex-1" />
        <Select aria-label="Route" placeholder="All routes" value={routeId} onChange={(e) => setRouteId(e.target.value)} options={routes} />
        <Select aria-label="Class" placeholder="All classes" value={sectionId} onChange={(e) => setSectionId(e.target.value)} options={sections} />
        <Button variant="secondary" icon="users" onClick={() => setBulk(true)}>Assign a class</Button>
        <ExportButton action={() => exportAssignments(undefined)} filename="transport-assignments" />
      </div>
      <DataTable
        rows={filtered}
        rowKey="studentId"
        pageSize={25}
        onRowClick={(r: Row) => setEditing(r)}
        empty={<EmptyState module="transport" title="No students match" body="Change the route or class filter." />}
        columns={[
          { key: "name", label: "Student", sortable: true, render: (r: Row) => <span><span className="label1 block">{r.name}</span><span className="body3 text-ink-2">{r.section} · {r.admissionNo}</span></span> },
          { key: "pickup", label: "Pickup", render: (r: Row) => (r.pickup ? <span><span className="block">{r.pickup}</span><span className="body3 text-ink-2">{r.pickupRoute}</span></span> : <span className="text-ink-3">Not set</span>) },
          { key: "drop", label: "Drop", render: (r: Row) => (r.drop ? <span><span className="block">{r.drop}</span><span className="body3 text-ink-2">{r.dropRoute}</span></span> : <span className="text-ink-3">Not set</span>) },
        ]}
      />

      <FormDialog key={editing?.studentId ?? "none"} open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} title={editing ? `Stops for ${editing.name}` : "Stops"} submitLabel="Save stops" success="Stops saved" action={assignStudent}>
        {(errors) => (
          <>
            <input type="hidden" name="studentId" value={editing?.studentId ?? ""} />
            <Select name="pickupStopId" label="Pickup stop" placeholder="No pickup" defaultValue={editing?.pickupStopId ?? ""} options={stops} error={errors.pickupStopId} />
            <Select name="dropStopId" label="Drop stop" placeholder="No drop" defaultValue={editing?.dropStopId ?? ""} options={stops} error={errors.dropStopId} />
          </>
        )}
      </FormDialog>

      <FormDialog open={bulk} onOpenChange={setBulk} title="Assign a class" description="Applies to every active student in the class. A stop left empty keeps each student's current stop." submitLabel="Assign class" action={assignSection} success="Class assigned">
        {(errors) => (
          <>
            <Select name="sectionId" label="Class" placeholder="Choose a class" options={sections} error={errors.sectionId} required />
            <Select name="pickupStopId" label="Pickup stop" placeholder="Leave unchanged" options={stops} error={errors.pickupStopId} />
            <Select name="dropStopId" label="Drop stop" placeholder="Leave unchanged" options={stops} error={errors.dropStopId} />
          </>
        )}
      </FormDialog>
    </div>
  );
}
