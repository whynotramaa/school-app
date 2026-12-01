import { useState } from "react";
import { View } from "react-native";
import { KIND_OPTIONS, KINDS, type CertificateKind } from "@campus/core/certificates";
import { ExportButton } from "~/lib/export";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { RevokeSheet } from "~/features/certificates/revoke";
import { Button, Chips, Empty, Group, IconButton, ListPage, Pill, Row, ToggleChip, useSheet } from "~/ui";

export default function Certificates() {
  const q = useLoad("certificates.register");
  const [kind, setKind] = useState<CertificateKind | "">("");
  const [status, setStatus] = useState<"" | "valid" | "revoked">("");
  const revoke = useSheet<{ id: string; serial: string }>();
  return (
    <>
      <ListPage
        q={q}
        title="Certificates"
        headerRight={() => (
          <View style={{ flexDirection: "row" }}>
            <ExportButton action="certificates.exportCertificates" input={{}} filename="certificates" />
            <IconButton icon="plus" label="Issue certificate" onPress={() => go("/app/certificates/issue")} />
          </View>
        )}
        rows={(d) => d.rows.filter((r) => (!kind || r.kind === kind) && (!status || r.revoked === (status === "revoked")))}
        keyOf={(r) => r.id}
        search={(r) => `${r.student} ${r.serial} ${r.admissionNo}`}
        searchPlaceholder="Student, admission no. or serial"
        header={() => (
          <>
            <Group>
              <Row title="ID cards" subtitle="Print a section's cards" icon="idcard" onPress={() => go("/app/certificates/id-cards")} last />
            </Group>
            <Chips value={kind} options={[{ value: "", label: "All kinds" }, ...KIND_OPTIONS]} onChange={(v) => setKind(v as CertificateKind | "")} />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <ToggleChip label="Valid" on={status === "valid"} onPress={() => setStatus(status === "valid" ? "" : "valid")} />
              <ToggleChip label="Revoked" on={status === "revoked"} onPress={() => setStatus(status === "revoked" ? "" : "revoked")} />
            </View>
          </>
        )}
        empty={<Empty module="academics" title="No certificates" body="Issue a character, transfer or bonafide certificate, or a marksheet copy." action={<Button label="Issue certificate" icon="plus" onPress={() => go("/app/certificates/issue")} />} />}
        render={(r, last) => (
          <Row
            title={r.student}
            subtitle={`${r.serial} · ${KINDS[r.kind].label}`}
            meta={`Issued ${r.issued} · ${r.admissionNo}`}
            trailing={<Pill status={r.revoked ? "rejected" : "approved"} label={r.revoked ? "Revoked" : "Valid"} />}
            onPress={() => go(`/app/certificates/${r.id}`)}
            actions={r.revoked ? undefined : [{ label: "Revoke", destructive: true, onPress: () => revoke.show({ id: r.id, serial: r.serial }) }]}
            last={last}
          />
        )}
      />
      {revoke.value && <RevokeSheet id={revoke.value.id} serial={revoke.value.serial} onClose={revoke.close} />}
    </>
  );
}
