"use client";

import { Dialog as D } from "radix-ui";
import { IconButton } from "@/campus";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
};

export function Dialog({ open, onOpenChange, title, description, children, footer, wide }: Props) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="dlg-overlay" />
        <D.Content className="dlg-content cp-root" data-wide={wide || undefined}>
          <div className="cp-sheet__head">
            <D.Title className="cp-sheet__title">{title}</D.Title>
            <D.Close asChild>
              <IconButton icon="x" label="Close" size="sm" />
            </D.Close>
          </div>
          {description ? <D.Description className="-mt-2 mb-4 text-ink-2">{description}</D.Description> : <D.Description className="sr-only">{title}</D.Description>}
          <div className="dlg-body">{children}</div>
          {footer && <div className="dlg-foot">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
