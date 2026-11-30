
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function respond(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// VALIDATE TASK INPUT

function validateTask(task: any) {
  if (!task || typeof task !== "object") {
    return { error: "Task information is required." };
  }

  if (
    typeof task.title !== "string" ||
    task.title.trim().length === 0 ||
    task.title.trim().length > 100
  ) {
    return {
      error: "Task title must contain 1 to 100 characters.",
    };
  }

  const description = task.description ?? "";

  if (
    typeof description !== "string" ||
    description.length > 1000
  ) {
    return {
      error: "Description cannot exceed 1000 characters.",
    };
  }

  const priority = task.priority ?? "medium";

  if (!["low", "medium", "high"].includes(priority)) {
    return { error: "Invalid task priority." };
  }

  const dueDate = task.due_date || null;

  if (dueDate !== null) {
    if (
      typeof dueDate !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)
    ) {
      return { error: "Invalid due date." };
    }

    const parsedDate = new Date(`${dueDate}T00:00:00Z`);

    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== dueDate
    ) {
      return { error: "Invalid due date." };
    }
  }

  return {
    data: {
      title: task.title.trim(),
      description: description.trim(),
      priority,
      due_date: dueDate,
    },
  };
}

// MAIN EDGE FUNCTION

Deno.serve(async (req) => {

  // HANDLE CORS

  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return respond(
      { error: "Method not allowed." },
      405
    );
  }

  try {

    // VERIFY AUTHENTICATION

    const authHeader = req.headers.get("Authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return respond(
        { error: "Authentication required." },
        401
      );
    }

    const token = authHeader.slice(7);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get(
      "SUPABASE_SERVICE_ROLE_KEY"
    );

    if (!supabaseUrl || !serviceKey) {
      return respond(
        { error: "Server configuration error." },
        500
      );
    }

    const admin = createClient(
      supabaseUrl,
      serviceKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const {
      data: { user },
      error: authError,
    } = await admin.auth.getUser(token);

    if (authError || !user) {
      return respond(
        { error: "Invalid or expired session." },
        401
      );
    }

    // READ REQUEST BODY

    let body;

    try {
      body = await req.json();
    } catch {
      return respond(
        { error: "Invalid request body." },
        400
      );
    }

    if (!body || typeof body !== "object") {
      return respond(
        { error: "Invalid request body." },
        400
      );
    }

    const { action, id, task } = body;

    if (
      !["create", "update", "toggle", "delete"]
        .includes(action)
    ) {
      return respond(
        { error: "Invalid task action." },
        400
      );
    }

    // ==================================
    // CREATE TASK
    // ==================================

    if (action === "create") {

      const validation = validateTask(task);

      if (validation.error) {
        return respond(
          { error: validation.error },
          400
        );
      }

      const { data, error } = await admin
        .from("tasks")
        .insert({
          ...validation.data,
          user_id: user.id,
          completed: false,
        })
        .select()
        .single();

      if (error) throw error;

      return respond({
        success: true,
        message: "Task created successfully.",
        task: data,
      }, 201);
    }

    // VALIDATE TASK ID

    if (
      typeof id !== "string" ||
      !UUID_PATTERN.test(id)
    ) {
      return respond(
        { error: "Invalid task ID." },
        400
      );
    }

    // VERIFY TASK OWNERSHIP

    const {
      data: existingTask,
      error: ownershipError,
    } = await admin
      .from("tasks")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (ownershipError) throw ownershipError;

    if (!existingTask) {
      return respond(
        {
          error: "Task not found or access denied.",
        },
        404
      );
    }

    // ==================================
    // UPDATE TASK
    // ==================================

    if (action === "update") {

      const validation = validateTask(task);

      if (validation.error) {
        return respond(
          { error: validation.error },
          400
        );
      }

      const { data, error } = await admin
        .from("tasks")
        .update(validation.data)
        .eq("id", id)
        .eq("user_id", user.id)
        .select()
        .single();

      if (error) throw error;

      return respond({
        success: true,
        message: "Task updated successfully.",
        task: data,
      });
    }

    // ==================================
    // TOGGLE TASK STATUS
    // ==================================

    if (action === "toggle") {

      const { data, error } = await admin
        .from("tasks")
        .update({
          completed: !existingTask.completed,
        })
        .eq("id", id)
        .eq("user_id", user.id)
        .eq("completed", existingTask.completed)
        .select()
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        return respond(
          {
            error: "Task changed. Please try again.",
          },
          409
        );
      }

      return respond({
        success: true,
        message: data.completed
          ? "Task completed."
          : "Task marked as pending.",
        task: data,
      });
    }

    // ==================================
    // DELETE TASK
    // ==================================

    if (action === "delete") {

      const { data, error } = await admin
        .from("tasks")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id)
        .select("id")
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        return respond(
          { error: "Task not found." },
          404
        );
      }

      return respond({
        success: true,
        message: "Task deleted successfully.",
      });
    }

    return respond(
      { error: "Unsupported action." },
      400
    );

  } catch (error) {

    console.error("Task manager error:", error);

    return respond(
      {
        error: "Unable to process task. Please try again.",
      },
      500
    );
  }
});
