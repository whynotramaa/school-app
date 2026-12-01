import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { router, type Href } from "expo-router";
import { Stack } from "expo-router";
import { Scanner } from "~/features/scan/scanner";
import { useCan } from "~/lib/account";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { rpc } from "~/lib/rpc";
import { Empty, Group, haptic, IconButton, Row, TextField, toast, useColors } from "~/ui";

export default function Search() {
  const c = useColors();
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 250);
    return () => clearTimeout(t);
  }, [text]);
  const can = useCan();
  const [scanning, setScanning] = useState(false);
  const scan = can("students.detail");
  const open = async (code: string) => {
    const hit = (await rpc("search.query", { q: code }).catch(() => [])).find((h) => h.kind === "student" && h.subtitle === `Admission ${code}`);
    if (!hit) {
      haptic.error();
      return toast.error(`No student with admission no. ${code}.`);
    }
    go(hit.href);
  };
  const hits = useLoad("search.query", { q }, { enabled: q.length >= 2 });
  return (
    <View style={{ flex: 1, backgroundColor: c.bgCanvas, padding: 20, gap: 20 }}>
      <Stack.Screen options={{ headerRight: scan ? () => <IconButton icon="camera" label="Scan a student ID card" onPress={() => setScanning(true)} /> : undefined }} />
      <Scanner open={scanning} title="Scan ID card" hint="Point at the QR on a student's ID card or phone to open their record." onScan={(code) => void open(code)} onClose={() => setScanning(false)} />
      <TextField value={text} onChangeText={setText} placeholder="Search students and staff" icon="search" autoFocus autoCorrect={false} returnKeyType="search" accessibilityLabel="Search students and staff" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
        {(hits.data ?? []).length > 0 ? (
          <Group>
            {(hits.data ?? []).map((item, index, all) => (
              <Row key={`${item.kind}${item.id}`} title={item.title} subtitle={item.subtitle} icon={item.kind === "student" ? "users" : "user"} onPress={() => { router.back(); router.push(item.href as Href); }} last={index === all.length - 1} />
            ))}
          </Group>
        ) : q.length >= 2 && !hits.isFetching ? (
          <Empty title="No matches" body="Try a name or admission number." icon="search" />
        ) : null}
      </ScrollView>
    </View>
  );
}
