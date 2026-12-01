import { useState } from "react";
import { View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { todayBs } from "@campus/core/bs";
import { authClient } from "~/lib/auth";
import { queryClient, useAct, useLoad } from "~/lib/query";
import { Button, Card, Chips, Text, TextField, useColors, useForm } from "~/ui";

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

export default function Welcome() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const account = useLoad("account.state");
  const accept = useAct("account.acceptInvite", { success: "You're in. Welcome to your school." });
  const create = useAct("account.createSchool", { success: "School created" });
  const [creating, setCreating] = useState(false);
  const year = todayBs().year;
  const f = useForm({ yourName: account.data?.user.name ?? "", designation: "", schoolName: "", slug: "", bsYear: String(year) });
  const invites = account.data?.invites ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: c.bgCanvas }}>
    <KeyboardAwareScrollView bottomOffset={24} style={{ flex: 1 }} contentContainerStyle={{ padding: 20, paddingTop: insets.top + 48, paddingBottom: insets.bottom + 40, gap: 32 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <View style={{ gap: 20, alignItems: "center" }}>
        <Text v="moment1" center accessibilityRole="header" style={{ lineHeight: 50 }}>{invites.length ? "You're invited" : "No school yet"}</Text>
        <Text v="body1" color="textSecondary" center>
          {invites.length ? "Accept an invitation to open your school in Campus." : `${account.data?.user.email ?? "This email"} isn't part of a school yet. Ask your school office to invite you, or set up a new school.`}
        </Text>
      </View>

      {invites.map((i) => (
        <Card key={i.id}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text v="title2" numberOfLines={2}>{i.school}</Text>
              <Text v="body3" color="textSecondary">Join as {i.role}</Text>
            </View>
            <Button label="Accept" size="sm" loading={accept.pending} onPress={() => accept.run({ id: i.id })} />
          </View>
        </Card>
      ))}

      {creating ? (
        <Card style={{ gap: 20 }}>
          <View style={{ gap: 8 }}>
            <Text v="title1">Set up a new school</Text>
            <Text v="body3" color="textSecondary">You become the owner. You can invite your team after this.</Text>
          </View>
            <TextField label="Your name" {...f.text("yourName")} autoComplete="name" error={create.errors.yourName} required />
            <TextField label="Your role" placeholder="Principal" {...f.text("designation")} error={create.errors.designation} required />
            <TextField label="School name" placeholder="Sunrise Secondary School" value={f.values.schoolName} onChangeText={(v) => f.setValues((x) => ({ ...x, schoolName: v, slug: x.slug && x.slug !== slugify(x.schoolName) ? x.slug : slugify(v) }))} error={create.errors.schoolName} required />
            <TextField label="Web address" {...f.text("slug")} autoCapitalize="none" hint="Lowercase letters, numbers and dashes" error={create.errors.slug} required />
            <View style={{ gap: 8 }}>
              <Text v="label2" color="textSecondary">Current academic year</Text>
              <Chips value={f.values.bsYear} onChange={(v) => f.set("bsYear", v)} options={[year - 1, year, year + 1].map((y) => ({ value: String(y), label: `BS ${y}` }))} />
            </View>
            <Button label="Create school" size="lg" loading={create.pending} onPress={() => create.run({ ...f.values, bsYear: Number(f.values.bsYear) })} block />
        </Card>
      ) : (
        <Button label="Set up a new school" variant="secondary" icon="plus" onPress={() => setCreating(true)} block />
      )}

      <Button
        label="Sign out"
        variant="ghost"
        icon="logout"
        onPress={async () => {
          await authClient.signOut();
          queryClient.clear();
        }}
      />
    </KeyboardAwareScrollView>
    </View>
  );
}
