import type { ReactNode } from "react";
import { View } from "react-native";
import { MODULES, type ModuleName } from "@campus/core/ui";
import { IconTile } from "./hue";
import { Text } from "./text";
import { surface, useColors } from "./theme";

export function Medallion({ icon }: { icon: string }) {
  return <IconTile icon={icon} size={56} />;
}

export function Empty({ module, title, body, action, icon, card }: { module?: ModuleName; title: string; body?: string; action?: ReactNode; icon?: string; card?: boolean }) {
  const c = useColors();
  const content = (
    <View style={{ alignItems: "center", gap: 16, paddingVertical: 40, paddingHorizontal: 24 }} accessible={!action} accessibilityLabel={[title, body].filter(Boolean).join(". ")}>
      <Medallion icon={icon ?? (module ? MODULES[module].glyph : "info")} />
      <View style={{ gap: 4 }}>
        <Text v="title2" center>{title}</Text>
        {body && <Text v="body2" color="textSecondary" center style={{ maxWidth: 320 }}>{body}</Text>}
      </View>
      {action}
    </View>
  );
  return card ? <View style={surface(c)}>{content}</View> : content;
}
