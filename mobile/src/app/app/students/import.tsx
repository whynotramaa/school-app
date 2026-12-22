import { useState } from "react";
import { View } from "react-native";
import { pickDocument, shareDownload } from "~/lib/files";
import { go } from "~/lib/navigation";
import { useAct } from "~/lib/query";
import { asFile, type Output, type Upload } from "~/lib/rpc";
import { Banner, Button, Card, Group, Icon, Page, Row, Stat, StatGrid, Text, toast } from "~/ui";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export default function ImportStudents() {
  const [file, setFile] = useState<Upload | null>(null);
  const [report, setReport] = useState<Output<"studentsImport.importStudents"> | null>(null);
  const check = useAct("studentsImport.importStudents", { onSuccess: setReport });

  if (report?.imported) {
    return (
      <Page title="Import students">
        <Card>
          <View style={{ alignItems: "center", gap: 12, paddingVertical: 16 }}>
            <Icon name="check-circle" size={40} color="success" />
            <Text v="headline2" num center>{report.imported} students imported</Text>
            <Text v="body2" color="textSecondary" center>Their guardians are linked, and siblings who share a phone number are connected.</Text>
          </View>
          <Button label="See students" onPress={() => go("/app/students")} block />
        </Card>
      </Page>
    );
  }

  const fix = report ? new Set(report.errors.map((e) => e.line)).size : 0;
  return (
    <Page title="Import students">
      <Group>
        <Row title="1. Download the template" subtitle="campus-students-template.xlsx" icon="download" onPress={() => shareDownload("/api/templates/students", "campus-students-template").catch(() => toast.error("Couldn't download the template."))} />
        <Row title="2. Fill one row per student" subtitle="Use BS dates like 2072-05-14 and grade names exactly as in setup." icon="edit" />
        <Row title="3. Upload and check" subtitle="We check every row before saving anything." icon="check-circle" last />
      </Group>
      <Card>
        {file ? <Row title={file.name} icon="file" trailing={<Button label="Change" size="sm" variant="ghost" onPress={async () => { const next = await pickDocument([XLSX]); if (next) { setFile(next); setReport(null); } }} />} chevron={false} last /> : <Button label="Choose Excel sheet" variant="secondary" icon="upload" onPress={async () => setFile(await pickDocument([XLSX]))} block />}
      </Card>
      {report && (
        <>
          <StatGrid>
            <Stat label="Rows found" value={report.total} />
            <Stat label="Ready to import" value={report.valid} />
            <Stat label="Rows to fix" value={fix} />
          </StatGrid>
          {report.errors.length > 0 ? (
            <>
              <Banner tone="error" title="Nothing was imported">Fix these rows in your sheet and upload it again.</Banner>
              <Group>
                {report.errors.slice(0, 200).map((e, i, all) => <Row key={i} title={`Row ${e.line} · ${e.column}`} subtitle={e.message} icon="alert" iconColor="error" last={i === all.length - 1} />)}
              </Group>
            </>
          ) : (
            <Banner tone="success" title="Every row checks out">{`Import now to create ${report.valid} students with their guardians.`}</Banner>
          )}
        </>
      )}
      {report && report.errors.length === 0 ? (
        <Button label={`Import ${report.valid} students`} size="lg" loading={check.pending} onPress={() => file && check.run({ file: asFile(file), apply: true })} block />
      ) : (
        <Button label="Check sheet" size="lg" disabled={!file} loading={check.pending} onPress={() => file && check.run({ file: asFile(file), apply: false })} block />
      )}
    </Page>
  );
}
