"use client";

import { useDeferredValue, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { Dialog } from "radix-ui";
import { Icon } from "@/campus";
import type { NavSection } from "@campus/core/nav";
import { search, type SearchHit } from "@/app/app/search";

export function CommandPalette({ open, onOpenChange, nav }: { open: boolean; onOpenChange: (open: boolean) => void; nav: NavSection[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const [hits, setHits] = useState<SearchHit[]>([]);

  useEffect(() => {
    let cancelled = false;
    if (deferred.trim().length < 2) {
      setHits([]);
      return;
    }
    search(deferred).then((result) => !cancelled && setHits(result));
    return () => {
      cancelled = true;
    };
  }, [deferred]);

  function go(href: string) {
    onOpenChange(false);
    setQuery("");
    router.push(href);
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="palette-overlay" />
        <Dialog.Content className="palette cp-root" aria-describedby={undefined}>
          <Dialog.Title className="sr-only">Search</Dialog.Title>
          <Command shouldFilter label="Search" className="flex h-full min-h-0 flex-col">
            <div className="flex shrink-0 items-center gap-3 border-b border-line px-5">
              <Icon name="search" size={18} className="text-ink-3" />
              <Command.Input value={query} onValueChange={setQuery} placeholder="Search students, staff or pages" className="palette__input body1 h-15 flex-1 bg-transparent placeholder:text-ink-3" />
              <kbd className="kbd">esc</kbd>
            </div>
            <Command.List className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
              <Command.Empty className="body2 px-3 py-8 text-center text-ink-2">No matches for &ldquo;{query}&rdquo;</Command.Empty>
              {hits.length > 0 && (
                <Command.Group heading="People">
                  {hits.map((hit) => (
                    <Command.Item key={hit.id} value={`${hit.title} ${hit.subtitle} ${hit.id}`} onSelect={() => go(hit.href)} className="pop-item h-12">
                      <Icon name={hit.kind === "student" ? "cap" : "user"} size={18} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{hit.title}</span>
                        <span className="body3 block truncate text-ink-2">{hit.subtitle}</span>
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {nav.map((section, i) => (
                <Command.Group key={section.title ?? i} heading={section.title ?? "Go to"}>
                  {section.items.map((item) => (
                    <Command.Item key={item.href} value={`${item.label} ${item.keywords ?? ""}`} onSelect={() => go(item.href)} className="pop-item">
                      <Icon name={item.icon} size={18} />
                      {item.label}
                    </Command.Item>
                  ))}
                </Command.Group>
              ))}
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
