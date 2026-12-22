import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Switch, TextInput, View } from "react-native";
import { formatMark } from "@campus/core/grading";
import { rpc, RpcError } from "~/lib/rpc";
import { haptic, Text, TextField, themed, useColors, type } from "~/ui";

type Row = { studentId: string; rollNo: number | null; name: string; theory: number | null; practical: number | null; absent: boolean };
type Cell = { theory: string; practical: string; absent: boolean };
type State = "idle" | "saving" | "saved" | "error";
type Col = "theory" | "practical";

type Full = Record<Col, number>;
type Status = { state: State; problem?: string };

const LABEL: Record<Col, string> = { theory: "Theory", practical: "Practical" };
const IDLE: Status = { state: "idle" };
const toCell = (r: Row): Cell => ({ theory: formatMark(r.theory), practical: formatMark(r.practical), absent: r.absent });
const isEntered = (x: Cell) => x.absent || x.theory !== "" || x.practical !== "";
const same = (a: Cell, b: Cell) => a.theory === b.theory && a.practical === b.practical && a.absent === b.absent;

export function MarksSheet({ examSubjectId, theoryFull, practicalFull, readOnly, rows }: { examSubjectId: string; theoryFull: number; practicalFull: number; readOnly: boolean; rows: Row[] }) {
  const s = useStyles();
  const [find, setFind] = useState("");
  const [status, setStatus] = useState<Record<number, Status>>({});
  const [entered, setEntered] = useState(() => rows.map(toCell).filter(isEntered).length);
  const cells = useRef<Cell[]>(null);
  const committed = useRef<Cell[]>(null);
  const inputs = useRef(new Map<string, React.ComponentRef<typeof TextInput>>());
  const columns = useMemo<Col[]>(() => (practicalFull > 0 ? ["theory", "practical"] : ["theory"]), [practicalFull]);
  const full = useMemo<Full>(() => ({ theory: theoryFull, practical: practicalFull }), [theoryFull, practicalFull]);
  if (cells.current === null) cells.current = rows.map(toCell);
  if (committed.current === null) committed.current = rows.map(toCell);
  const latest = useRef(rows);
  useEffect(() => {
    latest.current = rows;
  }, [rows]);

  const onEdit = useCallback((i: number, next: Cell) => {
    const change = Number(isEntered(next)) - Number(isEntered(cells.current![i]));
    cells.current![i] = next;
    if (change) setEntered((n) => n + change);
  }, []);

  const onCommit = useCallback(
    async (i: number) => {
      const next = cells.current![i];
      if (same(committed.current![i], next)) return;
      const mark = (status: Status) => setStatus((all) => ({ ...all, [i]: status }));
      const value = (col: Col) => (next.absent || next[col] === "" ? null : Number(next[col]));
      for (const col of columns) {
        const v = value(col);
        if (v !== null && (Number.isNaN(v) || v < 0 || v > full[col])) {
          haptic.error();
          return mark({ state: "error", problem: `${LABEL[col]} must be 0 to ${full[col]}` });
        }
      }
      mark({ state: "saving" });
      try {
        await rpc("exams.saveMark", { examSubjectId, studentId: latest.current[i].studentId, theory: value("theory"), practical: value("practical"), absent: next.absent });
        committed.current![i] = next;
        mark({ state: "saved" });
      } catch (e) {
        haptic.error();
        mark({ state: "error", problem: e instanceof RpcError ? e.message : "Couldn't save" });
      }
    },
    [columns, full, examSubjectId],
  );

  const onNext = useCallback(
    (i: number, col: number) => {
      for (let k = i * columns.length + col + 1; k < cells.current!.length * columns.length; k++) {
        const r = Math.floor(k / columns.length);
        if (cells.current![r].absent) continue;
        const el = inputs.current.get(`${r}-${columns[k % columns.length]}`);
        if (el) return el.focus();
      }
    },
    [columns],
  );

  const onInput = useCallback((key: string, el: React.ComponentRef<typeof TextInput> | null) => {
    if (el) inputs.current.set(key, el);
    else inputs.current.delete(key);
  }, []);

  const needle = find.trim().toLowerCase();
  return (
    <View style={s.card}>
      <View style={s.head}>
        <Text v="label1">{entered} of {rows.length} entered</Text>
        <Text v="label3" color="textTertiary">Saves as you move on</Text>
      </View>
      {rows.length > 6 && <View style={{ padding: 12 }}><TextField value={find} onChangeText={setFind} placeholder="Search students" icon="search" autoCorrect={false} accessibilityLabel="Search students" /></View>}
      {rows.map((row, i) =>
        needle && !row.name.toLowerCase().includes(needle) ? null : (
          <MarkRow key={row.studentId} i={i} name={row.name} rollNo={row.rollNo} initial={cells.current![i]} columns={columns} full={full} status={status[i] ?? IDLE} readOnly={readOnly} onEdit={onEdit} onCommit={onCommit} onNext={onNext} onInput={onInput} />
        ),
      )}
    </View>
  );
}

