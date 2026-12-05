/**
 * The DBC 7-step system with its 35 checkable tasks (5 per step).
 * Mirrors lib/tools.ts STEPS (names/summaries) and adds the task lists.
 *
 * Task completion is stored per project in projects.task_state (jsonb):
 *   { "1": [bool, bool, bool, bool, bool], ..., "7": [...] }
 * keyed by step number (as a string), one boolean per task, in order.
 */

export interface StepDef {
  n: number;
  name: string;
  summary: string;
  tasks: string[];
}

export const STEP_DEFS: StepDef[] = [
  {
    n: 1,
    name: "Idea",
    summary: "Pick a profitable idea you can launch fast.",
    tasks: [
      "Pick your niche — who exactly you serve",
      "List 3 problems your audience already pays to solve",
      "Choose one idea you can launch in 30 days",
      "Validate it: talk to 5 potential customers",
      "Write your one-sentence business idea",
    ],
  },
  {
    n: 2,
    name: "Offer",
    summary: "Shape it into an offer people want to buy.",
    tasks: [
      "Define the transformation your offer delivers",
      "Choose your format (course, coaching, or service)",
      "Name your offer",
      "List everything included — build the stack",
      "Write your guarantee / risk reversal",
    ],
  },
  {
    n: 3,
    name: "Product",
    summary: "Build the digital product itself.",
    tasks: [
      "Outline your modules or deliverables",
      "Create the core content or assets",
      "Set up delivery (files, links, access)",
      "Add bonuses that raise the value",
      "Test the full delivery yourself, end to end",
    ],
  },
  {
    n: 4,
    name: "Brand",
    summary: "Name, look and voice that look pro from day one.",
    tasks: [
      "Choose your business name",
      "Pick brand colors and fonts",
      "Create your logo",
      "Write your tagline and bio",
      "Set up your social profiles with your branding",
    ],
  },
  {
    n: 5,
    name: "Funnel",
    summary: "The pages and emails that turn visitors into buyers.",
    tasks: [
      "Build your lead capture page",
      "Create a free lead magnet",
      "Build your sales page",
      "Write your launch email sequence",
      "Test the whole funnel end to end",
    ],
  },
  {
    n: 6,
    name: "Pricing",
    summary: "Price it for profit, with tiers that make sense.",
    tasks: [
      "Research competitor pricing",
      "Set your main price",
      "Add payment options (pay in full / plan)",
      "Create an order bump or upsell",
      "Connect Stripe and test a purchase",
    ],
  },
  {
    n: 7,
    name: "Launch",
    summary: "Launch week plan — including finding your first 10 customers.",
    tasks: [
      "Warm up your audience for 7 days",
      "Announce your launch date",
      "Run your launch posts and emails",
      "Find your first 10 customers",
      "Collect testimonials and improve from feedback",
    ],
  },
];

export const TASKS_PER_STEP = 5;
export const TOTAL_TASKS = STEP_DEFS.length * TASKS_PER_STEP; // 35

/** task_state shape: { "1": boolean[5], ..., "7": boolean[5] } */
export type TaskState = Record<string, boolean[]>;

export function emptyTaskState(): TaskState {
  const state: TaskState = {};
  for (const step of STEP_DEFS) {
    state[String(step.n)] = Array(TASKS_PER_STEP).fill(false);
  }
  return state;
}

/** Coerce whatever is in the jsonb column into a complete, safe TaskState. */
export function normalizeTaskState(raw: unknown): TaskState {
  const state = emptyTaskState();
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    for (const step of STEP_DEFS) {
      const arr = (raw as Record<string, unknown>)[String(step.n)];
      if (Array.isArray(arr)) {
        state[String(step.n)] = state[String(step.n)].map((_, i) => arr[i] === true);
      }
    }
  }
  return state;
}

export function countDoneTasks(state: TaskState): number {
  return Object.values(state).reduce(
    (sum, arr) => sum + arr.filter(Boolean).length,
    0
  );
}

export const BLUEPRINTS = [
  { id: "coach", label: "Coach" },
  { id: "creator", label: "Creator" },
  { id: "agency", label: "Agency" },
  { id: "other", label: "Other / not sure yet" },
] as const;

export type BlueprintId = (typeof BLUEPRINTS)[number]["id"];

export function isBlueprintId(value: unknown): value is BlueprintId {
  return (
    value === "coach" || value === "creator" || value === "agency" || value === "other"
  );
}
