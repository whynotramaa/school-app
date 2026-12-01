"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, DataTable, EmptyState, Select, StatusPill } from "@/campus";
import { ExportButton } from "@/components/kit/export-button";
import { STAGE_LABEL, STAGE_PILL, rankMerit, type Stage } from "@campus/core/admissions";
import { exportMerit } from "../../../actions";

type Row = {
  id: string;
  number: number;
  studentName: string;
  gradeId: string | null;
  gradeName: string | null;
  streamId: string | null;
  streamName: string | null;
  testScore: number | null;
  scholarship: boolean;
  stage: Stage;
};

type Option = { value: string; label: string };
type Ranked = Row & { testScore: number; rank: number };

export function MeritClient({ cycleId, scholarshipSeats, rows, grades, streams }: { cycleId: string; scholarshipSeats: number; rows: Row[]; grades: Option[]; streams: Option[] }) {
  const router = useRouter();
  const [gradeId, setGradeId] = useState("");
  const [streamId, setStreamId] = useState("");

  const ranked = useMemo(() => rankMerit(rows.filter((r) => (!gradeId || r.gradeId === gradeId) && (!streamId || r.streamId === streamId))), [rows, gradeId, streamId]);

  if (!rows.some((r) => r.testScore !== null)) {
    return (
      <div className="cp-card">
        <EmptyState module="exams" title="No test scores yet" body="Enter entrance test scores on each application. The merit list ranks them from highest to lowest." />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Select aria-label="Grade" value={gradeId} onChange={(e) => setGradeId(e.target.value)} placeholder="All grades" options={grades} className="w-44" />
        <Select aria-label="Stream" value={streamId} onChange={(e) => setStreamId(e.target.value)} placeholder="All streams" options={streams} className="w-44" />
        <p className="body3 ml-auto text-ink-2">{scholarshipSeats} scholarship {scholarshipSeats === 1 ? "seat" : "seats"} in this cycle</p>
        <ExportButton action={() => exportMerit({ cycleId, gradeId, streamId })} filename="merit-list" />
      </div>
      <DataTable
        rows={ranked}
        pageSize={25}
        onRowClick={(r: Ranked) => router.push(`/app/admissions/${cycleId}/applications/${r.id}`)}
        empty="No scored applications match these filters."
        columns={[
          {
            key: "rank",
            label: "Rank",
            width: 140,
            render: (r: Ranked) => (
              <span className="flex items-center gap-3">
                <span className="label1 cp-num">{r.rank}</span>
                {r.rank <= scholarshipSeats && <Badge tone="brand">Seat</Badge>}
              </span>
            ),
          },
          {
            key: "studentName",
            label: "Applicant",
            render: (r: Ranked) => (
              <span>
                <span className="label1 block">{r.studentName}</span>
                <span className="body3 mt-0.5 block text-ink-3">#{r.number}</span>
              </span>
            ),
          },
          { key: "gradeName", label: "Grade or stream", render: (r: Ranked) => [r.gradeName, r.streamName].filter(Boolean).join(" · ") || "–" },
          { key: "testScore", label: "Score", align: "right", render: (r: Ranked) => <span className="cp-num">{r.testScore}</span> },
          { key: "scholarship", label: "Scholarship", render: (r: Ranked) => (r.scholarship ? <StatusPill status="approved">Awarded</StatusPill> : <span className="text-ink-3">–</span>) },
          { key: "stage", label: "Stage", render: (r: Ranked) => <StatusPill status={STAGE_PILL[r.stage]}>{STAGE_LABEL[r.stage]}</StatusPill> },
        ]}
      />
    </div>
  );
}
