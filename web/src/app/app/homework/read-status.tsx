import { Icon } from "@/campus";
import { formatBs } from "@campus/core/bs";

export type ReadSplit = { read: { name: string; at: string }[]; unread: { name: string; noAccount: boolean }[] };

export function ReadStatus({ split }: { split: ReadSplit }) {
  return (
    <div className="grid gap-8 sm:grid-cols-2">
      <div>
        <h3 className="label1 mb-3">Read ({split.read.length})</h3>
        {split.read.length === 0 ? (
          <p className="body3 text-ink-3">Nobody yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {split.read.map((p, i) => (
              <li key={i} className="body2 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2"><Icon name="check-circle" size={16} className="text-success" />{p.name}</span>
                <span className="body3 text-ink-3">{formatBs(p.at.slice(0, 10), "short")}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <h3 className="label1 mb-3">Not read ({split.unread.length})</h3>
        {split.unread.length === 0 ? (
          <p className="body3 text-ink-3">Everyone has read it.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {split.unread.map((p, i) => (
              <li key={i} className="body2 flex items-center justify-between gap-3">
                <span>{p.name}</span>
                {p.noAccount && <span className="body3 text-ink-3">No app account</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
