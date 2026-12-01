import { FeesBlock } from "~/features/students/records";
import { useLoad } from "~/lib/query";
import { Banner, Page } from "~/ui";

export default function MyFees() {
  const q = useLoad("my.fees");
  return (
    <Page q={q} title="Fees">
      {(d) => (
        <>
          <FeesBlock owing={d.owing} invoices={d.invoices} />
          <Banner tone="info">Pay at the school accounts office. Your receipt shows up here once it's recorded.</Banner>
        </>
      )}
    </Page>
  );
}
