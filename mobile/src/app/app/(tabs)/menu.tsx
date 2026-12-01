import { useState } from "react";
import { TextInput, useWindowDimensions, View } from "react-native";
import { modulesFor, useSchool, type Module } from "~/lib/account";
import { ProfileButton } from "~/features/account/profile-button";
import { go } from "~/lib/navigation";
import { Empty, Enter, Icon, Page, PageTitle, Press, surface, Text, themed, type, useColors, usePastel } from "~/ui";

function Tile({ m, featured }: { m: Module; featured?: number }) {
  const s = useStyles();
  const pastel = usePastel();
  const { width } = useWindowDimensions();
  return (
    <Press onPress={() => go(m.href)} style={[s.tile, { width: (width - 40 - 12) / 2 }, featured !== undefined && [s.featured, { backgroundColor: pastel(featured * 3), borderColor: "transparent" }]]} accessibilityLabel={[m.label, m.desc].filter(Boolean).join(", ")}>
      <Icon name={m.icon} size={26} color="textPrimary" />
      <View style={{ gap: 4 }}>
        <Text v="label1" numberOfLines={1}>{m.label}</Text>
        {m.desc ? <Text v="body3" color="textTertiary" numberOfLines={1}>{m.desc}</Text> : null}
      </View>
    </Press>
  );
}

export default function Menu() {
  const { role, roles } = useSchool();
  const s = useStyles();
  const c = useColors();
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const all = modulesFor(role, roles);
  const items = needle ? all.filter((i) => i.label.toLowerCase().includes(needle)) : all;
  const sections = [...new Set(items.map((i) => i.section))];
  return (
    <Page tab top={<PageTitle title="Explore" right={<ProfileButton />} />}>
      <Enter i={1}>
        <View style={s.search}>
          <Icon name="search" size={22} color="textTertiary" />
          <TextInput value={query} onChangeText={setQuery} placeholder="Search Campus" placeholderTextColor={c.textTertiary} autoCorrect={false} autoCapitalize="none" returnKeyType="search" accessibilityLabel="Search modules" style={[type.body2, s.input]} />
        </View>
      </Enter>
      {items.length === 0 && <Empty title="No matches" body={`Nothing matches “${query}”.`} icon="search" />}
      {sections.map((title, si) => {
        const list = items.filter((i) => i.section === title);
        return (
          <Enter key={title || "main"} i={si + 2}>
            <View style={{ gap: 12 }}>
              {title ? <Text v="title2" accessibilityRole="header">{title}</Text> : null}
              <View style={s.grid}>
                {list.map((m, i) => <Tile key={m.href} m={m} featured={!needle && si === 0 && i < 2 ? i : undefined} />)}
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
  tile: { ...surface(c, 20), minHeight: 104, padding: 16, justifyContent: "space-between", gap: 16 },
  featured: { minHeight: 132 },
}));
