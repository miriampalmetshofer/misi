import "server-only";

import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

const table = schema.householdTodos;

function selectTodos() {
  return getDb()
    .select({
      id: table.id,
      title: table.title,
      isDone: table.isDone,
      assignee: table.assignee,
    })
    .from(table);
}

export async function getTodos() {
  return selectTodos().orderBy(asc(table.isDone), asc(table.sortOrder), asc(table.createdAt), asc(table.id));
}

export async function getTodoPreview() {
  return selectTodos()
    .where(eq(table.isDone, false))
    .orderBy(asc(table.sortOrder), asc(table.createdAt), asc(table.id))
    .limit(4);
}
