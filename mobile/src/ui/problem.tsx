import type { ReactNode } from "react";
import { View } from "react-native";
import { Enter } from "./chrome";
import { Medallion } from "./empty";
import { Text } from "./text";

export function Problem({ icon, title, body, code, actions }: { icon: string; title: string; body: string; code?: string; actions?: ReactNode }) {
  return (
    <Enter>
      <View style={{ alignItems: "center", gap: 24, paddingVertical: 40, paddingHorizontal: 24 }}>
        <Medallion icon={icon} />
        <View style={{ gap: 8, alignItems: "center" }} accessible accessibilityRole="alert" accessibilityLabel={`${title}. ${body}`}>
          <Text v="headline3" center>{title}</Text>
          <Text v="body2" color="textSecondary" center style={{ maxWidth: 320 }}>{body}</Text>
          {code ? <Text v="label3" color="textTertiary" num>Error {code}</Text> : null}
        </View>
        {actions ? <View style={{ gap: 12, alignSelf: "stretch", alignItems: "center" }}>{actions}</View> : null}
      </View>
    </Enter>
  );
}
