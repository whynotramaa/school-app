import { useState } from "react";
import { ScrollView, TextInput, useWindowDimensions, View } from "react-native";
import { modulesFor, useSchool, type Module } from "~/lib/account";
import { ProfileButton } from "~/features/account/profile-button";
import { go } from "~/lib/navigation";
import { Art, Empty, Enter, Halftone, Icon, Page, PageTitle, Press, surface, Text, themed, type, useColors, useWiggle } from "~/ui";

function Tile({ m, featured }: { m: Module; featured?: boolean }) {
  const s = useStyles();
  const c = useColors();
  const { width } = useWindowDimensions();
  const w = useWiggle();
  return (
    <Press onPress={() => go(m.href)} onPressIn={w.onPressIn} onPressOut={w.onPressOut} style={[s.tile, { width: (width - 40 - 12) / 2 }, featured && s.featured]} accessibilityLabel={[m.label, m.desc].filter(Boolean).join(", ")}>
      {featured ? <Halftone color={c.brand} width={140} height={110} opacity={0.3} /> : null}
      <Art name={m.icon} size={featured ? 56 : 44} wiggle={w.value} />
      <View style={{ gap: 4 }}>
        <Text v="label1" numberOfLines={1}>{m.label}</Text>
        {m.desc ? <Text v="body3" color="textTertiary" numberOfLines={1}>{m.desc}</Text> : null}
      </View>
    </Press>
  );
}

function Category({ label, art, on, onPress }: { label: string; art?: string; on: boolean; onPress: () => void }) {
  const s = useStyles();
  const w = useWiggle();
  return (
    <Press onPress={onPress} onPressIn={w.onPressIn} onPressOut={w.onPressOut} accessibilityLabel={label} accessibilityState={{ selected: on }} style={[s.chip, on && s.chipOn]}>
      {art ? <Art name={art} size={26} wiggle={w.value} /> : <Icon name="grid" size={20} />}
      <Text v="label2" color={on ? "textPrimary" : "textSecondary"} numberOfLines={1}>{label}</Text>
    </Press>
  );
}

export default function Menu() {
  const { role, roles } = useSchool();
  const s = useStyles();
  const c = useColors();
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState<string | null>(null);
  const needle = query.trim().toLowerCase();
  const all = modulesFor(role, roles);
  const groups = [...new Set(all.map((i) => i.section))].filter(Boolean);
  const items = needle ? all.filter((i) => i.label.toLowerCase().includes(needle)) : only ? all.filter((i) => i.section === only) : all;
  const sections = [...new Set(items.map((i) => i.section))];
  return (
    <Page tab top={<PageTitle title="Explore" right={<ProfileButton />} />}>
      <Enter i={1}>
        <View style={{ gap: 16 }}>
          <View style={s.search}>
            <Icon name="search" size={22} color="textTertiary" />
            <TextInput value={query} onChangeText={setQuery} placeholder="Search Campus" placeholderTextColor={c.textTertiary} autoCorrect={false} autoCapitalize="none" returnKeyType="search" accessibilityLabel="Search modules" style={[type.body2, s.input]} />
          </View>
          {!needle && groups.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
              <Category label="Everything" on={!only} onPress={() => setOnly(null)} />
              {groups.map((g) => <Category key={g} label={g} art={all.find((i) => i.section === g)?.icon} on={only === g} onPress={() => setOnly(only === g ? null : g)} />)}
            </ScrollView>
          )}
        </View>
      </Enter>
      {items.length === 0 && <Empty title="No matches" body={`Nothing matches “${query}”.`} icon="search" />}
      {sections.map((title, si) => {
        const list = items.filter((i) => i.section === title);
        return (
          <Enter key={title || "main"} i={si + 2}>
            <View style={{ gap: 12 }}>
              {title ? (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <Text v="title2" accessibilityRole="header">{title}</Text>
                  <Text v="label3" color="textTertiary">{list.length}</Text>
                </View>
              ) : null}
              <View style={s.grid}>
                {list.map((m, i) => <Tile key={m.href} m={m} featured={!needle && !only && si === 0 && i < 2} />)}
              </View>
            </View>
          </Enter>
        );
      })}
    </Page>
  );
}

const useStyles = themed((c) => ({
  search: { ...surface(c, 26), height: 52, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20 },
  input: { flex: 1, color: c.textPrimary, paddingVertical: 0 },
  grid: { flexDirection: "row", flexWrap: "wrap", columnGap: 12, rowGap: 12 },
  tile: { ...surface(c, 20), minHeight: 116, padding: 16, justifyContent: "space-between", gap: 16, overflow: "hidden" },
  featured: { minHeight: 148 },
  chip: { ...surface(c, 999), height: 44, flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 10, paddingRight: 16 },
  chipOn: { borderColor: c.inkFill, borderWidth: 1.5 },
}));
