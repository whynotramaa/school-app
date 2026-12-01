import { View } from "react-native";
import { formatBs } from "@campus/core/bs";
import { formatTime } from "@campus/core/time";
import { go } from "~/lib/navigation";
import type { Output } from "~/lib/rpc";
import { moneyParts } from "~/ui";
import { Avatar, Button, Card, Enter, Group, Pill, Press, Row, Section, Stat, StatGrid, Text, Timeline } from "~/ui";

type Home = Output<"my.home">;

export function StudentHome({ d }: { d: Home }) {
  const fees = moneyParts(d.owing);
  return (
    <>
      <Enter i={0}>
        <Card>
          <View style={{ flexDirection: "row", gap: 16, alignItems: "center" }}>
            <Avatar name={d.student.name} uri={d.student.photoUrl} size={56} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text v="title1" numberOfLines={2}>{d.student.name}</Text>
              <Text v="body3" color="textSecondary">{[d.student.section ?? "Not placed yet", d.student.rollNo ? `Roll ${d.student.rollNo}` : null].filter(Boolean).join(" · ")}</Text>
            </View>
          </View>
          <Button label="ID card" icon="idcard" variant="secondary" size="sm" onPress={() => go("/app/my/id-card")} block />
        </Card>
      </Enter>
      <Enter i={1}>
        <StatGrid>
          <Stat label="Attendance this month" value={d.attendance.pct === null ? "-" : d.attendance.pct} unit={d.attendance.pct === null ? undefined : "%"} hint={d.attendance.absent ? `${d.attendance.absent} absent` : "No absences"} onPress={() => go("/app/my/attendance")} />
          <Stat label="Fees due" value={fees.digits} prefix={fees.prefix} onPress={() => go("/app/my/fees")} />
        </StatGrid>
      </Enter>
      <Enter i={2}>
        <Section title="Today" description={d.today.length ? `${d.today.length} periods` : undefined}>
          <Card>
            {d.today.length === 0 ? (
              <Text v="body2" color="textSecondary">No classes today</Text>
            ) : (
              <View>
                {d.today.map((p, i) => <Timeline key={p.id} time={formatTime(p.starts)} title={p.subject} subtitle={[`Period ${p.period}`, p.teacher, p.room].filter(Boolean).join(" · ")} last={i === d.today.length - 1} />)}
              </View>
            )}
          </Card>
        </Section>
      </Enter>
      <Enter i={3}>
        <Section title="Due this week">
          {d.due.length === 0 ? (
            <Card><Text v="body2" color="textSecondary">Nothing due this week</Text></Card>
          ) : (
            <View style={{ gap: 12 }}>
              {d.due.map((h) => (
                <Press key={h.id} onPress={() => go("/app/my/homework")} accessibilityLabel={`${h.title}, ${h.subject}`}>
                  <Card>
                    <Pill tone="warning" label={`Due ${formatBs(h.dueOn, "short")}`} style={{ alignSelf: "flex-start" }} />
                    <View style={{ gap: 4 }}>
                      <Text v="title3">{h.title}</Text>
                      <Text v="body3" color="textSecondary">{h.subject}</Text>
                    </View>
                  </Card>
                </Press>
              ))}
            </View>
          )}
        </Section>
      </Enter>
      {(d.notices.length > 0 || d.events.length > 0) && (
        <Enter i={4}>
          <View style={{ gap: 32 }}>
            {d.notices.length > 0 && (
              <Section title="Latest notices">
                <Group>
                  {d.notices.map((n, i) => <Row key={n.id} title={n.title} subtitle={formatBs(n.publishedAt.slice(0, 10))} icon={n.emergency ? "alert" : "megaphone"} iconColor={n.emergency ? "error" : "textSecondary"} onPress={() => go(`/app/notices/${n.id}`)} last={i === d.notices.length - 1} />)}
                </Group>
              </Section>
            )}
            {d.events.length > 0 && (
              <Section title="Coming up">
                <Group>
                  {d.events.map((e, i) => <Row key={e.id} title={e.title} subtitle={e.startsOn === e.endsOn ? formatBs(e.startsOn) : `${formatBs(e.startsOn, "short")} to ${formatBs(e.endsOn, "short")}`} icon={e.kind === "holiday" ? "sun" : "calendar"} last={i === d.events.length - 1} />)}
                </Group>
              </Section>
            )}
          </View>
        </Enter>
      )}
    </>
  );
}
