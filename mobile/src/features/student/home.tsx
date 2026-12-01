import { ScrollView, View } from "react-native";
import { daysBetween, formatBs, todayIso } from "@campus/core/bs";
import { PeriodCard, periodState } from "~/features/timetable/day";
import { go } from "~/lib/navigation";
import type { Output } from "~/lib/rpc";
import { moneyParts } from "~/ui";
import { Art, Avatar, Button, Card, DateStamp, Enter, eventArt, Halftone, noticeArt, subjectArt, Pill, Press, Section, SeeAll, Stat, StatGrid, Text, useColors } from "~/ui";

type Home = Output<"my.home">;

export function StudentHome({ d }: { d: Home }) {
  const fees = moneyParts(d.owing);
  const left = d.nextDue ? daysBetween(todayIso(), d.nextDue) : null;
  const feeHint = d.owing <= 0 ? "All paid" : left === null ? null : left > 1 ? `Pay within ${left} days` : left === 1 ? "Due tomorrow" : left === 0 ? "Due today" : `Overdue by ${-left} ${left === -1 ? "day" : "days"}`;
  const c = useColors();
  return (
    <>
      <Enter i={0}>
        <Card style={{ overflow: "hidden" }}>
          <Halftone color={c.brand} width={180} height={130} opacity={0.3} />
          <View style={{ flexDirection: "row", gap: 16, alignItems: "center" }}>
            <Avatar name={d.student.name} gender={d.student.gender} uri={d.student.photoUrl} size={56} />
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
          <Stat art="clipboard" label="Attendance this month" value={d.attendance.pct === null ? "-" : d.attendance.pct} unit={d.attendance.pct === null ? undefined : "%"} hint={d.attendance.absent ? `${d.attendance.absent} absent` : "No absences"} onPress={() => go("/app/my/attendance")} />
          <Stat art="wallet" label="Fees due" value={fees.digits} prefix={fees.prefix} hint={feeHint} onPress={() => go("/app/my/fees")} />
        </StatGrid>
      </Enter>
      <Enter i={2}>
        <Section art="grid" title="Today" description={d.today.length ? `${d.today.length} periods` : undefined} action={<SeeAll label="Week" onPress={() => go("/app/my/timetable")} />}>
          {d.today.length === 0 ? (
            <Card style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
              <Art name="sun" size={48} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text v="label1">No classes today</Text>
                <Text v="body3" color="textSecondary">The timetable has no periods for you today.</Text>
              </View>
            </Card>
          ) : (
            <View style={{ gap: 12 }}>
              {d.today.map((p) => <PeriodCard key={p.id} start={p.starts} end={p.ends} name={p.period} subject={p.subject} detail={[p.teacher, p.room].filter(Boolean).join(" · ")} state={periodState(new Date().getDay(), p.starts, p.ends)} />)}
            </View>
          )}
        </Section>
      </Enter>
      <Enter i={3}>
        <Section art="book" title="Due this week">
          {d.due.length === 0 ? (
            <Card style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
              <Art name="check-circle" size={48} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text v="label1">Nothing due this week</Text>
                <Text v="body3" color="textSecondary">You're all caught up.</Text>
              </View>
            </Card>
          ) : (
            <View style={{ gap: 12 }}>
              {d.due.map((h) => (
                <Press key={h.id} onPress={() => go("/app/my/homework")} accessibilityLabel={`${h.title}, ${h.subject}, due ${formatBs(h.dueOn, "short")}`}>
                  <Card style={{ flexDirection: "row", alignItems: "center", overflow: "hidden" }}>
                    <Halftone color={c.warning} from="br" width={140} height={100} opacity={0.3} />
                    <DateStamp iso={h.dueOn} tone="brand" />
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text v="title3">{h.title}</Text>
                      <Text v="body3" color="textSecondary">{h.subject}</Text>
                    </View>
                    <Art name={subjectArt(h.subject)} size={44} />
                  </Card>
                </Press>
              ))}
            </View>
          )}
        </Section>
      </Enter>
      {d.notices.length > 0 && (
        <Enter i={4}>
          <Section art="megaphone" title="Latest notices" action={<SeeAll onPress={() => go("/app/notices")} />}>
            <View style={{ gap: 12 }}>
              {d.notices.map((n) => (
                <Press key={n.id} onPress={() => go(`/app/notices/${n.id}`)} accessibilityLabel={`${n.title}, ${formatBs(n.publishedAt.slice(0, 10))}`}>
                  <Card style={{ flexDirection: "row", alignItems: "center", overflow: "hidden" }}>
                    <Halftone color={n.emergency ? c.error : c.moduleNotices} from="tr" width={130} height={90} opacity={0.25} />
                    <DateStamp iso={n.publishedAt} tone={n.emergency ? "error" : "neutral"} />
                    <View style={{ flex: 1, gap: 8 }}>
                      {n.emergency ? <Pill status="overdue" label="Emergency" style={{ alignSelf: "flex-start" }} /> : null}
                      <Text v="title3" numberOfLines={3}>{n.title}</Text>
                    </View>
                    <Art name={noticeArt(n.title, n.emergency)} size={40} />
                  </Card>
                </Press>
              ))}
            </View>
          </Section>
        </Enter>
      )}
      {d.events.length > 0 && (
        <Enter i={5}>
          <Section art="calendar" title="Coming up">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
              {d.events.map((e) => (
                <View key={e.id} accessible accessibilityLabel={`${e.title}, ${e.startsOn === e.endsOn ? formatBs(e.startsOn) : `${formatBs(e.startsOn, "short")} to ${formatBs(e.endsOn, "short")}`}`}>
                  <Card style={{ width: 220, minHeight: 176, justifyContent: "space-between", overflow: "hidden" }}>
                    <Halftone color={e.kind === "holiday" ? c.warning : e.kind === "exam" ? c.brand : c.moduleNotices} from="tr" width={150} height={110} opacity={0.3} />
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <DateStamp iso={e.startsOn} tone="brand" />
                      <Art name={eventArt(e.kind, e.title)} size={48} />
                    </View>
                    <View style={{ gap: 4 }}>
                      <Text v="title3" numberOfLines={2}>{e.title}</Text>
                      {e.startsOn !== e.endsOn ? <Text v="body3" color="textSecondary">Until {formatBs(e.endsOn, "short")}</Text> : null}
                    </View>
                  </Card>
                </View>
              ))}
            </ScrollView>
          </Section>
        </Enter>
      )}
    </>
  );
}
