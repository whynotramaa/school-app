import { View } from "react-native";
import { useKeepAwake } from "expo-keep-awake";
import { Image } from "expo-image";
import { photo } from "~/lib/image";
import { useSchool } from "~/lib/account";
import { useLoad } from "~/lib/query";
import { Avatar, Icon, Page, QrCode, Text, themed } from "~/ui";
import { serif } from "~/ui/theme";

const ink = { color: "#18181b" };
const mute = { color: "#52525b" };

export default function IdCard() {
  useKeepAwake();
  const { school } = useSchool();
  const q = useLoad("my.home");
  const s = useStyles();
  const b = /^#[0-9a-f]{6}$/i.test(school.brandColor) ? school.brandColor : "#349dff";
  return (
    <Page q={q} title="ID card">
      {({ student }) => (
        <>
          <View style={s.card} accessible accessibilityLabel={`Student ID for ${student.name}, admission ${student.admissionNo}`}>
            <View style={s.top}>
              <View style={s.lock}>
                {school.logo ? <Image source={photo(school.logo)} style={s.logo} contentFit="contain" /> : <View style={[s.logo, s.mark, { backgroundColor: b }]}><Text v="label1" style={{ color: "#fff" }}>{school.name.slice(0, 1)}</Text></View>}
                <Text v="label1" numberOfLines={1} style={[ink, { flex: 1 }]}>{school.name}</Text>
              </View>
              <View style={s.pill}><Text v="label3" style={s.pillText}>STUDENT ID</Text></View>
            </View>
            <View style={s.body}>
              <View style={s.photo}><Avatar name={student.name} gender={student.gender} uri={student.photoUrl} size={110} /></View>
              <View style={{ flex: 1, gap: 8 }}>
                <Text v="moment2" style={[serif, ink]} numberOfLines={3}>{student.name}</Text>
                <Text v="label2" style={mute}>{[student.section ?? "No section", student.rollNo ? `Roll ${student.rollNo}` : null].filter(Boolean).join(" · ")}</Text>
              </View>
            </View>
            <View style={s.facts}>
              <View style={s.fact}><Icon name="idcard" size={16} tint="#6b6b73" /><Text v="body3" style={[mute, { width: 84 }]}>Admission</Text><Text v="label1" num style={ink}>{student.admissionNo}</Text></View>
            </View>
            <View style={s.qr}>
              <View style={s.well}><QrCode value={student.admissionNo} size={168} label={`QR code for admission no. ${student.admissionNo}`} /></View>
              <Text v="label2" num style={mute}>{student.admissionNo}</Text>
            </View>
            <View style={[s.edge, { backgroundColor: b }]} />
          </View>
          <Text v="body3" color="textTertiary" center>Show this to the bus driver or the front office. They scan it to mark you on the bus or find your record.</Text>
        </>
      )}
    </Page>
  );
}

const useStyles = themed((c) => ({
  card: { backgroundColor: "#ffffff", borderRadius: 24, borderWidth: 1, borderColor: "#18181b1f", overflow: "hidden", padding: 24, paddingBottom: 32, gap: 24 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  lock: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  logo: { width: 32, height: 32, borderRadius: 8 },
  mark: { alignItems: "center", justifyContent: "center" },
  pill: { backgroundColor: "#fffdb4", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  pillText: { color: "#5c5200", letterSpacing: 1.2 },
  body: { flexDirection: "row", gap: 16, alignItems: "flex-end" },
  photo: { borderRadius: 16, borderWidth: 1, borderColor: "#18181b1f", overflow: "hidden" },
  facts: { borderTopWidth: 1, borderTopColor: "#18181b1f", paddingTop: 16, gap: 12 },
  fact: { flexDirection: "row", alignItems: "center", gap: 8 },
  qr: { alignItems: "center", gap: 12 },
  well: { padding: 8, borderRadius: 16, borderWidth: 1, borderColor: "#18181b1f", backgroundColor: "#fff" },
  edge: { position: "absolute", left: 0, right: 0, bottom: 0, height: 6 },
}));
