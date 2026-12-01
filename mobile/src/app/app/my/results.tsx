import { ResultsBlock } from "~/features/students/records";
import { useLoad } from "~/lib/query";
import { Page } from "~/ui";

export default function MyResults() {
  const q = useLoad("my.results");
  return <Page q={q} title="Results">{(d) => <ResultsBlock results={d.results} />}</Page>;
}
