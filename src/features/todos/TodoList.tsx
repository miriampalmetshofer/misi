"use client";

import Link from "next/link";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { ChevronDown, ChevronLeft, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DragProvider } from "@/features/grocery/drag/DragContext";
import { isPerson, people } from "@/lib/people";
import { cn } from "@/lib/utils";
import { addTodo, renameTodo, reorderTodos, setTodoAssignee, setTodoDone } from "./actions";
import { assigneeColors } from "./assignee";
import { moveTodoInOrder } from "./ordering";
import type { getTodos } from "./queries";
import { SortableTodo } from "./SortableTodo";
import { MAX_TODO_TITLE_LENGTH } from "./validation";

type Todos = Awaited<ReturnType<typeof getTodos>>;
type Mutation = () => Promise<{ error: string | null }>;

export function TodoList({ todos }: { todos: Todos }) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [visibleTodos, setVisibleTodos] = useOptimistic(todos);
  const footerRef = useRef<HTMLElement>(null);
  const openCount = todos.filter((todo) => !todo.isDone).length;

  async function mutationError(mutation: Mutation) {
    try {
      return (await mutation()).error ?? undefined;
    } catch {
      return "Die Änderung konnte nicht gespeichert werden. Bitte versuche es erneut.";
    }
  }

  async function save(mutation: Mutation) {
    setError(null);
    const problem = await mutationError(mutation);
    setError(problem ?? null);
    return !problem;
  }

  function move(itemId: string, targetId: string) {
    if (pending) return;
    const item = todos.find((todo) => todo.id === itemId);
    const target = todos.find((todo) => todo.id === targetId);
    if (!item || !target || item.isDone !== target.isDone) return;

    const group = todos.filter((todo) => todo.isDone === item.isDone);
    const sortedGroup = moveTodoInOrder(group, item, target);
    if (!sortedGroup) return;

    const otherGroup = todos.filter((todo) => todo.isDone !== item.isDone);
    startTransition(async () => {
      setVisibleTodos(item.isDone ? [...otherGroup, ...sortedGroup] : [...sortedGroup, ...otherGroup]);
      await save(() => reorderTodos(item.isDone, group.map((todo) => todo.id), itemId, targetId));
    });
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background text-base text-foreground">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pb-8 pt-6 sm:px-8 sm:pt-10">
        <Link href="/" className="page-back-link">
          <ChevronLeft aria-hidden="true" className="size-4" />
          <span>Home</span>
        </Link>
        <h1 className="page-headline">To-do-Liste</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          {openCount ? `${openCount} ${openCount === 1 ? "Aufgabe" : "Aufgaben"} offen` : "Nichts offen"}
        </p>

        <DragProvider
          grid
          getBottomInset={() => footerRef.current?.getBoundingClientRect().height ?? 0}
          onMoveItem={(item, target) => move(item.split(":")[1], target.split(":")[1])}
        >
          <ul className="mt-6 divide-y" aria-busy={pending}>
            {visibleTodos.map((todo, index) => (
              <SortableTodo
                key={todo.id}
                dragId={`${todo.isDone ? "done" : "open"}:${todo.id}`}
                sortable={(todo.isDone ? todos.length - openCount : openCount) > 1}
                onStep={(offset) => {
                  const target = visibleTodos[index + offset];
                  if (target) move(todo.id, target.id);
                }}
                name={todo.title}
                checked={todo.isDone}
                disabled={pending}
                maxLength={MAX_TODO_TITLE_LENGTH}
                trailing={
                  <div className="relative shrink-0">
                    <select
                      aria-label={`Zuständigkeit für ${todo.title}`}
                      value={todo.assignee ?? ""}
                      disabled={pending}
                      onChange={(event) => {
                        const assignee = event.target.value;
                        startTransition(async () => {
                          await save(() => setTodoAssignee(todo.id, isPerson(assignee) ? assignee : null));
                        });
                      }}
                      className={cn(
                        "h-9 w-25 appearance-none rounded-md px-2 pr-6 text-sm focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60",
                        todo.assignee ? assigneeColors[todo.assignee] : "border bg-background text-muted-foreground",
                      )}
                    >
                      <option value="">Beide</option>
                      {Object.entries(people).map(([person, label]) => (
                        <option key={person} value={person}>{label}</option>
                      ))}
                    </select>
                    <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 size-3 -translate-y-1/2" />
                  </div>
                }
                onCheck={(checked) => startTransition(async () => {
                  await save(() => setTodoDone(todo.id, checked));
                })}
                onRename={(name, original) => mutationError(() => renameTodo(todo.id, name, original))}
              />
            ))}
          </ul>
        </DragProvider>
      </main>

      <footer ref={footerRef} className="sticky bottom-0 z-50 shrink-0 border-t bg-background pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <form
          aria-label="Aufgabe hinzufügen"
          className="mx-auto flex w-full max-w-3xl flex-col gap-2 px-5 sm:px-8"
          onSubmit={(event) => {
            event.preventDefault();
            if (pending || !title.trim()) return;
            startTransition(async () => {
              if (await save(() => addTodo(title))) setTitle("");
            });
          }}
        >
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Input
              aria-label="Neue Aufgabe"
              autoComplete="off"
              className="h-11 min-w-0 flex-1"
              enterKeyHint="done"
              maxLength={MAX_TODO_TITLE_LENGTH}
              placeholder="Neue Aufgabe"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              readOnly={pending}
              required
            />
            <Button
              aria-label="Aufgabe zur Liste hinzufügen"
              className="size-11 shrink-0"
              disabled={pending || !title.trim()}
              type="submit"
            >
              <Plus aria-hidden="true" />
            </Button>
          </div>
        </form>
      </footer>
    </div>
  );
}
