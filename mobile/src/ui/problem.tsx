import type { ReactNode } from "react";
import { View } from "react-native";
import { Spot } from "./art";
import { Enter } from "./chrome";
import { Text } from "./text";

export function Problem({ art, title, body, code, actions }: { art: string; title: string; body: string; code?: string; actions?: ReactNode }) {
  return (
    <Enter>
      <View style={{ alignItems: "center", gap: 16, paddingVertical: 40, paddingHorizontal: 24 }} accessible accessibilityRole="alert" accessibilityLabel={`${title}. ${body}`}>
        <Spot name={art} size={96} />
        {code ? <Text v="label3" color="textTertiary">{code}</Text> : null}
        <View style={{ gap: 8, alignItems: "center" }}>
          <Text v="headline3" center>{title}</Text>
          <Text v="body2" color="textSecondary" center style={{ maxWidth: 320 }}>{body}</Text>
        </View>
        {actions ? <View style={{ gap: 12, alignSelf: "stretch", alignItems: "center", marginTop: 8 }}>{actions}</View> : null}
      </View>
    </Enter>
  );
}
