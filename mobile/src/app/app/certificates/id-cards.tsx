import { Image } from "expo-image";
import { photo } from "~/lib/image";
import { idCardsHtml, printHtml } from "~/features/print/documents";
import { useParams } from "~/lib/params";
import { useLoad } from "~/lib/query";
import { Avatar, Banner, Button, Empty, ListPage, Row, Select } from "~/ui";

export default function IdCards() {
  const [p, set] = useParams("section");
  const q = useLoad("certificates.idCards", p);
  return (
    <ListPage
      q={q}
      title="ID cards"
      rows={(d) => d.cards}
      keyOf={(r) => r.id}
      search={(r) => `${r.name} ${r.admissionNo}`}
      header={(d) => (
        <>
          <Select label="Section" value={d.sectionId} options={d.options} onChange={(v) => set({ section: v })} searchable />
          {d.cards.some((c) => !c.photoUrl) && <Banner tone="warning" title="Some students have no photo">Add photos on each student's page. Their cards print with a blank photo box.</Banner>}
          {d.cards.length > 0 && <Button label={`Print ${d.cards.length} cards`} icon="printer" onPress={() => printHtml(idCardsHtml(d))} block />}
        </>
      )}
      empty={<Empty module="academics" title="No students to print" body="Pick a section with enrolled students." />}
      render={(r, last) => (
        <Row
          title={r.name}
          subtitle={`${r.section ?? ""}${r.rollNo ? ` · Roll ${r.rollNo}` : ""} · ${r.admissionNo}`}
          meta={[r.bloodGroup && `Blood ${r.bloodGroup}`, r.phone].filter(Boolean).join(" · ") || null}
          leading={r.photoUrl ? <Image source={photo(r.photoUrl)} style={{ width: 44, height: 56, borderRadius: 8 }} /> : <Avatar name={r.name} size={44} />}
          last={last}
        />
      )}
    />
  );
}
