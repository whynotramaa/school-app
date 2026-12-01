import { useSchool } from "~/lib/account";
import { go } from "~/lib/navigation";
import { Avatar, Press } from "~/ui";

export function ProfileButton() {
  const { user } = useSchool();
  return (
    <Press onPress={() => go("/app/account")} accessibilityLabel="Your profile and settings" hitSlop={8}>
      <Avatar name={user.name || user.email} gender={user.gender} uri={user.image} size={44} />
    </Press>
  );
}
