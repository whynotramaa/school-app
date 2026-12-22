import { View } from "react-native";
import { daysBetween, todayIso } from "@campus/core/bs";
import { dayName, shortDate } from "~/features/day/clock";
import { DayCard } from "~/features/day/day-card";
import { go } from "~/lib/navigation";
import type { Output } from "~/lib/rpc";
import { Banner, DateStamp, Enter, Group, HueBar, Press, Row, Section, SeeAll, subjectHue, type HueName } from "~/ui";

type Home = Output<"my.home">;

const EVENT_HUE: Record<string, HueName> = { holiday: "rose", exam: "lilac", event: "butter" };
const URGENT_FOR = 3;
const NOTICE_FOR = 30;
const FEE_NOTICE = 7;

const ago = (iso: string) => daysBetween(iso.slice(0, 10), todayIso());

function feeState(owing: number, nextDue: string | null) {
  if (owing <= 0) return null;
  const left = nextDue ? daysBetween(todayIso(), nextDue) : null;
  if (left === null) return { late: false, text: "Not paid yet" };
  if (left > FEE_NOTICE) return null;
  if (left < 0) return { late: true, text: `Overdue by ${-left} ${left === -1 ? "day" : "days"}` };
  return { late: false, text: `Due ${dayName(nextDue!).toLowerCase() === "today" ? "today" : dayName(nextDue!)}` };
}

export function StudentHome({ d }: { d: Home }) {
  const urgent = d.notices.find((n) => n.emergency && ago(n.publishedAt) <= URGENT_FOR);
  const notices = d.notices.filter((n) => n !== urgent && ago(n.publishedAt) <= NOTICE_FOR);
  const fee = feeState(d.owing, d.nextDue);
  const { pct, absent, late } = d.attendance;
  const misses = [absent ? `${absent} absent` : null, late ? `${late} late` : null].filter(Boolean).join(", ");
  const due = d.due.slice(0, 4);
  const events = d.events.slice(0, 3);
  return (
    <>
      <View style={{ gap: 12 }}>
        {urgent ? (
          <Enter i={0}>
            <Press onPress={() => go(`/app/notices/${urgent.id}`)} scaleTo={0.98} accessibilityLabel={`Emergency notice, ${urgent.title}`}>
              <Banner tone="error" title={urgent.title}>Emergency notice. Tap to read.</Banner>
            </Press>
          </Enter>
        ) : null}
        <Enter i={0}>
          <DayCard day={d.day} voice="student" />
        </Enter>
      </View>
      <Enter i={1}>
        <Section title="Homework due" action={<SeeAll onPress={() => go("/app/my/homework")} />}>
          <Group>
            {due.length ? (
              due.map((h, i) => <Row key={h.id} leading={<HueBar hue={subjectHue(h.subject)} height={36} />} title={h.title} subtitle={h.subject} value={dayName(h.dueOn)} chevron={false} onPress={() => go("/app/my/homework")} last={i === due.length - 1} />)
            ) : (
              <Row icon="check-circle" iconColor="success" title="Nothing due this week" last />
            )}
          </Group>
        </Section>
      </Enter>
      <Enter i={2}>
        <Section title="This month">
          <Group>
            {fee ? <Row icon="wallet" title="Fees" subtitle={fee.text} subtitleColor={fee.late ? "errorText" : "textSecondary"} paisa={d.owing} onPress={() => go("/app/my/fees")} /> : null}
            <Row icon="clipboard" title="Attendance" subtitle={pct === null ? "Not marked yet" : misses || "Present every day"} value={pct === null ? null : `${pct}%`} onPress={() => go("/app/my/attendance")} last />
          </Group>
        </Section>
      </Enter>
      {notices.length > 0 && (
        <Enter i={3}>
          <Section title="Notices" action={<SeeAll onPress={() => go("/app/notices")} />}>
            <Group>
              {notices.map((n, i) => <Row key={n.id} title={n.title} subtitle={n.emergency ? `Emergency · ${dayName(n.publishedAt.slice(0, 10))}` : dayName(n.publishedAt.slice(0, 10))} subtitleColor={n.emergency ? "errorText" : "textSecondary"} onPress={() => go(`/app/notices/${n.id}`)} last={i === notices.length - 1} />)}
            </Group>
          </Section>
        </Enter>
      )}
      {events.length > 0 && (
        <Enter i={4}>
          <Section title="Coming up" action={<SeeAll label="Calendar" onPress={() => go("/app/calendar")} />}>
            <Group>
              {events.map((e, i) => (
                <Row
                  key={e.id}
                  leading={<DateStamp iso={e.startsOn} hue={EVENT_HUE[e.kind] ?? "sky"} />}
                  title={e.title}
                  subtitle={[e.kind[0].toUpperCase() + e.kind.slice(1), e.startsOn === e.endsOn ? null : `until ${shortDate(e.endsOn)}`].filter(Boolean).join(" · ")}
                  last={i === events.length - 1}
                />
              ))}
            </Group>
          </Section>
        </Enter>
      )}
    </>
  );
}
