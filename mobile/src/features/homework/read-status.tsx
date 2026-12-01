import { formatBs } from "@campus/core/bs";
import { Group, Row, Section } from "~/ui";

type Split = { read: { name: string; at: string }[]; unread: { name: string; noAccount: boolean }[] };

export function ReadStatus({ split }: { split: Split }) {
  return (
    <>
      <Section title={`Read (${split.read.length})`}>
        <Group>
          {split.read.length === 0 ? <Row title="Nobody yet" icon="info" last /> : split.read.map((p, i) => <Row key={i} title={p.name} icon="check-circle" iconColor="success" value={formatBs(p.at.slice(0, 10), "short")} last={i === split.read.length - 1} />)}
        </Group>
      </Section>
      <Section title={`Not read (${split.unread.length})`}>
        <Group>
          {split.unread.length === 0 ? <Row title="Everyone has read it" icon="check-circle" iconColor="success" last /> : split.unread.map((p, i) => <Row key={i} title={p.name} subtitle={p.noAccount ? "No app account" : null} last={i === split.unread.length - 1} />)}
        </Group>
      </Section>
    </>
  );
}
