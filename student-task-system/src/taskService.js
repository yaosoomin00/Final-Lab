
import { supabase } from "./supabase";

// READ TASKS
export async function getTasks(userId) {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data || [];
}

// CALL SECURE BACKEND
async function taskAction(action, payload) {
  const { data, error } = await supabase.functions.invoke(
    "task-manager",
    {
      body: {
        action,
        ...payload
      }
    }
  );

  if (error) {
    let message = error.message;

    try {
      const body = await error.context?.json();
      message = body?.error || message;
    } catch {
      // Keep original error message
    }

    throw new Error(message);
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data;
}

// CREATE TASK
export function createTask(task) {
  return taskAction("create", { task });
}

// UPDATE TASK
export function updateTask(id, task) {
  return taskAction("update", { id, task });
}

// TOGGLE COMPLETED STATUS
export function toggleTask(id) {
  return taskAction("toggle", { id });
}

// DELETE TASK
export function deleteTask(id) {
  return taskAction("delete", { id });
}
