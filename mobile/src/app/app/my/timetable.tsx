import { todayIso, weekday } from "@campus/core/bs";
import { DayPeriods, DayStrip, useDay } from "~/features/timetable/day";
import { useLoad } from "~/lib/query";
import { Empty, Page, Text } from "~/ui";

export default function MyTimetable() {
  const q = useLoad("my.timetable");
  const today = weekday(todayIso());
  const [day, setDay] = useDay(today);
  return (
    <Page q={q} title="Timetable">
      {(d) =>
        !d.section ? (
          <Empty module="timetable" title="You're not in a section yet" body="Your timetable appears once the school places you in a section." />
        ) : (
          <>
            <Text v="body3" color="textSecondary">{d.section}</Text>
            <DayStrip day={day} today={today} onChange={setDay} />
            <DayPeriods periods={d.periods} slots={d.slots} day={day} by="section" />
          </>
        )
      }
    </Page>
  );
}
