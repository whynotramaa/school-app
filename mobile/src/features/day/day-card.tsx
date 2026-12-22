import { View } from "react-native";
import { todayIso } from "@campus/core/bs";
import type { Output } from "~/lib/rpc";
import { Card, HueBar, hueOf, subjectHue, Text, themed, useHues, type HueName } from "~/ui";
import { dayName, minutesOf, shortTime, span, useMinute } from "./clock";

export type Day = NonNullable<Output<"my.home">["day"]>;
type Class = Day["classes"][number];
type Voice = "student" | "teacher";

const hueFor = (k: Class, voice: Voice) => (voice === "teacher" ? hueOf(k.section) : subjectHue(k.subject));

const detailOf = (k: Class, voice: Voice) => [voice === "teacher" ? k.section : k.teacher, k.room].filter(Boolean).join(" · ");

function resolve(day: Day | null | undefined) {
  if (!day) return { classes: [], holiday: null, next: null };
  const today = todayIso();
  if (day.on === today) return day;
  return day.next?.on === today ? { classes: day.next.classes, holiday: null, next: null } : { classes: [], holiday: null, next: null };
}

function headline(classes: Class[], minute: number, voice: Voice) {
  const now = classes.filter((k) => minutesOf(k.starts) <= minute && minute < minutesOf(k.ends));
  const ahead = classes.find((k) => minutesOf(k.starts) > minute);
  if (now.length) {
    const left = minutesOf(now[0].ends) - minute;
    return { live: true, lead: now[0], over: "Now", title: now.map((k) => k.subject).join(" / "), detail: detailOf(now[0], voice), aside: `${left} min left` };
  }
  if (ahead) {
    const wait = minutesOf(ahead.starts) - minute;
    const first = ahead.starts === classes[0].starts;
    return { live: false, lead: ahead, over: first ? "First up" : "Break, then", title: ahead.subject, detail: detailOf(ahead, voice), aside: first && wait > 90 ? shortTime(ahead.starts) : `in ${span(wait)}` };
  }
  return null;
}

function Ribbon({ classes, minute, ink }: { classes: Class[]; minute: number; ink: string }) {
  const s = useStyles();
  const blocks = classes.filter((k, i) => classes.findIndex((x) => x.starts === k.starts) === i);
  return (
    <View style={s.ribbon} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {blocks.map((k) => {
        const from = minutesOf(k.starts);
        const length = Math.max(1, minutesOf(k.ends) - from);
        const done = Math.min(1, Math.max(0, (minute - from) / length));
        return (
          <View key={k.id} style={[s.block, { flex: length }]}>
            {done > 0 ? <View style={[s.fill, { backgroundColor: ink, opacity: done < 1 ? 1 : 0.45, width: `${done * 100}%` }]} /> : null}
          </View>
        );
      })}
    </View>
  );
}

function ClassRow({ k, minute, voice, aside, first }: { k: Class; minute: number | null; voice: Voice; aside: string | null; first: boolean }) {
  const s = useStyles();
  const hue = hueFor(k, voice);
  const { tint, ink } = useHues()[hue];
  const past = minute !== null && minute >= minutesOf(k.ends);
  const now = minute !== null && !past && minute >= minutesOf(k.starts);
  return (
    <View style={[s.row, !first && s.ruled]} accessible accessibilityLabel={[now ? "Now" : past ? "Done" : null, k.subject, `${shortTime(k.starts)} to ${shortTime(k.ends)}`, detailOf(k, voice)].filter(Boolean).join(", ")}>
      {now ? <View style={[s.current, { backgroundColor: tint }]} /> : null}
      <Text v="label2" color="textTertiary" num style={[s.time, now && { color: ink }]}>{shortTime(k.starts)}</Text>
      <HueBar hue={hue} />
      <Text v="label1" color={past ? "textTertiary" : "textPrimary"} numberOfLines={1} style={{ flex: 1 }}>{k.subject}</Text>
      {aside ? <Text v="label2" color="textTertiary" numberOfLines={1} style={s.aside}>{aside}</Text> : null}
    </View>
  );
}

export function DayCard({ day, voice }: { day: Day | null | undefined; voice: Voice }) {
  const s = useStyles();
  const minute = useMinute();
  const { classes, holiday, next } = resolve(day);
  const head = headline(classes, minute, voice);
  const shown = head ? classes : (next?.classes ?? []);
  const moves = new Set(shown.map((k) => k.room)).size > 1;
  const lead = head?.lead ?? next?.classes[0];
  const hue: HueName | null = holiday ? "rose" : lead ? hueFor(lead, voice) : null;
  const hues = useHues();
  const ink = hue ? { color: hues[hue].ink } : undefined;
  const over = head?.over ?? (holiday ? "Holiday today" : classes.length ? "Classes are done" : "No classes today");
  const title = head?.title ?? holiday ?? (next ? `${dayName(next.on)} starts with ${next.classes[0].subject}` : "Nothing on the timetable");
  const detail = head?.detail ?? (next ? `${holiday ? `Back ${dayName(next.on).toLowerCase() === "tomorrow" ? "tomorrow" : `on ${dayName(next.on)}`}, ` : ""}${shortTime(next.classes[0].starts)} to ${shortTime(next.classes[next.classes.length - 1].ends)}` : "Your periods show up here once the school sets them.");
  return (
    <Card padded={false} style={{ overflow: "hidden" }}>
      <View style={[s.head, hue && { backgroundColor: hues[hue].tint }]}>
        <View style={{ gap: 4 }}>
          <View style={s.over}>
            {head?.live ? <View style={[s.dot, hue && { backgroundColor: hues[hue].ink }]} /> : null}
            <Text v="label2" color="textSecondary" style={[{ flex: 1 }, ink]}>{over}</Text>
            {head ? <Text v="label2" color="textSecondary" num style={ink}>{head.aside}</Text> : null}
          </View>
          <Text v={head ? "headline2" : "headline3"} numberOfLines={2} accessibilityRole="header">{title}</Text>
          {detail ? <Text v="body2" color="textSecondary" num numberOfLines={1}>{detail}</Text> : null}
        </View>
        {head ? <Ribbon classes={classes} minute={minute} ink={hues[hue ?? "sky"].ink} /> : null}
      </View>
      {shown.length ? (
        <View style={s.list}>
          {shown.map((k, i) => <ClassRow key={k.id} k={k} minute={head ? minute : null} voice={voice} aside={voice === "teacher" ? k.section : moves ? k.room : null} first={i === 0} />)}
        </View>
      ) : null}
    </Card>
  );
}

const useStyles = themed((c) => ({
  head: { padding: 20, gap: 20 },
  over: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.brand },
  ribbon: { flexDirection: "row", gap: 4, height: 6 },
  block: { borderRadius: 3, backgroundColor: c.borderModerate, overflow: "hidden" },
  fill: { height: 6 },
  list: { borderTopWidth: 1, borderTopColor: c.borderSubtle, paddingVertical: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44, paddingVertical: 8, marginLeft: 20, paddingRight: 20 },
  ruled: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
  current: { position: "absolute", left: -20, right: 0, top: 0, bottom: 0 },
  time: { width: 44 },
  aside: { maxWidth: "40%" },
}));
