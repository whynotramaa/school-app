import { RouteSheet } from "~/features/transport/route-sheet";
import { go } from "~/lib/navigation";
import { useAct, useLoad } from "~/lib/query";
import { confirm, Empty, IconButton, ListPage, Row, useSheet } from "~/ui";

type Route = NonNullable<ReturnType<typeof useLoad<"transport.routes">>["data"]>["rows"][number];

export default function Routes() {
  const q = useLoad("transport.routes");
  const edit = useSheet<Route | "new">();
  const remove = useAct("transport.removeRoute", { success: "Route removed" });
  return (
    <>
      <ListPage
        q={q}
        title="Routes"
        headerRight={() => <IconButton icon="plus" label="Add route" onPress={() => edit.show("new")} />}
        rows={(d) => d.rows}
        keyOf={(r) => r.id}
        search={(r) => `${r.name} ${r.bus ?? ""}`}
        empty={<Empty module="transport" title="Create your first route" body="A route has a bus, a monthly fee and ordered stops. Students are assigned to stops afterwards." />}
        render={(r, last) => (
          <Row
            title={r.name}
            subtitle={`${r.bus ? `Bus ${r.bus}` : "No bus"} · ${r.stops} stops · ${r.students} students`}
            paisa={r.monthlyFee}
            icon="route"
            onPress={() => go(`/app/transport/routes/${r.id}`)}
            actions={[{ label: "Edit", onPress: () => edit.show(r) }, { label: "Remove", destructive: true, onPress: () => confirm(`Remove ${r.name}?`, "Its stops and student assignments go with it.", "Remove", () => remove.run({ id: r.id })) }]}
            last={last}
          />
        )}
      />
      {edit.value && q.data && <RouteSheet route={edit.value === "new" ? null : edit.value} buses={q.data.buses} onClose={edit.close} onSaved={(id) => edit.value === "new" && go(`/app/transport/routes/${id}`)} />}
    </>
  );
}
