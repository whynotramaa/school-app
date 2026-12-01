import { useRef, useState } from "react";
import { Switch, TextInput, View } from "react-native";
import { formatMark } from "@campus/core/grading";
import { rpc, RpcError } from "~/lib/rpc";
import { haptic, Text, TextField, themed, useColors, type } from "~/ui";

type Row = { studentId: string; rollNo: number | null; name: string; theory: number | null; practical: number | null; absent: boolean };
type Cell = { theory: string; practical: string; absent: boolean };
type State = "idle" | "saving" | "saved" | "error";
type Col = "theory" | "practical";

export function MarksSheet({ examSubjectId, theoryFull, practicalFull, readOnly, rows }: { examSubjectId: string; theoryFull: number; practicalFull: number; readOnly: boolean; rows: Row[] }) {
  const s = useStyles();
  const c = useColors();
  const toCell = (r: Row): Cell => ({ theory: formatMark(r.theory), practical: formatMark(r.practical), absent: r.absent });
  const [cells, setCells] = useState(() => rows.map(toCell));
  const [states, setStates] = useState<State[]>(() => rows.map(() => "idle"));
  const [find, setFind] = useState("");
  const [problems, setProblems] = useState<Record<string, string>>({});
  const committed = useRef(rows.map(toCell));
  const inputs = useRef(new Map<string, React.ComponentRef<typeof TextInput>>());
  const columns: Col[] = practicalFull > 0 ? ["theory", "practical"] : ["theory"];
  const full = { theory: theoryFull, practical: practicalFull };
  const entered = cells.filter((x) => x.absent || x.theory !== "" || x.practical !== "").length;
  const setState = (i: number, st: State) => setStates((prev) => prev.map((v, j) => (j === i ? st : v)));

  async function commit(i: number, next: Cell) {
    const prev = committed.current[i];
    if (prev.theory === next.theory && prev.practical === next.practical && prev.absent === next.absent) return;
    const parsed = { theory: next.theory === "" ? null : Number(next.theory), practical: next.practical === "" ? null : Number(next.practical) };
    for (const col of columns) {
      const v = parsed[col];
      if (!next.absent && v != null && (Number.isNaN(v) || v < 0 || v > full[col])) {
        haptic.error();
        setProblems((p) => ({ ...p, [i]: `${col === "theory" ? "Theory" : "Practical"} must be 0 to ${full[col]}` }));
        return setState(i, "error");
      }
    }
    setProblems(({ [i]: _, ...rest }) => rest);
    setState(i, "saving");
    try {
      await rpc("exams.saveMark", { examSubjectId, studentId: rows[i].studentId, theory: next.absent ? null : parsed.theory, practical: next.absent ? null : parsed.practical, absent: next.absent });
      committed.current[i] = next;
      setState(i, "saved");
    } catch (e) {
      haptic.error();
      setProblems((p) => ({ ...p, [i]: e instanceof RpcError ? e.message : "Couldn't save" }));
      setState(i, "error");
    }
  }

  const focusNext = (i: number, col: number) => {
    for (let k = i * columns.length + col + 1; k < rows.length * columns.length; k++) {
      const r = Math.floor(k / columns.length);
      if (cells[r].absent) continue;
      const el = inputs.current.get(`${r}-${columns[k % columns.length]}`);
      if (el) return el.focus();
    }
  };

  return (
    <View style={s.card}>
      <View style={s.head}>
        <Text v="label1">{entered} of {rows.length} entered</Text>
        <Text v="label3" color="textTertiary">Saves as you move on</Text>
      </View>
      {rows.length > 6 && <View style={{ padding: 12 }}><TextField value={find} onChangeText={setFind} placeholder="Search students" icon="search" autoCorrect={false} accessibilityLabel="Search students" /></View>}
      {rows.map((row, i) => {
        if (find.trim() && !row.name.toLowerCase().includes(find.trim().toLowerCase())) return null;
        const cell = cells[i];
        const st = states[i];
        return (
          <View key={row.studentId} style={[s.row, problems[i] && { backgroundColor: c.errorTint }]}>
            <View style={s.who}>
              <Text v="label3" color="textTertiary" num style={{ width: 28 }}>{row.rollNo ?? ""}</Text>
              <Text v="label1" numberOfLines={1} style={{ flex: 1 }}>{row.name}</Text>
              <Text v="label3" color={st === "error" ? "errorText" : "textTertiary"}>{st === "saving" ? "Saving" : st === "saved" ? "Saved" : ""}</Text>
            </View>
            <View style={s.inputs}>
              {columns.map((col, ci) => (
                <View key={col} style={{ flex: 1, gap: 4 }}>
                  <Text v="label3" color="textSecondary">{col === "theory" ? "Theory" : "Practical"} /{full[col]}</Text>
                  <TextInput
                    ref={(el) => {
                      if (el) inputs.current.set(`${i}-${col}`, el);
                      else inputs.current.delete(`${i}-${col}`);
                    }}
                    style={[s.input, (readOnly || cell.absent) && s.disabled]}
                    value={cell.absent ? "" : cell[col]}
                    editable={!readOnly && !cell.absent}
                    keyboardType="decimal-pad"
                    returnKeyType="next"
                    selectTextOnFocus
                    submitBehavior="submit"
                    placeholder={cell.absent ? "Absent" : "-"}
                    placeholderTextColor={c.textTertiary}
                    accessibilityLabel={`${row.name} ${col} marks out of ${full[col]}`}
                    onChangeText={(v) => setCells((prev) => prev.map((x, j) => (j === i ? { ...x, [col]: v } : x)))}
                    onBlur={() => commit(i, cells[i])}
                    onSubmitEditing={() => focusNext(i, ci)}
                  />
                </View>
              ))}
              <View style={{ alignItems: "center", gap: 4 }}>
                <Text v="label3" color="textSecondary">Absent</Text>
                <Switch
                  value={cell.absent}
                  disabled={readOnly}
                  accessibilityLabel={`${row.name} absent`}
                  trackColor={{ true: c.brand, false: c.bgSecondary }}
                  onValueChange={(absent) => {
                    const next = { ...cell, absent };
                    setCells((prev) => prev.map((x, j) => (j === i ? next : x)));
                    void commit(i, next);
                  }}
                />
              </View>
            </View>
            {problems[i] ? <Text v="body3" color="errorText">{problems[i]}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

const useStyles = themed((c) => ({
  card: { backgroundColor: c.bg, borderRadius: 20, borderWidth: 1, borderColor: c.borderSubtle, overflow: "hidden" },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: c.borderSubtle },
  row: { paddingHorizontal: 20, paddingVertical: 16, gap: 12, borderBottomWidth: 1, borderBottomColor: c.borderSubtle },
  who: { flexDirection: "row", alignItems: "center", gap: 8 },
  inputs: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  input: { ...type.title3, height: 48, borderRadius: 12, borderWidth: 1, borderColor: c.borderModerate, paddingHorizontal: 16, color: c.textPrimary, backgroundColor: c.bg, textAlign: "right", fontVariant: ["tabular-nums"] },
  disabled: { backgroundColor: c.bgSecondary, color: c.textTertiary },
}));
