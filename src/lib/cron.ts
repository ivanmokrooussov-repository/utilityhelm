export type CronField = "any" | number[];

export type CronExpr = {
  raw: string;
  minute: CronField;
  hour: CronField;
  dom: CronField;
  month: CronField;
  dow: CronField;
};

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};
const DAYS: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const MACROS: Record<string, string> = {
  "@yearly": "0 0 1 1 *",
  "@annually": "0 0 1 1 *",
  "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0",
  "@daily": "0 0 * * *",
  "@midnight": "0 0 * * *",
  "@hourly": "0 * * * *",
};

export function parseCron(input: string): CronExpr {
  let raw = input.trim().replace(/\s+/g, " ");
  if (!raw) throw new Error("Enter a cron expression.");
  const macro = MACROS[raw.toLowerCase()];
  if (macro) raw = macro;
  const parts = raw.split(" ");
  if (parts.length === 6) {
    throw new Error("This explainer reads five fields (minute hour day month weekday). A seconds field is not included, so a six-field expression is not guessed.");
  }
  if (parts.length !== 5) throw new Error("Use five fields: minute hour day month weekday.");
  return {
    raw,
    minute: parseField(parts[0], 0, 59),
    hour: parseField(parts[1], 0, 23),
    dom: parseField(parts[2], 1, 31, undefined, true),
    month: parseField(parts[3], 1, 12, MONTHS),
    dow: parseField(parts[4], 0, 7, DAYS, true),
  };
}

export function explainCron(expr: CronExpr): string[] {
  const lines = [
    `Minute: ${describeField(expr.minute, (n) => String(n))}.`,
    `Hour: ${describeField(expr.hour, (n) => String(n).padStart(2, "0"))}.`,
    `Day of month: ${describeField(expr.dom, (n) => String(n))}.`,
    `Month: ${describeField(expr.month, (n) => MONTH_NAMES[n - 1] ?? String(n))}.`,
    `Day of week: ${describeField(normalizeDow(expr.dow), (n) => DAY_NAMES[n] ?? String(n))}.`,
  ];
  if (expr.dom !== "any" && expr.dow !== "any") {
    lines.push("Both day-of-month and day-of-week are restricted. A date matches if either one matches. That is the usual cron rule.");
  }
  return lines;
}

export function nextRuns(expr: CronExpr, from: Date, count: number): Date[] {
  const runs: Date[] = [];
  const cursor = new Date(from.getTime());
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);
  const limit = new Date(cursor.getTime());
  limit.setDate(limit.getDate() + 366);
  while (cursor < limit && runs.length < count) {
    if (matches(expr, cursor)) runs.push(new Date(cursor.getTime()));
    cursor.setMinutes(cursor.getMinutes() + 1);
  }
  if (runs.length === 0) throw new Error("No matching time in the next year.");
  return runs;
}

function matches(expr: CronExpr, date: Date): boolean {
  if (!has(expr.minute, date.getMinutes())) return false;
  if (!has(expr.hour, date.getHours())) return false;
  if (!has(expr.month, date.getMonth() + 1)) return false;
  const domOk = has(expr.dom, date.getDate());
  const dow = date.getDay();
  const dowOk = has(expr.dow, dow) || (dow === 0 && has(expr.dow, 7));
  if (expr.dom !== "any" && expr.dow !== "any") return domOk || dowOk;
  if (expr.dom !== "any") return domOk;
  if (expr.dow !== "any") return dowOk;
  return true;
}

function has(field: CronField, value: number): boolean {
  return field === "any" || field.includes(value);
}

function parseField(input: string, min: number, max: number, names?: Record<string, number>, allowQuestion = false): CronField {
  if (input === "*" || (allowQuestion && input === "?")) return "any";
  const values = new Set<number>();
  for (const part of input.split(",")) {
    if (!part) throw new Error(`Empty list item in "${input}".`);
    const [rangePart, stepPart] = splitStep(part);
    const step = stepPart == null ? 1 : Number(stepPart);
    if (!Number.isInteger(step) || step < 1) throw new Error(`Bad step in "${part}".`);
    let start = min;
    let end = max;
    if (rangePart !== "*") {
      if (rangePart.includes("-")) {
        const [left, right] = rangePart.split("-");
        if (!left || !right || rangePart.split("-").length !== 2) throw new Error(`Bad range "${part}".`);
        start = tokenValue(left, min, max, names);
        end = tokenValue(right, min, max, names);
      } else {
        start = tokenValue(rangePart, min, max, names);
        end = stepPart == null ? start : max;
      }
    }
    if (start > end || start < min || end > max) throw new Error(`"${part}" is outside ${min}–${max}.`);
    for (let value = start; value <= end; value += step) values.add(value);
  }
  return [...values].sort((a, b) => a - b);
}

function splitStep(part: string): [string, string | null] {
  const bits = part.split("/");
  if (bits.length > 2) throw new Error(`Bad step in "${part}".`);
  return [bits[0], bits[1] ?? null];
}

function tokenValue(token: string, min: number, max: number, names?: Record<string, number>): number {
  const named = names?.[token.toLowerCase()];
  const value = named ?? Number(token);
  if (!Number.isInteger(value) || value < min || value > max) throw new Error(`"${token}" is not valid here.`);
  return value;
}

function normalizeDow(field: CronField): CronField {
  if (field === "any") return field;
  const values = new Set(field.map((value) => (value === 7 ? 0 : value)));
  return [...values].sort((a, b) => a - b);
}

function describeField(field: CronField, label: (value: number) => string): string {
  if (field === "any") return "any";
  const sorted = [...field].sort((a, b) => a - b);
  const groups: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];
  const flush = (end: number) => {
    groups.push(start === end ? label(start) : `${label(start)}–${label(end)}`);
  };
  for (const value of sorted.slice(1)) {
    if (value === prev + 1) {
      prev = value;
      continue;
    }
    flush(prev);
    start = value;
    prev = value;
  }
  flush(prev);
  return groups.join(", ");
}
