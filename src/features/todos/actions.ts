"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "@/db";
import { isPerson, type Person } from "@/lib/people";

import { MAX_TODO_TITLE_LENGTH } from "./validation";

const table = schema.householdTodos;

function refreshTodos() {
  revalidatePath("/todos");
  revalidatePath("/");
}

const invalidTitle = `Bitte gib eine Aufgabe mit 1 bis ${MAX_TODO_TITLE_LENGTH} Zeichen ein.`;

function parseTitle(value: string) {
  const title = typeof value === "string" ? value.trim() : "";
  return title && title.length <= MAX_TODO_TITLE_LENGTH && !title.includes("\0")
    ? title
    : null;
}

function isTodoId(id: string) {
  return typeof id === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
}

export async function addTodo(value: string) {
  const title = parseTitle(value);
  if (!title) return { error: invalidTitle };

  try {
    await getDb().insert(table).values({ title });
  } catch {
    return { error: "Die Aufgabe konnte nicht gespeichert werden. Bitte versuche es erneut." };
  }

  refreshTodos();
  return { error: null };
}

export async function setTodoDone(id: string, isDone: boolean) {
  if (!isTodoId(id) || typeof isDone !== "boolean") {
    return { error: "Ungültige Aufgabe." };
  }

  try {
    await getDb().update(table).set({ isDone }).where(eq(table.id, id));
  } catch {
    return { error: "Die Aufgabe konnte nicht aktualisiert werden. Bitte versuche es erneut." };
  }

  refreshTodos();
  return { error: null };
}

export async function renameTodo(id: string, value: string, original: string) {
  if (!isTodoId(id)) return { error: "Ungültige Aufgabe." };
  const title = parseTitle(value);
  if (!title || !parseTitle(original)) return { error: invalidTitle };

  try {
    const updated = await getDb()
      .update(table)
      .set({ title })
      .where(and(eq(table.id, id), eq(table.title, original)))
      .returning({ id: table.id });
    if (!updated.length) {
      refreshTodos();
      return { error: "Die Aufgabe wurde inzwischen geändert. Öffne die Bearbeitung erneut." };
    }
  } catch {
    return { error: "Die Aufgabe konnte nicht umbenannt werden. Bitte versuche es erneut." };
  }

  refreshTodos();
  return { error: null };
}

export async function setTodoAssignee(id: string, assignee: Person | null) {
  if (!isTodoId(id) || (assignee !== null && !isPerson(assignee))) {
    return { error: "Ungültige Zuständigkeit." };
  }

  try {
    await getDb().update(table).set({ assignee }).where(eq(table.id, id));
  } catch {
    return { error: "Die Zuständigkeit konnte nicht gespeichert werden. Bitte versuche es erneut." };
  }

  refreshTodos();
  return { error: null };
}