type MarkRowProps = {
  i: number;
  name: string;
  rollNo: number | null;
  initial: Cell;
  columns: Col[];
  full: Full;
  status: Status;
  readOnly: boolean;
  onEdit: (i: number, next: Cell) => void;
  onCommit: (i: number) => void;
  onNext: (i: number, col: number) => void;
  onInput: (key: string, el: React.ComponentRef<typeof TextInput> | null) => void;
};

const MarkRow = memo(
  function MarkRow({ i, name, rollNo, initial, columns, full, status, readOnly, onEdit, onCommit, onNext, onInput }: MarkRowProps) {
    const s = useStyles();
    const c = useColors();
    const [cell, setCell] = useState(initial);
    const { state, problem } = status;
    const edit = (next: Cell) => {
      setCell(next);
      onEdit(i, next);
    };
    return (
      <View style={[s.row, problem && { backgroundColor: c.errorTint }]}>
        <View style={s.who}>
          <Text v="label3" color="textTertiary" num style={{ width: 28 }}>{rollNo ?? ""}</Text>
          <Text v="label1" numberOfLines={1} style={{ flex: 1 }}>{name}</Text>
          <Text v="label3" color="textTertiary">{state === "saving" ? "Saving" : state === "saved" ? "Saved" : ""}</Text>
        </View>
        <View style={s.inputs}>
          {columns.map((col, ci) => (
            <View key={col} style={{ flex: 1, gap: 4 }}>
              <Text v="label3" color="textSecondary">{LABEL[col]} /{full[col]}</Text>
              <TextInput
                ref={(el) => onInput(`${i}-${col}`, el)}
                style={[s.input, (readOnly || cell.absent) && s.disabled]}
                value={cell.absent ? "" : cell[col]}
                editable={!readOnly && !cell.absent}
                keyboardType="decimal-pad"
                returnKeyType="next"
                selectTextOnFocus
                submitBehavior="submit"
                placeholder={cell.absent ? "Absent" : "-"}
                placeholderTextColor={c.textTertiary}
                accessibilityLabel={`${name} ${col} marks out of ${full[col]}`}
                onChangeText={(v) => edit({ ...cell, [col]: v })}
                onBlur={() => onCommit(i)}
                onSubmitEditing={() => onNext(i, ci)}
              />
            </View>
          ))}
          <View style={{ alignItems: "center", gap: 4 }}>
            <Text v="label3" color="textSecondary">Absent</Text>
            <Switch
              value={cell.absent}
              disabled={readOnly}
              accessibilityLabel={`${name} absent`}
              trackColor={{ true: c.brand, false: c.bgSecondary }}
              onValueChange={(absent) => {
                edit({ ...cell, absent });
                onCommit(i);
              }}
            />
          </View>
        </View>
        {problem ? <Text v="body3" color="errorText">{problem}</Text> : null}
      </View>
    );
  },
  (a, b) => a.i === b.i && a.name === b.name && a.rollNo === b.rollNo && a.columns === b.columns && a.full === b.full && a.status === b.status && a.readOnly === b.readOnly && a.onCommit === b.onCommit && a.onNext === b.onNext,
);

const useStyles = themed((c) => ({
  card: { backgroundColor: c.bg, borderRadius: 20, borderWidth: 1, borderColor: c.borderSubtle, overflow: "hidden" },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: c.borderSubtle },
  row: { paddingHorizontal: 20, paddingVertical: 16, gap: 12, borderBottomWidth: 1, borderBottomColor: c.borderSubtle },
  who: { flexDirection: "row", alignItems: "center", gap: 8 },
  inputs: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  input: { ...type.title3, height: 48, borderRadius: 12, borderWidth: 1, borderColor: c.borderModerate, paddingHorizontal: 16, color: c.textPrimary, backgroundColor: c.bg, textAlign: "right", fontVariant: ["tabular-nums"] },
  disabled: { backgroundColor: c.bgSecondary, color: c.textTertiary },
}));
