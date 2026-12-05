import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { createProject } from "./actions";
import ProjectChecklist from "@/components/ProjectChecklist";
import { BLUEPRINTS, normalizeTaskState } from "@/lib/steps";

/**
 * Dashboard — the member's projects through the 7-step system.
 * Server component: reads profile, wallet and projects via the session
 * client (RLS scopes everything to the signed-in user). Middleware already
 * guarantees a session; every read still fails gracefully to an empty state.
 */
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string; dfy?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let displayName = "";
  let plan = "starter";
  let balance: number | null = null;
  let projects: {
    id: string;
    name: string;
    blueprint: string;
    current_step: number;
    task_state: unknown;
    notes: string;
  }[] = [];
  let loadError = false;

  if (user) {
    try {
      const [profileRes, walletRes, projectsRes] = await Promise.all([
        supabase.from("profiles").select("display_name, plan").eq("id", user.id).maybeSingle(),
        supabase.from("credit_wallets").select("balance").eq("user_id", user.id).maybeSingle(),
        supabase
          .from("projects")
          .select("id, name, blueprint, current_step, task_state, notes")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);
      if (projectsRes.error) loadError = true;
      displayName = profileRes.data?.display_name ?? "";
      plan = profileRes.data?.plan ?? "starter";
      balance = walletRes.data?.balance ?? null;
      projects = projectsRes.data ?? [];
    } catch {
      loadError = true;
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="flex flex-wrap items-center gap-4">
        <Image
          src="/brand/dex-face.png"
          alt="Dex, the DBC co-pilot"
          width={56}
          height={56}
          className="rounded-xl border border-brand-orange/70 shadow-[0_0_14px_rgba(34,184,240,0.45)]"
        />
        <div>
          <h1 className="text-3xl font-extrabold text-white">
            {displayName ? `Welcome back, ${displayName}` : "Your dashboard"}
          </h1>
          <p className="text-white/60">
            Dex: Let&apos;s keep building.{" "}
            <span className="text-cyan-bright">
              Plan: {plan.replace("_", " ")}
              {balance !== null ? ` · ${balance} credits` : ""}
            </span>
          </p>
        </div>
      </div>

      {params.checkout === "success" ? (
        <p className="mt-6 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          Payment received — your plan and credits are being activated now
          (they land the moment Stripe confirms, usually seconds).
        </p>
      ) : null}
      {params.dfy === "success" ? (
        <p className="mt-6 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          Done-For-You Launch booked — Marcela will reach out to schedule your
          kickoff call. Welcome aboard!
        </p>
      ) : null}

      {loadError ? (
        <div className="mt-8 rounded-xl border border-dashed border-cyan-brand/40 bg-navy-800 p-6 text-white/60">
          We couldn&apos;t load your projects just now. If this is a fresh
          deployment, the database schema may not be applied yet — see
          supabase/schema.sql. Refresh to try again.
        </div>
      ) : null}

      {/* Create project */}
      <form
        action={createProject}
        className="mt-8 flex flex-col gap-3 rounded-2xl border border-white/10 bg-navy-800 p-6 sm:flex-row sm:items-end"
      >
        <label className="flex-1">
          <span className="text-sm font-medium text-white/80">New project name</span>
          <input
            name="name"
            required
            maxLength={120}
            className="mt-1 w-full rounded-lg border border-white/15 bg-navy-900 px-4 py-2.5 text-white placeholder:text-white/30 focus:border-cyan-brand focus:outline-none"
            placeholder="e.g. Mindset Coaching Launch"
          />
        </label>
        <label>
          <span className="text-sm font-medium text-white/80">Blueprint</span>
          <select
            name="blueprint"
            defaultValue="coach"
            className="mt-1 w-full rounded-lg border border-white/15 bg-navy-900 px-4 py-2.5 text-white focus:border-cyan-brand focus:outline-none"
          >
            {BLUEPRINTS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="rounded-full bg-brand-orange px-6 py-2.5 font-semibold text-white hover:bg-brand-orangeLight"
        >
          Create project
        </button>
      </form>

      {/* Projects */}
      {projects.length === 0 && !loadError ? (
        <div className="mt-8 rounded-xl border border-dashed border-cyan-brand/40 bg-navy-800 p-6 text-white/60">
          No projects yet. Create your first one above — pick the blueprint
          closest to you (coach, creator, agency, or other) and Dex will walk
          you through the 7 steps, 35 bite-size tasks in all.
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {projects.map((project) => (
            <ProjectChecklist
              key={project.id}
              project={{
                id: project.id,
                name: project.name,
                blueprint: project.blueprint,
                currentStep: project.current_step,
                taskState: normalizeTaskState(project.task_state),
                notes: project.notes ?? "",
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
