"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Checkbox, EmptyState } from "@/campus";
import { formatMark } from "@campus/core/grading";
import { saveMark } from "../../../../actions";

type Row = { studentId: string; rollNo: number | null; name: string; theory: number | null; practical: number | null; absent: boolean };
type Cell = { theory: string; practical: string; absent: boolean };
type State = "idle" | "saving" | "saved" | "error";

export function MarksGrid({ examSubjectId, theoryFull, practicalFull, readOnly, rows, back }: { examSubjectId: string; theoryFull: number; practicalFull: number; readOnly: boolean; rows: Row[]; back: string }) {
  const toCell = (r: Row): Cell => ({ theory: formatMark(r.theory), practical: formatMark(r.practical), absent: r.absent });
  const [cells, setCells] = useState(() => rows.map(toCell));
  const [states, setStates] = useState<State[]>(() => rows.map(() => "idle"));
  const [problems, setProblems] = useState<Record<string, string>>({});
  const committed = useRef(rows.map(toCell));
  const inputs = useRef(new Map<string, HTMLInputElement>());
  const columns = practicalFull > 0 ? (["theory", "practical"] as const) : (["theory"] as const);
  const full = { theory: theoryFull, practical: practicalFull };

  if (rows.length === 0) {
    return <div className="cp-card"><EmptyState module="exams" title="No students in this section" body="Students appear here once they are enrolled in the section for this year." action={<Link href={back} className="cp-btn cp-btn--secondary">Back to marks entry</Link>} /></div>;
  }

  const setState = (i: number, s: State) => setStates((prev) => prev.map((v, j) => (j === i ? s : v)));
  const entered = cells.filter((c) => c.absent || c.theory !== "" || c.practical !== "").length;

  async function commit(i: number, next: Cell) {
    const prev = committed.current[i];
    if (prev.theory === next.theory && prev.practical === next.practical && prev.absent === next.absent) return;
    const parsed = { theory: next.theory === "" ? null : Number(next.theory), practical: next.practical === "" ? null : Number(next.practical) };
    for (const col of columns) {
      const v = parsed[col];
      const key = `${i}-${col}`;
      if (!next.absent && v != null && (Number.isNaN(v) || v < 0 || v > full[col])) {
        setProblems((p) => ({ ...p, [key]: `0 to ${full[col]}` }));
        return;
      }
      setProblems((p) => {
        const { [key]: _, ...rest } = p;
        return rest;
      });
    }
    setState(i, "saving");
    const result = await saveMark({ examSubjectId, studentId: rows[i].studentId, theory: next.absent ? null : parsed.theory, practical: next.absent ? null : parsed.practical, absent: next.absent });
    if (result.ok) {
      committed.current[i] = next;
      setState(i, "saved");
    } else {
      setState(i, "error");
      setProblems((p) => ({ ...p, [`${i}-row`]: result.error }));
    }
  }

  function update(i: number, patch: Partial<Cell>) {
    setCells((prev) => prev.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  }

  function focus(row: number, col: number, dRow: number, dCol: number) {
    let r = row + dRow;
    let c = col + dCol;
    while (r >= 0 && r < rows.length && c >= 0 && c < columns.length) {
      const el = inputs.current.get(`${r}-${columns[c]}`);
      if (el && !el.disabled) {
        el.focus();
        el.select();
        return;
      }
      r += dRow;
      c += dCol;
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>, i: number, c: number) {
    const el = e.currentTarget;
    if (e.key === "Enter" || e.key === "ArrowDown") {
      e.preventDefault();
      focus(i, c, e.shiftKey ? -1 : 1, 0);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      focus(i, c, -1, 0);
    } else if (e.key === "ArrowRight" && el.selectionStart === el.value.length) {
      e.preventDefault();
      focus(i, c, 0, 1);
    } else if (e.key === "ArrowLeft" && el.selectionEnd === 0) {
      e.preventDefault();
      focus(i, c, 0, -1);
    }
  }

  return (
    <div className="cp-card !p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4">
        <span className="label1">{entered} of {rows.length} entered</span>
        <Link href={back} className="label2 text-brand-text hover:underline">All subjects</Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left">
          <thead>
            <tr className="label2 text-ink-3">
              <th className="w-20 px-6 py-3 font-medium">Roll</th>
              <th className="px-3 py-3 font-medium">Student</th>
              <th className="w-36 px-3 py-3 text-right font-medium">Theory /{theoryFull}</th>
              {practicalFull > 0 && <th className="w-36 px-3 py-3 text-right font-medium">Practical /{practicalFull}</th>}
              <th className="w-24 px-3 py-3 text-center font-medium">Absent</th>
              <th className="w-28 px-6 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={row.studentId} className="border-t border-line">
                <td className="cp-num px-6 py-2 text-ink-2">{row.rollNo ?? ""}</td>
                <td className="label1 px-3 py-2">{row.name}</td>
                {columns.map((col, c) => (
                  <td key={col} className="px-3 py-2 text-right">
                    <input
                      ref={(el) => {
                        if (el) inputs.current.set(`${i}-${col}`, el);
                        else inputs.current.delete(`${i}-${col}`);
                      }}
                      inputMode="decimal"
                      aria-label={`${row.name} ${col} marks`}
                      aria-invalid={!!problems[`${i}-${col}`] || undefined}
                      title={problems[`${i}-${col}`]}
                      disabled={readOnly || cells[i].absent}
                      value={cells[i].absent ? "" : cells[i][col]}
                      onChange={(e) => update(i, { [col]: e.target.value })}
                      onBlur={() => commit(i, cells[i])}
                      onKeyDown={(e) => onKeyDown(e, i, c)}
                      onFocus={(e) => e.currentTarget.select()}
                      className="cp-num h-10 w-24 rounded-lg border border-line bg-bg px-3 text-right text-ink outline-none focus:border-brand disabled:bg-bg-secondary disabled:text-ink-3 aria-[invalid=true]:border-error"
                    />
                  </td>
                ))}
                <td className="px-3 py-2 text-center">
                  <Checkbox
                    aria-label={`${row.name} absent`}
                    checked={cells[i].absent}
                    disabled={readOnly}
                    onChange={(e) => {
                      const next = { ...cells[i], absent: e.target.checked };
                      update(i, { absent: e.target.checked });
                      commit(i, next);
                    }}
                  />
                </td>
                <td className="body3 px-6 py-2 text-ink-3">
                  {problems[`${i}-row`] && states[i] === "error" ? <span className="text-error-text">{problems[`${i}-row`]}</span> : states[i] === "saving" ? "Saving" : states[i] === "saved" ? "Saved" : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
