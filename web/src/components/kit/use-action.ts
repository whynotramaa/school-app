"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@campus/core/result";

type Options<R> = {
  success?: string | ((data: R) => string);
  onSuccess?: (data: R) => void;
  onError?: () => void;
};

export function useAction<I, R>(fn: (input: I) => Promise<ActionResult<R>>, options: Options<R> = {}) {
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});

  function run(input: I) {
    startTransition(async () => {
      const result = await fn(input);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        toast.error(result.error);
        options.onError?.();
        return;
      }
      setErrors({});
      const { success, onSuccess } = options;
      if (success) toast.success(typeof success === "function" ? success(result.data) : success);
      onSuccess?.(result.data);
    });
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run(formValues(event.currentTarget) as I);
  }

  return { run, onSubmit, pending, errors, setErrors };
}

export function formValues(form: HTMLFormElement) {
  const data = new FormData(form);
  const values: Record<string, unknown> = {};
  for (const key of new Set(data.keys())) {
    const all = data.getAll(key);
    const value = all.length > 1 ? all : all[0];
    const path = key.split(".");
    let target = values;
    for (const part of path.slice(0, -1)) target = (target[part] ??= {}) as Record<string, unknown>;
    target[path.at(-1)!] = value;
  }
  return values;
}
