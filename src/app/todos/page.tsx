import { TodoList } from "@/features/todos/TodoList";
import { getTodos } from "@/features/todos/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "To-do-Liste" };

export default async function TodosPage() {
  const todos = await getTodos();
  return <TodoList todos={todos} />;
}
