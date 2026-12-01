"use client";

import { useRouter } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import { Icon } from "@/campus";
import { authClient } from "@/lib/auth-client";

export type Membership = { schoolId: string; name: string };

export function SchoolSwitcher({ current, memberships }: { current: { id: string; name: string; logoUrl: string | null }; memberships: Membership[] }) {
  const router = useRouter();
  const others = memberships.filter((m) => m.schoolId !== current.id);

  const brand = (
    <>
      {current.logoUrl ? <img src={current.logoUrl} alt="" className="cp-side__mark object-contain" /> : <span className="cp-side__mark" aria-hidden>{current.name[0]}</span>}
      <span className="cp-side__label min-w-0 flex-1 truncate text-left">{current.name}</span>
    </>
  );

  if (!others.length) return <div className="cp-side__brand">{brand}</div>;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="cp-side__brand transition-colors hover:bg-hover">
        {brand}
        <Icon name="chevron-down" size={16} className="text-ink-3 in-[.is-collapsed]:hidden" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="pop cp-root w-[232px]" align="start" sideOffset={4}>
          <div className="pop-label">Switch school</div>
          {others.map((m) => (
            <DropdownMenu.Item
              key={m.schoolId}
              className="pop-item"
              onSelect={async () => {
                await authClient.organization.setActive({ organizationId: m.schoolId });
                router.replace("/app");
                router.refresh();
              }}
            >
              <span className="cp-side__mark size-6 rounded-md text-[13px]" aria-hidden>{m.name[0]}</span>
              <span className="truncate">{m.name}</span>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
