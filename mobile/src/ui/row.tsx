import type { ReactNode } from "react";
import { View } from "react-native";
import { ask } from "./dialog";
import { formatPaisa } from "@campus/core/money";
import { haptic } from "./haptics";
import { IconTile } from "./hue";
import { Icon } from "./icon";
import { Money } from "./money";
import { Press } from "./press";
import { Text } from "./text";
import { themed, type ColorName } from "./theme";

type Props = { title: string; subtitle?: string | null; subtitleColor?: ColorName; meta?: string | null; leading?: ReactNode; icon?: string; iconColor?: ColorName; trailing?: ReactNode; value?: string | null; paisa?: number; onPress?: () => void; chevron?: boolean; last?: boolean; danger?: boolean; accessibilityLabel?: string; actions?: RowAction[] };
export type RowAction = { label: string; onPress: () => void; destructive?: boolean };

function openMenu(title: string, actions: RowAction[], buzz = false) {
  if (buzz) haptic.heavy();
  ask(title, undefined, actions);
}

export function Row({ title, subtitle, subtitleColor = "textSecondary", meta, leading, icon, iconColor, trailing, value, paisa, onPress, chevron = !!onPress, last, danger, accessibilityLabel, actions }: Props) {
  const s = useStyles();
  const body = (
    <View style={s.wrap}>
    <View style={s.row}>
      {leading ?? (icon ? <IconTile icon={icon} color={danger ? "error" : iconColor} /> : null)}
      <View style={s.text}>
        <Text v="label1" color={danger ? "errorText" : "textPrimary"} numberOfLines={2}>{title}</Text>
        {subtitle ? <Text v="body3" color={subtitleColor} numberOfLines={2}>{subtitle}</Text> : null}
        {meta ? <Text v="label3" color="textTertiary" numberOfLines={1}>{meta}</Text> : null}
      </View>
      {value ? <Text v="title3" num>{value}</Text> : null}
      {paisa !== undefined ? <Money paisa={paisa} v="title3" prefixV="label3" /> : null}
      {trailing}
      {chevron && <Icon name="chevron-right" size={18} color="textTertiary" />}
    </View>
    {!last && <View style={s.rule} />}
    </View>
  );
  if (!onPress && !actions?.length) return <View accessible accessibilityLabel={accessibilityLabel}>{body}</View>;
  const menu = actions?.length ? actions : null;
  return (
    <Press
      onPress={onPress ?? (menu ? () => openMenu(title, menu) : undefined)}
      onLongPress={menu ? () => openMenu(title, menu, true) : undefined}
      scaleTo={0.985}
      accessibilityLabel={accessibilityLabel ?? [title, subtitle, value ?? (paisa !== undefined ? formatPaisa(paisa) : null)].filter(Boolean).join(", ")}
      accessibilityHint={menu && onPress ? "Long press for more actions" : undefined}
      accessibilityActions={menu?.map((a) => ({ name: a.label, label: a.label }))}
      onAccessibilityAction={(e) => menu?.find((a) => a.label === e.nativeEvent.actionName)?.onPress()}
    >
      {body}
    </Press>
  );
}

const useStyles = themed((c) => ({
  row: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 16, paddingHorizontal: 20, minHeight: 64, backgroundColor: c.bg },
  wrap: { backgroundColor: c.bg },
  rule: { height: 1, marginLeft: 20, backgroundColor: c.borderSubtle },
  text: { flex: 1, gap: 4 },
}));
