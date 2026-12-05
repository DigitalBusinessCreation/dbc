"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  STEP_DEFS,
  emptyTaskState,
  normalizeTaskState,
  isBlueprintId,
  type TaskState,
} from "@/lib/steps";

/**
 * Project server actions. All reads/writes go through the session client, so
 * RLS (projects_all_own) guarantees a member only ever touches their own
 * projects — the user_id is always taken from the session, never the client.
 */

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function createProject(formData: FormData) {
  const { supabase, user } = await requireUser();
  if (!user) return;

  const name = String(formData.get("name") ?? "").trim();
  const blueprintRaw = formData.get("blueprint");
  if (!name) return;

  await supabase.from("projects").insert({
    user_id: user.id,
    name: name.slice(0, 120),
    blueprint: isBlueprintId(blueprintRaw) ? blueprintRaw : "other",
    current_step: 1,
    task_state: emptyTaskState(),
  });

  revalidatePath("/dashboard");
}

export async function deleteProject(projectId: string) {
  const { supabase, user } = await requireUser();
  if (!user) return;

  await supabase.from("projects").delete().eq("id", projectId).eq("user_id", user.id);
  revalidatePath("/dashboard");
}

export async function setCurrentStep(projectId: string, step: number) {
  const { supabase, user } = await requireUser();
  if (!user || !STEP_DEFS.some((s) => s.n === step)) return;

  await supabase
    .from("projects")
    .update({ current_step: step, updated_at: new Date().toISOString() })
    .eq("id", projectId)
    .eq("user_id", user.id);

  revalidatePath("/dashboard");
}

export async function toggleTask(
  projectId: string,
  step: number,
  taskIndex: number,
  done: boolean
) {
  const { supabase, user } = await requireUser();
  if (!user) return;
  const stepDef = STEP_DEFS.find((s) => s.n === step);
  if (!stepDef || taskIndex < 0 || taskIndex >= stepDef.tasks.length) return;

  const { data: project } = await supabase
    .from("projects")
    .select("task_state")
    .eq("id", projectId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!project) return;

  const state: TaskState = normalizeTaskState(project.task_state);
  state[String(step)][taskIndex] = done;

  await supabase
    .from("projects")
    .update({ task_state: state, updated_at: new Date().toISOString() })
    .eq("id", projectId)
    .eq("user_id", user.id);

  revalidatePath("/dashboard");
}

export async function updateNotes(projectId: string, notes: string) {
  const { supabase, user } = await requireUser();
  if (!user) return;

  await supabase
    .from("projects")
    .update({ notes: notes.slice(0, 5000), updated_at: new Date().toISOString() })
    .eq("id", projectId)
    .eq("user_id", user.id);

  revalidatePath("/dashboard");
}
