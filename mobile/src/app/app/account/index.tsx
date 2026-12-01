import { Linking, View } from "react-native";
import { authClient, API_URL } from "~/lib/auth";
import { useSchool } from "~/lib/account";
import { setAppearance, useAppearance, type AppearancePref } from "~/lib/appearance";
import { go } from "~/lib/navigation";
import { queryClient } from "~/lib/query";
import { Avatar, Card, confirm, Enter, Group, haptic, Icon, Page, Pill, Row, Section, Segmented, Text, toast } from "~/ui";

const OPTIONS: { value: AppearancePref; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

export default function Account() {
  const { user, school, roleLabel, memberships } = useSchool();
  const appearance = useAppearance();

  async function switchTo(schoolId: string) {
    if (schoolId === school.id) return;
    const { error } = await authClient.organization.setActive({ organizationId: schoolId });
    if (error) return toast.error(error.message ?? "Couldn't switch schools.");
    haptic.success();
    queryClient.clear();
    await queryClient.invalidateQueries();
  }

  function signOut() {
    confirm("Sign out?", "You'll need a new code from your email to sign back in.", "Sign out", async () => {
      await authClient.signOut();
      queryClient.clear();
    });
  }

  return (
    <Page title="You">
      <Enter i={1}>
        <View style={{ alignItems: "center", gap: 16 }}>
          <Avatar name={user.name || user.email} gender={user.gender} uri={user.image} size={88} />
          <View style={{ alignItems: "center", gap: 4 }}>
            <Text v="headline3" center>{user.name || "Your account"}</Text>
            <Text v="body3" color="textSecondary" center>{user.email}</Text>
          </View>
          <Pill tone="neutral" label={`${roleLabel} · ${school.name}`} />
        </View>
      </Enter>
      {memberships.length > 1 && (
        <Enter i={2}>
          <Section title="Schools" description="Switch between schools you belong to.">
            <Group>
              {memberships.map((m, i) => (
                <Row key={m.schoolId} title={m.name} subtitle={m.roleLabel} icon="building" trailing={m.schoolId === school.id ? <Icon name="check" size={18} color="brandText" /> : undefined} chevron={false} onPress={() => switchTo(m.schoolId)} last={i === memberships.length - 1} />
              ))}
            </Group>
          </Section>
        </Enter>
      )}
      <Enter i={3}>
        <Section title="Appearance">
          <Card>
            <Segmented value={appearance} options={OPTIONS} onChange={setAppearance} label="Appearance" />
          </Card>
        </Section>
      </Enter>
      <Enter i={4}>
        <Section title="Account">
          <Group>
            <Row title="Signed-in devices" subtitle="See and sign out other sessions" icon="monitor" onPress={() => go("/app/account/sessions")} />
            <Row title="Open on the web" subtitle="Use Campus in your browser" icon="link" onPress={() => void Linking.openURL(API_URL)} last />
          </Group>
        </Section>
      </Enter>
      <Enter i={5}>
        <Group>
          <Row title="Sign out" icon="logout" danger chevron={false} onPress={signOut} last />
        </Group>
      </Enter>
    </Page>
  );
}
