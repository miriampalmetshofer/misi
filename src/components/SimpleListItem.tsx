"use client";

import { useCallback, useId, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

type Props = {
  name: string;
  checked?: boolean;
  disabled?: boolean;
  syncing?: boolean;
  maxLength: number;
  rowProps?: ComponentPropsWithoutRef<"li">;
  leading?: ReactNode;
  trailing?: ReactNode;
  onCheck: (checked: boolean) => void;
  onRename: (name: string, original: string) => string | void | Promise<string | void>;
};

export function SimpleListItem({
  name,
  checked = false,
  disabled = false,
  syncing = false,
  maxLength,
  rowProps,
  leading,
  trailing,
  onCheck,
  onRename,
}: Props) {
  const [draft, setDraft] = useState<{ value: string; original: string } | null>(null);
  const [error, setError] = useState<string>();
  const errorId = useId();
  const cancelButton = useRef<HTMLButtonElement>(null);
  const [saving, setSaving] = useState(false);

  const focusEditor = useCallback((input: HTMLInputElement | null) => {
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  }, []);

  async function save() {
    if (!draft) return;
    const nextName = draft.value.trim();
    if (!nextName) {
      setError("Bitte gib einen Namen ein.");
      return;
    }
    if (nextName === draft.original) {
      setDraft(null);
      return;
    }

    setSaving(true);
    try {
      const problem = await onRename(nextName, draft.original);
      if (problem) setError(problem);
      else setDraft(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <li
      {...rowProps}
      data-syncing={syncing}
      className={cn("flex min-h-12 items-center gap-3 py-1 data-[syncing=true]:opacity-70", rowProps?.className)}
    >
      {draft === null && leading}
      <Checkbox
        aria-label={checked ? `${name} wieder öffnen` : `${name} erledigt markieren`}
        className="size-5 shrink-0 rounded-full border-muted-foreground"
        disabled={disabled || syncing || saving || draft !== null}
        checked={checked}
        onCheckedChange={onCheck}
      />
      {draft === null ? (
        <Button
          variant="ghost"
          className={cn(
            "h-auto min-h-10 min-w-0 flex-1 justify-start px-0 py-2 text-left text-base font-normal whitespace-normal hover:bg-transparent",
            checked && "text-muted-foreground line-through",
          )}
          disabled={disabled || syncing}
          onClick={() => {
            setError(undefined);
            setDraft({ value: name, original: name });
          }}
        >
          <span className="min-w-0 wrap-anywhere">{name}</span>
        </Button>
      ) : (
        <div className="min-w-0 flex-1">
          <Input
            aria-label={`${name} bearbeiten`}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            className="h-10"
            maxLength={maxLength}
            value={draft.value}
            readOnly={saving}
            ref={focusEditor}
            onBlur={(event) => {
              if (!saving && (!cancelButton.current || event.relatedTarget !== cancelButton.current)) {
                void save();
              }
            }}
            onChange={(event) => {
              setError(undefined);
              setDraft({ ...draft, value: event.target.value });
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && !saving) {
                event.preventDefault();
                setDraft(null);
              } else if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
          />
          {error && (
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
              <p id={errorId} role="alert" className="text-sm text-destructive">{error}</p>
              <Button
                variant="outline"
                type="button"
                ref={cancelButton}
                disabled={saving}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => setDraft(null)}
              >
                Abbrechen
              </Button>
            </div>
          )}
        </div>
      )}
      {draft === null && trailing}
    </li>
  );
}
