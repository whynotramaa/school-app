"use client";

import { useState } from "react";
import Link from "next/link";
import { Banner, Button, FileDrop, Icon, StatTile } from "@/campus";
import { useAction } from "@/components/kit/use-action";
import { importStudents, type ImportReport } from "./actions";

export function ImportClient({ sectionLabels }: { sectionLabels: string[] }) {
  const [file, setFile] = useState<File | null>(null);
  const [report, setReport] = useState<ImportReport | null>(null);
  const check = useAction(importStudents, { onSuccess: setReport });

  if (report?.imported) {
    return (
      <div className="cp-card flex flex-col items-center gap-3 p-10 text-center">
        <span className="cp-well cp-well--attendance size-14 rounded-2xl"><Icon name="check-circle" size={28} /></span>
        <h2 className="moment2">{report.imported} students imported</h2>
        <p className="body2 text-ink-2">Their guardians are linked, and siblings who share a phone number are connected.</p>
        <Link href="/app/students" className="cp-btn cp-btn--primary mt-3">See students</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <ol className="grid gap-3 sm:grid-cols-3">
        {[
          ["1", "Download the template", <a key="t" href="/api/templates/students" className="label2 text-brand-text hover:underline">campus-students-template.xlsx</a>],
          ["2", "Fill one row per student", "Use BS dates like 2072-05-14 and grade names exactly as in setup."],
          ["3", "Upload and check", "We check every row before saving anything."],
        ].map(([n, title, body]) => (
          <li key={String(n)} className="cp-card">
            <span className="cp-badge cp-num">{n}</span>
            <h3 className="title3 mt-3">{title}</h3>
            <div className="body3 mt-1 text-ink-2">{body}</div>
          </li>
        ))}
      </ol>

      <FileDrop
        label={file ? file.name : "Drop your Excel sheet here"}
        hint={file ? `${Math.round(file.size / 1024)} KB · choose another to replace it` : ".xlsx, up to 5,000 students"}
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onFiles={(files) => {
          setFile(files[0] ?? null);
          setReport(null);
        }}
      />

      {sectionLabels.length === 0 && <Banner tone="warning" title="No sections yet">Create grades and sections in setup first. Each row needs a grade and section that exist.</Banner>}

      {report && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <StatTile label="Rows found" value={report.total} />
            <StatTile label="Ready to import" value={report.valid} module="attendance" />
            <StatTile label="Rows to fix" value={new Set(report.errors.map((e) => e.line)).size} module="fees" />
          </div>
          {report.errors.length > 0 ? (
            <>
              <Banner tone="error" title="Nothing was imported">Fix these rows in your sheet and upload it again. Valid section names: {sectionLabels.slice(0, 6).join(", ")}{sectionLabels.length > 6 ? "…" : ""}</Banner>
              <div className="cp-table-wrap">
                <div className="cp-table-scroll max-h-[420px]">
                  <table className="cp-table">
                    <thead><tr><th style={{ width: 80 }}>Row</th><th style={{ width: 180 }}>Column</th><th>Problem</th></tr></thead>
                    <tbody>
                      {report.errors.map((e, i) => (
                        <tr key={i}><td className="cp-num">{e.line}</td><td>{e.column}</td><td className="text-error-text">{e.message}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <Banner tone="success" title="Every row checks out">Import now to create {report.valid} students with their guardians.</Banner>
          )}
        </>
      )}

      <div className="flex justify-end gap-2">
        {report && report.errors.length === 0 ? (
          <Button size="lg" loading={check.pending} onClick={() => file && check.run({ file, apply: true })}>Import {report.valid} students</Button>
        ) : (
          <Button size="lg" disabled={!file} loading={check.pending} onClick={() => file && check.run({ file, apply: false })}>Check sheet</Button>
        )}
      </div>
    </div>
  );
}
