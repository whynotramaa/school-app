"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { DropdownMenu } from "radix-ui";
import { Avatar, Icon } from "@/campus";
import { authClient } from "@/lib/auth-client";

const THEMES = [
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
  { value: "system", label: "System", icon: "monitor" },
];

export function UserMenu({ user, roleLabel }: { user: { name: string; email: string; image?: string | null }; roleLabel: string }) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="flex w-full items-center gap-3 rounded-xl border border-line bg-bg p-2.5 text-left shadow-[var(--shadow-card)] transition-colors hover:border-line-2 in-[.is-collapsed]:justify-center in-[.is-collapsed]:p-1.5">
        <Avatar name={user.name || user.email} src={user.image ?? undefined} size={34} />
        <span className="cp-side__label min-w-0 flex-1">
          <span className="label1 block truncate">{user.name || user.email}</span>
          <span className="block truncate text-xs leading-normal text-ink-3">{roleLabel}</span>
        </span>
        <Icon name="chevron-up" size={16} className="text-ink-3 in-[.is-collapsed]:hidden" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="pop cp-root w-[232px]" side="top" align="start" sideOffset={6}>
          <div className="px-2.5 pt-2 pb-2.5">
            <div className="label1 truncate">{user.name}</div>
            <div className="body3 mt-0.5 truncate text-ink-2">{user.email}</div>
          </div>
          <div className="pop-sep" />
          <div className="pop-label">Theme</div>
          <DropdownMenu.RadioGroup value={theme} onValueChange={setTheme}>
            {THEMES.map((t) => (
              <DropdownMenu.RadioItem key={t.value} value={t.value} className="pop-item">
                <Icon name={t.icon} size={18} />
                <span className="flex-1">{t.label}</span>
                <DropdownMenu.ItemIndicator><Icon name="check" size={16} /></DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          <div className="pop-sep" />
          <DropdownMenu.Item asChild className="pop-item">
            <Link href="/app/account/sessions">
              <Icon name="lock" size={18} />
              Sessions
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item
            className="pop-item"
            onSelect={async () => {
              await authClient.signOut();
              router.replace("/login");
              router.refresh();
            }}
          >
            <Icon name="logout" size={18} />
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
