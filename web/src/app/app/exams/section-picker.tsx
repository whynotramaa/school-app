"use client";

import { usePathname, useRouter } from "next/navigation";
import { Select } from "@/campus";

export function SectionPicker({ value, options }: { value: string; options: { value: string; label: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  return <Select aria-label="Section" value={value} onChange={(e) => router.push(`${pathname}?section=${e.target.value}`)} options={options} className="w-56" />;
}
