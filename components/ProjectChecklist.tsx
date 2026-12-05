"use client";

import { useState, useTransition } from "react";
import { STEP_DEFS, countDoneTasks, type TaskState } from "@/lib/steps";
import { setCurrentStep, toggleTask, updateNotes, deleteProject } from "@/app/dashboard/actions";

/**
 * One project card: 7 steps, 35-task checklist, progress bar, notes.
 * All mutations are server actions (RLS-scoped to the owner).
 */
export default function ProjectChecklist({
  project,
}: {
  project: {
    id: string;
    name: string;
    blueprint: string;
    currentStep: number;
    taskState: TaskState;
    notes: string;
  };
}) {
  const [isPending, startTransition] = useTransition();
  const [notes, setNotes] = useState(project.notes);
  const done = countDoneTasks(project.taskState);
  const pct = Math.round((done / 35) * 100);

  return (
    <div className="rounded-2xl border border-white/10 bg-navy-800 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">{project.name}</h2>
          <p className="text-xs uppercase tracking-widest text-cyan-bright">
            Blueprint: {project.blueprint}
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-extrabold text-white">{pct}%</p>
          <p className="text-xs text-white/50">{done} of 35 tasks done</p>
        </div>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-navy-900">
        <div
          className="h-full rounded-full bg-gradient-to-r from-cyan-brand to-brand-orange transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Step tabs */}
      <div className="mt-5 flex flex-wrap gap-2">
        {STEP_DEFS.map((step) => {
          const stepDone = project.taskState[String(step.n)]?.filter(Boolean).length ?? 0;
          const active = project.currentStep === step.n;
          return (
            <button
              key={step.n}
              disabled={isPending}
              onClick={() => startTransition(() => setCurrentStep(project.id, step.n))}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                active
                  ? "bg-brand-orange text-white"
                  : "border border-white/15 text-white/70 hover:border-cyan-brand hover:text-white"
              }`}
            >
              {step.n}. {step.name} · {stepDone}/5
            </button>
          );
        })}
      </div>

      {/* Current step checklist */}
      {STEP_DEFS.filter((s) => s.n === project.currentStep).map((step) => (
        <div key={step.n} className="mt-5">
          <h3 className="font-bold text-white">
            Step {step.n}: {step.name}
          </h3>
          <p className="text-sm text-white/60">{step.summary}</p>
          <ul className="mt-3 space-y-2">
            {step.tasks.map((task, i) => {
              const checked = project.taskState[String(step.n)]?.[i] ?? false;
              return (
                <li key={task}>
                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-white/10 bg-navy-900 px-4 py-3 hover:border-cyan-brand/50">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={isPending}
                      onChange={(e) =>
                        startTransition(() =>
                          toggleTask(project.id, step.n, i, e.target.checked)
                        )
                      }
                      className="mt-0.5 h-4 w-4 accent-orange-500"
                    />
                    <span className={checked ? "text-white/40 line-through" : "text-white/85"}>
                      {task}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      {/* Notes */}
      <div className="mt-5">
        <label className="text-sm font-medium text-white/80" htmlFor={`notes-${project.id}`}>
          Project notes
        </label>
        <textarea
          id={`notes-${project.id}`}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="mt-1 w-full rounded-lg border border-white/15 bg-navy-900 px-4 py-2.5 text-white placeholder:text-white/30 focus:border-cyan-brand focus:outline-none"
          placeholder="Ideas, links, decisions…"
        />
        <div className="mt-2 flex items-center justify-between">
          <button
            disabled={isPending || notes === project.notes}
            onClick={() => startTransition(() => updateNotes(project.id, notes))}
            className="rounded-full border border-cyan-brand/60 px-4 py-1.5 text-sm font-semibold text-cyan-bright disabled:opacity-40"
          >
            Save notes
          </button>
          <button
            disabled={isPending}
            onClick={() => {
              if (window.confirm("Delete this project? This can't be undone.")) {
                startTransition(() => deleteProject(project.id));
              }
            }}
            className="text-sm text-white/40 underline hover:text-red-300"
          >
            Delete project
          </button>
        </div>
      </div>
    </div>
  );
}
