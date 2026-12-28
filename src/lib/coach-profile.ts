type JsonRecord = Record<string, unknown>;

const strings = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string").slice(0, 40)
    : [];
const text = (value: unknown): string =>
  typeof value === "string" ? value.slice(0, 2000) : "";

export function coachProfileSummaryFromRecord(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const record = value as JsonRecord;
  const a =
    record.answers && typeof record.answers === "object"
      ? (record.answers as JsonRecord)
      : {};
  const products = Array.isArray(a.products)
    ? a.products.slice(0, 30).flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const p = item as JsonRecord;
        return [
          `${text(p.name) || text(p.type) || "Unnamed product"} (${text(p.decision) || "unsure"}, ${text(p.frequency) || "frequency not stated"}, reaction: ${text(p.reaction) || "not stated"})`,
        ];
      })
    : [];
  const lines = [
    strings(a.goals).length ? `Goals: ${strings(a.goals).join(", ")}` : "",
    text(a.deadline) ? `Deadline: ${text(a.deadline)}` : "",
    strings(a.priorities).length
      ? `Priorities: ${strings(a.priorities).join(", ")}`
      : "",
    strings(a.skinConcerns).length
      ? `Skin: ${strings(a.skinConcerns).join(", ")}`
      : "",
    strings(a.hairConcerns).length
      ? `Hair: ${strings(a.hairConcerns).join(", ")}`
      : "",
    strings(a.bodyConcerns).length
      ? `Body: ${strings(a.bodyConcerns).join(", ")}`
      : "",
    products.length ? `Products: ${products.join("; ")}` : "",
    strings(a.doesNotUse).length
      ? `Does not use: ${strings(a.doesNotUse).join(", ")}`
      : "",
    strings(a.doesNotWant).length
      ? `Does not want: ${strings(a.doesNotWant).join(", ")}`
      : "",
    text(a.allergies) ? `Allergies: ${text(a.allergies)}` : "",
    text(a.medications) ? `Medications: ${text(a.medications)}` : "",
    text(a.conditions) ? `Conditions: ${text(a.conditions)}` : "",
    strings(a.redFlags).length
      ? `Red flags: ${strings(a.redFlags).join(", ")}`
      : "",
    strings(a.diet).length ? `Diet: ${strings(a.diet).join(", ")}` : "",
    text(a.budget) ? `Budget: ${text(a.budget)}` : "",
    strings(a.cooking).length ? `Cooking: ${strings(a.cooking).join(", ")}` : "",
    text(a.supplements) ? `Supplements: ${text(a.supplements)}` : "",
    strings(a.training).length
      ? `Training: ${strings(a.training).join(", ")}`
      : "",
    strings(a.equipment).length
      ? `Equipment: ${strings(a.equipment).join(", ")}`
      : "",
    text(a.injuries) ? `Injuries: ${text(a.injuries)}` : "",
    strings(a.sleep).length ? `Sleep: ${strings(a.sleep).join(", ")}` : "",
    text(a.schedule) ? `Schedule: ${text(a.schedule)}` : "",
    text(a.timeAvailable) ? `Time available: ${text(a.timeAvailable)}` : "",
    strings(a.style).length ? `Style: ${strings(a.style).join(", ")}` : "",
    strings(a.grooming).length
      ? `Grooming: ${strings(a.grooming).join(", ")}`
      : "",
    strings(a.barriers).length
      ? `Barriers: ${strings(a.barriers).join(", ")}`
      : "",
    strings(a.notifications).length
      ? `Notifications: ${strings(a.notifications).join(", ")}`
      : "",
    text(a.notes) ? `Notes: ${text(a.notes)}` : "",
  ].filter(Boolean);
  return lines.join("\n").slice(0, 8000);
}

export async function loadCoachProfileSummary(
  supabase: {
    from: (table: string) => any;
  },
  userId: string
): Promise<string> {
  try {
    const { data, error } = await supabase
      .from("coach_profiles")
      .select("record")
      .eq("user_id", userId)
      .maybeSingle();
    if (!error && data?.record) {
      const summary = coachProfileSummaryFromRecord(data.record);
      if (summary) return summary;
    }
  } catch {
    // Migration fallback below.
  }
  try {
    const { data } = await supabase
      .from("daily_logs")
      .select("answers, day")
      .eq("user_id", userId)
      .order("day", { ascending: false })
      .limit(30);
    for (const row of data ?? []) {
      const raw = row.answers?.coach_profile_v1;
      if (typeof raw !== "string") continue;
      const summary = coachProfileSummaryFromRecord(JSON.parse(raw));
      if (summary) return summary;
    }
  } catch {
    return "";
  }
  return "";
}

export function coachReplyStyle(
  message: string
): "normal" | "audit" | "steps" | "safety" {
  const value = message.toLowerCase();
  if (/pain|bleed|allergy|reaction|swelling|infection|medication|doctor/.test(value)) {
    return "safety";
  }
  if (/how do i|how to|steps|use this|apply/.test(value)) return "steps";
  if (/why|progress|not working|breakout|stuck|audit/.test(value)) return "audit";
  return "normal";
}

export function coachReplyStyleInstruction(message: string): string {
  const style = coachReplyStyle(message);
  if (style === "safety") {
    return "Reply style: safety. Be direct, do not diagnose, advise qualified care for red flags, and pause risky changes.";
  }
  if (style === "steps") {
    return "Reply style: instruction. Give the complete steps in order, with why each step matters and what to watch for. Do not shorten away a needed step or detail.";
  }
  if (style === "audit") {
    return "Reply style: progress audit. Use your full intelligence on their real records: name the likely cause with the evidence, rule out the weak explanations, then give the fix and how to judge it. Full depth, no fixed length cap, no forced template.";
  }
  return "Reply style: normal chat. Answer naturally at the depth the question deserves, using their real context where it is relevant. No fixed short cap: simple questions get simple answers, real questions get complete ones.";
}
