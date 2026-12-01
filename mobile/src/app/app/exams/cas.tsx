import { useEffect, useState } from "react";
import { View } from "react-native";
import { useParams } from "~/lib/params";
import { useLoad } from "~/lib/query";
import { rpc, RpcError } from "~/lib/rpc";
import { Button, Card, Empty, Group, Page, Press, Select, Text, TextField, themed, toast, ToggleChip, useColors } from "~/ui";

const LEVELS = ["Beginning", "Developing", "Proficient", "Exceeding"];
type Sheet = Extract<NonNullable<ReturnType<typeof useLoad<"exams.cas">>["data"]>, { empty: null }>["sheet"];

export default function Cas() {
  const [p, set] = useParams("term", "section", "subject");
  const q = useLoad("exams.cas", p);
  return (
    <Page q={q} title="CAS records">
      {(d) =>
        d.empty ? (
          <Empty module="exams" title={d.empty === "terms" ? "No terms this year" : "No basic level sections"} body={d.empty === "terms" ? "Add terms to the academic year in setup first." : "CAS is for pre-primary and basic level sections."} />
        ) : (
          <>
            <Card>
              <Select label="Term" value={d.sheet.termId} options={d.sheet.terms} onChange={(v) => set({ term: v })} />
              <Select label="Section" value={d.sheet.sectionId} options={d.sheet.sections} onChange={(v) => set({ section: v, subject: undefined })} />
              <Select label="Subject" value={d.sheet.subjectId} options={d.sheet.subjects} onChange={(v) => set({ subject: v })} />
            </Card>
            {!d.sheet.subjectId ? (
              <Empty module="exams" title="This grade has no subjects" body="Link subjects to the grade in school setup." />
            ) : d.sheet.students.length === 0 ? (
              <Empty module="exams" title="No students in this section" body="Students appear once they're enrolled for this year." />
            ) : (
              <Rater key={`${d.sheet.termId}${d.sheet.sectionId}${d.sheet.subjectId}`} sheet={d.sheet} />
            )}
          </>
        )
      }
    </Page>
  );
}

function Rater({ sheet }: { sheet: Sheet }) {
  const s = useStyles();
  const c = useColors();
  const [extra, setExtra] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [ratings, setRatings] = useState(sheet.ratings);
  const indicators = [...sheet.indicators, ...extra.filter((e) => !sheet.indicators.includes(e))];
  const [current, setCurrent] = useState(indicators[0] ?? "");
  useEffect(() => setRatings(sheet.ratings), [sheet.ratings]);

  async function rate(studentId: string, rating: number | null) {
    const key = `${studentId}|${current}`;
    const before = ratings[key];
    setRatings(({ [key]: _, ...rest }) => (rating == null ? rest : { ...rest, [key]: rating }));
    try {
      await rpc("exams.saveCas", { termId: sheet.termId, sectionId: sheet.sectionId, subjectId: sheet.subjectId, studentId, indicator: current, rating });
    } catch (e) {
      toast.error(e instanceof RpcError ? e.message : "Couldn't save");
      setRatings(({ [key]: _, ...rest }) => (before == null ? rest : { ...rest, [key]: before }));
    }
  }

  const [find, setFind] = useState("");

  function add() {
    const name = draft.trim();
    if (!name) return;
    if (!indicators.includes(name)) setExtra((e) => [...e, name]);
    setCurrent(name);
    setDraft("");
  }

  return (
    <>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <TextField label="New indicator" placeholder="Reads aloud with confidence" value={draft} onChangeText={setDraft} returnKeyType="done" onSubmitEditing={add} />
        </View>
        <Button label="Add" variant="secondary" icon="plus" onPress={add} />
      </View>
      {indicators.length === 0 ? (
        <Empty module="exams" title="No indicators yet" body="Add an indicator such as reads aloud with confidence. Rate each student from 1 to 4." />
      ) : (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {indicators.map((i) => <ToggleChip key={i} label={i} on={current === i} onPress={() => setCurrent(i)} />)}
          </View>
          <Text v="body3" color="textSecondary">1 Beginning · 2 Developing · 3 Proficient · 4 Exceeding. Tap again to clear.</Text>
          {sheet.students.length > 6 && <TextField value={find} onChangeText={setFind} placeholder="Search students" icon="search" autoCorrect={false} accessibilityLabel="Search students" />}
          <Group>
            {sheet.students.filter((st) => st.name.toLowerCase().includes(find.trim().toLowerCase())).map((st, i) => {
              const value = ratings[`${st.id}|${current}`];
              return (
                <View key={st.id} style={[s.row, i > 0 && { borderTopWidth: 1, borderTopColor: c.borderSubtle }]}>
                  <Text v="label1" numberOfLines={1}>{st.rollNo ? `${st.rollNo}. ` : ""}{st.name}</Text>
                  <View style={s.levels} accessibilityRole="radiogroup" accessibilityLabel={`${st.name}, ${current}`}>
                    {LEVELS.map((label, k) => {
                      const on = value === k + 1;
                      return (
                        <Press key={label} onPress={() => rate(st.id, on ? null : k + 1)} style={[s.level, on && s.levelOn]} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${k + 1}, ${label}`}>
                          <Text v="label1" color={on ? "onInk" : "textSecondary"}>{k + 1}</Text>
                        </Press>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </Group>
        </>
      )}
    </>
  );
}

const useStyles = themed((c) => ({
  row: { padding: 16, gap: 12 },
  levels: { flexDirection: "row", gap: 8 },
  level: { flex: 1, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: c.bgSecondary },
  levelOn: { backgroundColor: c.brand },
}));
