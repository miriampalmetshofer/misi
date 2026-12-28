"use client";

import type { ComponentProps } from "react";
import { GripVertical } from "lucide-react";

import { SimpleListItem } from "@/components/SimpleListItem";
import { useDrag } from "@/features/grocery/drag/DragContext";
import { useDraggableItem } from "@/features/grocery/drag/useDraggableItem";
import { cn } from "@/lib/utils";

export function SortableTodo({
  dragId,
  sortable,
  onStep,
  ...props
}: ComponentProps<typeof SimpleListItem> & {
  dragId: string;
  sortable: boolean;
  onStep: (offset: -1 | 1) => void;
}) {
  const { draggedItemId, dropCategoryId } = useDrag();
  const { dragProps, isDragging } = useDraggableItem({
    canDrag: sortable && !props.disabled,
    itemId: dragId,
    sourceCategoryId: dragId,
    handleSelector: "[data-todo-grip]",
  });
  const isTarget = dropCategoryId === dragId &&
    draggedItemId !== dragId &&
    draggedItemId?.startsWith(props.checked ? "done:" : "open:");

  return (
    <SimpleListItem
      {...props}
      rowProps={{
        ...dragProps,
        ...{ "data-category-id": dragId, "data-dragging": isDragging || undefined },
        className: cn(
          "relative",
          isDragging && "z-20 rounded-md bg-background shadow-lg",
          isTarget && "rounded-md bg-accent outline-2 outline-offset-3 outline-primary",
        ),
        onLostPointerCapture: dragProps.onPointerCancel,
      }}
      leading={
        <button
          type="button"
          data-todo-grip
          aria-label={`${props.name} verschieben`}
          aria-keyshortcuts="ArrowUp ArrowDown"
          aria-disabled={!sortable || props.disabled}
          className="flex h-11 w-7 shrink-0 touch-none items-center justify-center rounded-md text-muted-foreground select-none focus-visible:outline-2 focus-visible:outline-ring aria-disabled:opacity-40 aria-[disabled=false]:cursor-grab active:cursor-grabbing sm:w-9"
          onKeyDown={(event) => {
            if (!sortable || props.disabled || draggedItemId) return;
            if (event.key === "ArrowUp" || event.key === "ArrowDown") {
              event.preventDefault();
              onStep(event.key === "ArrowUp" ? -1 : 1);
            }
          }}
        >
          <GripVertical aria-hidden="true" className="size-4" />
        </button>
      }
    />
  );
}
