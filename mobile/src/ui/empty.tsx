import type { ReactNode } from "react";
import { View } from "react-native";
import { MODULES, type ModuleName } from "@campus/core/ui";
import { hasArt, Spot } from "./art";
import { Icon } from "./icon";
import { Text } from "./text";
import { surface, useColors } from "./theme";

export function Empty({ module, title, body, action, icon, card }: { module?: ModuleName; title: string; body?: string; action?: ReactNode; icon?: string; card?: boolean }) {
  const c = useColors();
  const art = hasArt(icon) ? icon : module ? MODULES[module].glyph : (icon ?? "ticket");
  const body_ = (
    <View style={{ alignItems: "center", gap: 12, paddingVertical: 32, paddingHorizontal: 24 }} accessible accessibilityLabel={[title, body].filter(Boolean).join(". ")}>
      {hasArt(art) ? <Spot name={art} /> : <Icon name={art} size={32} tint={c.textTertiary} />}
      <Text v="title2" center>{title}</Text>
      {body && <Text v="body2" color="textSecondary" center style={{ maxWidth: 320 }}>{body}</Text>}
      {action && <View style={{ marginTop: 8 }}>{action}</View>}
    </View>
  );
  return card ? <View style={surface(c, 24)}>{body_}</View> : body_;
}
