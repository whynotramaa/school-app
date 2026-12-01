"use client";

import { useState } from "react";
import { Button } from "@/campus";
import { Dialog } from "./dialog";

type Props = {
  title: string;
  body: React.ReactNode;
  confirmLabel: string;
  danger?: boolean;
  defaultOpen?: boolean;
  onConfirm: () => void;
  onClose?: () => void;
  trigger?: (open: () => void) => React.ReactNode;
};

export function Confirm({ title, body, confirmLabel, danger, defaultOpen = false, onConfirm, onClose, trigger }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const close = () => {
    setOpen(false);
    onClose?.();
  };
  return (
    <>
      {trigger?.(() => setOpen(true))}
      <Dialog
        open={open}
        onOpenChange={(next) => (next ? setOpen(true) : close())}
        title={title}
        footer={
          <>
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button
              variant={danger ? "danger" : "primary"}
              onClick={() => {
                onConfirm();
                close();
              }}
            >
              {confirmLabel}
            </Button>
          </>
        }
      >
        <p className="body2 text-ink-2">{body}</p>
      </Dialog>
    </>
  );
}
