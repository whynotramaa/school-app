"use client";

import { useState } from "react";
import { DropdownMenu } from "radix-ui";
import { Icon, IconButton } from "@/campus";
import type { ActionResult } from "@campus/core/result";
import { Confirm } from "./confirm";
import { useAction } from "./use-action";

type Props = {
  label: string;
  onEdit?: () => void;
  remove?: { action: (input: { id: string }) => Promise<ActionResult>; id: string; what: string };
  extra?: { label: string; icon: string; onSelect: () => void }[];
};

export function RowMenu({ label, onEdit, remove, extra = [] }: Props) {
  const [confirming, setConfirming] = useState<(() => void) | null>(null);
  const removal = useAction(remove?.action ?? (async () => ({ ok: true, data: null })), { success: remove ? `${remove.what} removed` : undefined });

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <IconButton icon="more" label={`Actions for ${label}`} size="sm" onClick={(e) => e.stopPropagation()} />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content className="pop cp-root" align="end" sideOffset={4} onClick={(e) => e.stopPropagation()}>
            {onEdit && (
              <DropdownMenu.Item className="pop-item" onSelect={onEdit}>
                <Icon name="edit" size={18} /> Edit
              </DropdownMenu.Item>
            )}
            {extra.map((item) => (
              <DropdownMenu.Item key={item.label} className="pop-item" onSelect={item.onSelect}>
                <Icon name={item.icon} size={18} /> {item.label}
              </DropdownMenu.Item>
            ))}
            {remove && (
              <>
                {(onEdit || extra.length > 0) && <div className="pop-sep" />}
                <DropdownMenu.Item className="pop-item !text-error-text" onSelect={() => setConfirming(() => () => removal.run({ id: remove.id }))}>
                  <Icon name="trash" size={18} className="!text-error" /> Remove
                </DropdownMenu.Item>
              </>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {remove && confirming && (
        <ConfirmNow what={remove.what} label={label} onConfirm={confirming} onClose={() => setConfirming(null)} />
      )}
    </>
  );
}

function ConfirmNow({ what, label, onConfirm, onClose }: { what: string; label: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Confirm
      title={`Remove ${label}?`}
      body={`This ${what.toLowerCase()} will be removed for everyone at the school.`}
      confirmLabel={`Remove ${what.toLowerCase()}`}
      danger
      defaultOpen
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}
