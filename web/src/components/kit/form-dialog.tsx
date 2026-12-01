"use client";

import { Button } from "@/campus";
import type { ActionResult } from "@campus/core/result";
import { Dialog } from "./dialog";
import { useAction } from "./use-action";

type Props<I, R> = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  submitLabel: string;
  success?: string;
  action: (input: I) => Promise<ActionResult<R>>;
  onDone?: (data: R) => void;
  wide?: boolean;
  children: (errors: Record<string, string>) => React.ReactNode;
};

export function FormDialog<I, R>({ open, onOpenChange, title, description, submitLabel, success, action, onDone, wide, children }: Props<I, R>) {
  const { onSubmit, pending, errors, setErrors } = useAction(action, {
    success,
    onSuccess: (data) => {
      onOpenChange(false);
      onDone?.(data);
    },
  });
  const formId = `form-${title.replace(/\W+/g, "-").toLowerCase()}`;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setErrors({});
        onOpenChange(next);
      }}
      title={title}
      description={description}
      wide={wide}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form={formId} loading={pending}>{submitLabel}</Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="web flex flex-col gap-5">
        {children(errors)}
      </form>
    </Dialog>
  );
}
