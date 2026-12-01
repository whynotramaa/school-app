import { Share, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { formatBs } from "@campus/core/bs";
import { KINDS } from "@campus/core/certificates";
import { certificateHtml, printHtml } from "~/features/print/documents";
import { Banner, Button, Card, Fact, Facts, Page, Pill, Section, Text, useSheet } from "~/ui";
import { useLoad } from "~/lib/query";
import { RevokeSheet } from "~/features/certificates/revoke";

export default function Certificate() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useLoad("certificates.detail", { id });
  const revoke = useSheet();
  return (
    <Page q={q} title="Certificate">
      {(c) => {
        const kind = KINDS[c.kind];
        return (
          <>
            <View style={{ gap: 8 }}>
              <Pill status={c.revoked ? "rejected" : "approved"} label={c.revoked ? "Revoked" : "Valid"} style={{ alignSelf: "flex-start" }} />
              <Text v="headline3" accessibilityRole="header" num>{c.serial}</Text>
              <Text v="body2" color="textSecondary">{kind.label} · issued {formatBs(c.issued)}</Text>
            </View>
            {c.revoked && <Banner tone="error" title="This certificate is revoked">Anyone who scans its QR code sees that it is no longer valid.</Banner>}
            <Card>
              <Facts>
                {kind.fields.map((f) => (c.body[f.key] ? <Fact key={f.key} label={f.label} value={c.body[f.key]} /> : null))}
              </Facts>
            </Card>
            {c.subjects.length > 0 && (
              <Section title="Subjects">
                <Card>
                  <Facts>
                    {c.subjects.map((s) => <Fact key={s.name} label={s.name} value={`${s.total}/${s.full} · ${s.letter} · ${s.gpa}`} />)}
                  </Facts>
                </Card>
              </Section>
            )}
            <Button label="Print or save PDF" icon="printer" onPress={() => printHtml(certificateHtml(c))} block />
            <Button label="Share verification link" variant="secondary" icon="link" onPress={() => Share.share({ message: `${kind.label} ${c.serial}, ${c.school.name}. Verify at ${c.link}` })} block />
            {!c.revoked && <Button label="Revoke" variant="ghost" icon="x" onPress={() => revoke.show()} />}
            {revoke.open && <RevokeSheet id={c.id} serial={c.serial} onClose={revoke.close} />}
          </>
        );
      }}
    </Page>
  );
}
