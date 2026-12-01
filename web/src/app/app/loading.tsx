import { Skeleton } from "@/campus";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="border-b border-line">
        <div className="mx-auto max-w-[1280px] px-5 pt-7 pb-6 sm:px-8 sm:pt-9 sm:pb-7">
          <Skeleton width={220} height={30} />
          <div className="mt-2"><Skeleton width={320} height={16} /></div>
        </div>
      </div>
      <div className="mx-auto max-w-[1280px] px-5 py-7 sm:px-8 sm:py-9">
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} height={104} radius={16} />)}
        </div>
        <Skeleton height={360} radius={16} />
      </div>
    </div>
  );
}
