"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, DataTable, EmptyState, SearchField, SegmentedControl, Select, StatusPill, Tag } from "@/campus";
import { FormDialog } from "@/components/kit/form-dialog";
import { ExportButton } from "@/components/kit/export-button";
import { RowMenu } from "@/components/kit/row-menu";
import { useAction } from "@/components/kit/use-action";
import { STAGES, STAGE_LABEL, STAGE_PILL, type Stage } from "@campus/core/admissions";
import { addApplication, exportApplications, moveStage } from "../../actions";
import { ApplicantFields, ApplicantGuardianFields, type Option } from "../../application-fields";

type Row = {
  id: string;
  number: number;
  stage: Stage;
  studentName: string;
  gradeId: string | null;
  gradeName: string | null;
  streamId: string | null;
  streamName: string | null;
  guardianName: string;
  guardianPhone: string;
  testOn: string | null;
  testScore: number | null;
  scholarship: boolean;
};

const detail = (cycleId: string, id: string) => `/app/admissions/${cycleId}/applications/${id}`;
const place = (r: Row) => [r.gradeName, r.streamName].filter(Boolean).join(" · ") || "No grade yet";

export function PipelineClient({ cycleId, rows: fetched, grades, streams }: { cycleId: string; rows: Row[]; grades: Option[]; streams: Option[] }) {
  const router = useRouter();
  const [moved, setMoved] = useState<Record<string, Stage>>({});
  const [over, setOver] = useState<Stage | null>(null);
  const move = useAction(moveStage, { success: "Stage updated", onError: () => setMoved({}) });
  useEffect(() => setMoved({}), [fetched]);
  const rows = useMemo(() => fetched.map((r) => (moved[r.id] ? { ...r, stage: moved[r.id] } : r)), [fetched, moved]);
  function drop(stage: Stage, id: string) {
    setOver(null);
    const row = rows.find((r) => r.id === id);
    if (!row || row.stage === stage || row.stage === "admitted" || stage === "admitted") return;
    setMoved((m) => ({ ...m, [id]: stage }));
    move.run({ id, stage });
  }
  const [view, setView] = useState("board");
  const [query, setQuery] = useState("");
  const [gradeId, setGradeId] = useState("");
  const [stage, setStage] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "n" && !(e.target instanceof HTMLElement && e.target.closest("input, textarea, select")) && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setAdding(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!gradeId || r.gradeId === gradeId) &&
        (!stage || r.stage === stage) &&
        (!q || r.studentName.toLowerCase().includes(q) || r.guardianName.toLowerCase().includes(q) || r.guardianPhone.includes(q) || String(r.number) === q),
    );
  }, [rows, query, gradeId, stage]);

  const dialog = adding && <AddDialog cycleId={cycleId} grades={grades} streams={streams} onOpenChange={setAdding} />;

  if (rows.length === 0) {
    return (
      <div className="cp-card">
        <EmptyState
          module="academics"
          title="No applications yet"
          body="Applications from the public form appear here. You can also add an enquiry or application taken at the front desk."
          action={<Button icon="plus" onClick={() => setAdding(true)}>Add application</Button>}
        />
        {dialog}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <SearchField placeholder="Search name, guardian or phone" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-64 flex-1" />
        <Select aria-label="Grade" value={gradeId} onChange={(e) => setGradeId(e.target.value)} placeholder="All grades" options={grades} className="w-40" />
        {view === "table" && (
          <Select aria-label="Stage" value={stage} onChange={(e) => setStage(e.target.value)} placeholder="All stages" options={STAGES.map((s) => ({ value: s, label: STAGE_LABEL[s] }))} className="w-44" />
        )}
        <SegmentedControl options={[{ value: "board", label: "Board" }, { value: "table", label: "Table" }]} value={view} onChange={setView} />
        <ExportButton action={() => exportApplications({ cycleId })} filename="applications" />
        <Button icon="plus" onClick={() => setAdding(true)}>Add application</Button>
      </div>
      {view === "board" ? (
        <div className="-mx-5 overflow-x-auto px-5 pb-4 sm:-mx-8 sm:px-8">
          <div className="flex min-w-max gap-5">
            {STAGES.map((s) => {
              const items = filtered.filter((r) => r.stage === s);
              return (
                <section
                  key={s}
                  onDragOver={(e) => {
                    if (s === "admitted") return;
                    e.preventDefault();
                    setOver(s);
                  }}
                  onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    drop(s, e.dataTransfer.getData("text/plain"));
                  }}
                  className={`flex w-72 shrink-0 flex-col gap-4 rounded-2xl bg-bg-secondary p-4 outline-2 -outline-offset-2 transition-[outline-color] ${over === s ? "outline-brand" : "outline-transparent"}`}
                >
                  <header className="flex items-center justify-between px-1">
                    <h2 className="label1">{STAGE_LABEL[s]}</h2>
                    <span className="label2 cp-num text-ink-3">{items.length}</span>
                  </header>
                  {items.map((r) => <ApplicationCard key={r.id} row={r} cycleId={cycleId} />)}
                  {items.length === 0 && <p className="body3 px-1 py-4 text-center text-ink-3">Nothing here</p>}
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        <DataTable
          rows={filtered}
          pageSize={25}
          defaultSort={{ key: "number", dir: "desc" }}
          onRowClick={(r: Row) => router.push(detail(cycleId, r.id))}
          empty="No applications match these filters."
          columns={[
            { key: "number", label: "No.", sortable: true, width: 80 },
            { key: "studentName", label: "Applicant", sortable: true, render: (r: Row) => <span className="label1">{r.studentName}</span> },
            { key: "gradeName", label: "Grade or stream", render: (r: Row) => place(r) },
            {
              key: "guardianName",
              label: "Guardian",
              render: (r: Row) => (
                <span>
                  <span className="block">{r.guardianName}</span>
                  <span className="body3 cp-num text-ink-2">{r.guardianPhone}</span>
                </span>
              ),
            },
            { key: "testScore", label: "Score", sortable: true, align: "right", render: (r: Row) => r.testScore ?? <span className="text-ink-3">–</span> },
            { key: "stage", label: "Stage", render: (r: Row) => <StatusPill status={STAGE_PILL[r.stage]}>{STAGE_LABEL[r.stage]}</StatusPill> },
          ]}
        />
      )}
      {dialog}
    </div>
  );
}

function ApplicationCard({ row, cycleId }: { row: Row; cycleId: string }) {
  const router = useRouter();
  const { run } = useAction(moveStage, { success: "Stage updated" });
  const targets = STAGES.filter((s) => s !== row.stage && s !== "admitted");
  return (
    <article
      draggable={row.stage !== "admitted"}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", row.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      className={`cp-card p-5 transition-colors hover:bg-hover ${row.stage === "admitted" ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"}`}
      onClick={() => router.push(detail(cycleId, row.id))}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="label1 truncate">{row.studentName}</h3>
          <p className="body3 mt-1 text-ink-3">#{row.number} · {place(row)}</p>
        </div>
        {row.stage !== "admitted" && (
          <RowMenu label={row.studentName} extra={targets.map((s) => ({ label: `Move to ${STAGE_LABEL[s].toLowerCase()}`, icon: "arrow-right", onSelect: () => run({ id: row.id, stage: s }) }))} />
        )}
      </div>
      {(row.testScore !== null || row.scholarship) && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {row.testScore !== null && <span className="label2 cp-num">Score {row.testScore}</span>}
          {row.scholarship && <Tag icon="award">Scholarship</Tag>}
        </div>
      )}
    </article>
  );
}

function AddDialog({ cycleId, grades, streams, onOpenChange }: { cycleId: string; grades: Option[]; streams: Option[]; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  return (
    <FormDialog open onOpenChange={onOpenChange} title="Add application" submitLabel="Add application" success="Application added" action={addApplication} onDone={(r) => router.push(detail(cycleId, r.id))} wide>
      {(errors) => (
        <>
          <input type="hidden" name="cycleId" value={cycleId} />
          <Select name="stage" label="Add as" defaultValue="applied" options={[{ value: "enquiry", label: "Enquiry" }, { value: "applied", label: "Applied" }]} />
          <ApplicantFields grades={grades} streams={streams} errors={errors} />
          <ApplicantGuardianFields errors={errors} />
        </>
      )}
    </FormDialog>
  );
}
