import Link from "next/link";
import { ChevronRight, Circle, ListTodo, Menu } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

import { assigneeColors } from "@/features/todos/assignee";
import { people } from "@/lib/people";
import { cn } from "@/lib/utils";
import { getTodoPreview } from "@/features/todos/queries";

export const dynamic = "force-dynamic";

const modules = [
  {
    title: "Einkaufsliste",
    description: "Einkäufe im Blick",
    href: "/einkauf",
  },
  {
    title: "Kochen",
    description: "Speiseplan und Rezepte",
    href: "/speiseplan",
  },
  {
    title: "Auto",
    description: "Tanken und Reparaturen",
    href: "/auto",
  },
  {
    title: "Quitt",
    description: "Ausgaben und Ausgleich",
    href: "/quitt",
  },
];

export default async function Home() {
  const todos = await getTodoPreview().catch(() => null);

  return (
    <main className="min-h-screen w-full bg-background text-foreground">
      <header className="flex items-center justify-between border-b px-5 py-5 sm:px-8 sm:py-6 lg:px-10">
        <h1 className="text-app-brand">Misi</h1>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          <Button variant="outline" size="icon-lg" aria-label="Menü öffnen">
            <Menu />
          </Button>
        </div>
      </header>

      <section className="px-5 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-12">
        <Link
          href="/todos"
          aria-labelledby="todo-preview-title"
          className="mx-auto mb-5 block max-w-6xl rounded-2xl border bg-card p-5 text-card-foreground transition-colors hover:bg-accent hover:text-accent-foreground sm:p-7 lg:mb-6"
        >
          <div className="flex items-center gap-3">
            <ListTodo aria-hidden="true" className="size-5 shrink-0" />
            <h2 id="todo-preview-title" className="text-card-title">To-do-Liste</h2>
            <ChevronRight aria-hidden="true" className="ml-auto size-5 shrink-0" />
          </div>
          {todos?.length ? (
            <ul className="mt-3 divide-y">
              {todos.map((todo) => (
                <li key={todo.id} className="flex items-center gap-3 py-2">
                  <Circle aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{todo.title}</span>
                  {todo.assignee && (
                    <span className={cn("shrink-0 rounded-md px-1.5 py-0.5 text-xs", assigneeColors[todo.assignee])}>
                      {people[todo.assignee]}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-body-muted mt-2">
              {todos ? "Keine offenen Aufgaben" : "Aufgaben konnten nicht geladen werden."}
            </p>
          )}
        </Link>

        <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-2 lg:gap-6">
          {modules.map((module) => (
            <Link
              className="flex flex-col rounded-2xl border bg-card p-5 text-card-foreground transition-colors hover:bg-accent hover:text-accent-foreground sm:p-7 lg:p-9"
              href={module.href}
              key={module.title}
            >
              <h2 className="text-card-title">{module.title}</h2>
              <p className="text-body-muted mt-2 truncate">{module.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
