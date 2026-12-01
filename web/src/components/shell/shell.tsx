"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Tooltip } from "radix-ui";
import { Icon, IconButton } from "@/campus";
import type { NavSection } from "@campus/core/nav";
import { CommandPalette } from "./command-palette";
import { SchoolSwitcher, type Membership } from "./school-switcher";
import { UserMenu } from "./user-menu";

type Props = {
  nav: NavSection[];
  school: { id: string; name: string; logoUrl: string | null };
  memberships: Membership[];
  user: { name: string; email: string; image?: string | null };
  roleLabel: string;
  children: React.ReactNode;
};

export function Shell({ nav, school, memberships, user, roleLabel, children }: Props) {
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => setDrawer(false), [pathname]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setPalette((open) => !open);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const active = nav.flatMap((s) => s.items).filter((i) => (i.href === "/app" ? pathname === "/app" : pathname === i.href || pathname.startsWith(i.href + "/"))).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const isActive = (href: string) => href === active;

  const sidebar = (collapsed: boolean) => (
    <aside className={`cp-side h-dvh transition-[width] duration-200 ease-(--ease-out) ${collapsed ? "is-collapsed" : ""}`}>
      {collapsed ? (
        <button type="button" onClick={() => setCollapsed(false)} aria-label="Expand sidebar" title="Expand sidebar" className="cp-side__brand group justify-center transition-colors hover:bg-hover">
          {school.logoUrl ? <img src={school.logoUrl} alt="" className="cp-side__mark object-contain group-hover:hidden group-focus-visible:hidden" /> : <span className="cp-side__mark group-hover:hidden group-focus-visible:hidden" aria-hidden>{school.name[0]}</span>}
          <Icon name="sidebar" size={18} className="hidden text-ink-2 group-hover:block group-focus-visible:block" />
        </button>
      ) : (
        <div className="flex items-center gap-1">
          <div className="min-w-0 flex-1">
            <SchoolSwitcher current={school} memberships={memberships} />
          </div>
          <IconButton icon="sidebar" size="sm" label="Collapse sidebar" onClick={() => setCollapsed(true)} className="hidden lg:inline-grid" />
        </div>
      )}
      {collapsed ? (
        <button type="button" onClick={() => setPalette(true)} aria-label="Search" title="Search" className="cp-side__item mt-3 mb-2 justify-center px-0">
          <Icon name="search" size={18} />
        </button>
      ) : (
        <button type="button" onClick={() => setPalette(true)} aria-label="Search" className="mt-3 mb-2 flex h-9 w-full items-center gap-2.5 rounded-[10px] border border-line bg-bg pr-1.5 pl-2.5 text-ink-3 shadow-[var(--shadow-card)] transition-colors hover:border-line-2">
          <Icon name="search" size={16} />
          <span className="flex-1 truncate text-left text-[13px] leading-none">Search or jump to</span>
          <kbd className="kbd">⌘K</kbd>
        </button>
      )}
      <nav className="-mx-3 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 scrollbar-none" aria-label="Main">
        {nav.map((section, i) => (
          <div key={section.title ?? i}>
            {section.title && <div className="cp-side__sec">{section.title}</div>}
            {section.items.map((item) => {
              const active = isActive(item.href);
              return (
                <Tooltip.Root key={item.href} open={collapsed ? undefined : false}>
                  <Tooltip.Trigger asChild>
                    <Link href={item.href} className={`cp-side__item ${active ? "is-active" : ""}`} aria-current={active ? "page" : undefined}>
                      <Icon name={item.icon} size={18} />
                      <span className="cp-side__label">{item.label}</span>
                    </Link>
                  </Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Content side="right" sideOffset={14} className="nav-tip">
                      {item.label}
                      <Tooltip.Arrow className="nav-tip__arrow" width={10} height={5} />
                    </Tooltip.Content>
                  </Tooltip.Portal>
                </Tooltip.Root>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="cp-side__foot">
        <UserMenu user={user} roleLabel={roleLabel} />
      </div>
    </aside>
  );

  return (
    <Tooltip.Provider delayDuration={450} skipDelayDuration={900}>
    <div className={`web min-h-dvh bg-canvas transition-[padding] duration-200 ease-(--ease-out) ${collapsed ? "lg:pl-[72px]" : "lg:pl-[256px]"}`}>
      <div className="fixed inset-y-0 left-0 z-20 hidden lg:block">{sidebar(collapsed)}</div>

      <div className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-[var(--blur-bg)] px-3 backdrop-blur-xl lg:hidden">
        <IconButton icon="menu" label="Open menu" onClick={() => setDrawer(true)} />
        <span className="title3 truncate">{school.name}</span>
        <IconButton icon="search" label="Search" className="ml-auto" onClick={() => setPalette(true)} />
      </div>

      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Close menu" className="dlg-overlay" data-state="open" onClick={() => setDrawer(false)} />
          <div className="drawer-in relative z-50 h-full w-[256px] max-w-[85vw] border-r border-line">{sidebar(false)}</div>
        </div>
      )}

      <div className="lg:py-2 lg:pr-2">
        <main id="main" className="min-h-[calc(100dvh-3.5rem)] bg-bg lg:min-h-[calc(100dvh-1rem)] lg:rounded-2xl lg:border lg:border-line lg:shadow-[var(--shadow-card)]">
          {children}
        </main>
      </div>
      <CommandPalette open={palette} onOpenChange={setPalette} nav={nav} />
    </div>
    </Tooltip.Provider>
  );
}
