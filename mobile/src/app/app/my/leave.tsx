import { dates, StudentLeaveSheet } from "~/features/leave/request";
import { useLoad } from "~/lib/query";
import { Button, Empty, ListPage, Pill, Row, useSheet } from "~/ui";

export default function MyLeave() {
  const q = useLoad("my.leave");
  const ask = useSheet();
  return (
    <>
      <ListPage
        q={q}
        title="Leave"
        rows={(d) => d.rows}
        keyOf={(r) => r.id}
        header={() => <Button label="Ask for leave" icon="plus" onPress={() => ask.show()} block />}
        empty={<Empty module="attendance" title="No leave requests" body="Ask for leave and your class teacher decides. Approved days fill in the roll call." />}
        render={(r, last) => <Row title={dates(r)} subtitle={r.reason} trailing={<Pill status={r.status} />} last={last} />}
      />
      {q.data && <StudentLeaveSheet open={ask.open} onClose={ask.close} studentId={q.data.studentId} />}
    </>
  );
}
