import { useState } from "react";
import { ProfileButton } from "~/features/account/profile-button";
import { modulesFor, useSchool } from "~/lib/account";
import { go } from "~/lib/navigation";
import { Empty, Enter, LinkGrid, Page, PageTitle, Section, TextField } from "~/ui";

export default function Menu() {
  const { role, roles } = useSchool();
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const all = modulesFor(role, roles);
  const items = needle ? all.filter((m) => `${m.label} ${m.keywords ?? ""}`.toLowerCase().includes(needle)) : all;
  const sections = [...new Set(items.map((m) => m.section))];
  return (
    <Page tab top={<PageTitle title="Menu" right={<ProfileButton />} />} gap={24}>
      {all.length > 12 && <TextField value={query} onChangeText={setQuery} placeholder="Find a page" icon="search" autoCorrect={false} autoCapitalize="none" returnKeyType="search" accessibilityLabel="Find a page" />}
      {items.length === 0 && <Empty title="No matches" body={`Nothing here is called “${query}”.`} icon="search" />}
      {sections.map((title, i) => (
        <Enter key={title} i={i}>
          <Section title={title}>
            <LinkGrid items={items.filter((m) => m.section === title).map((m) => ({ label: m.label, icon: m.icon, onPress: () => go(m.href) }))} />
          </Section>
        </Enter>
      ))}
    </Page>
  );
}
