export type PlanType = "外来" | "手術" | "当直" | "会議" | "救急当番";

export type MorningCheck = {
  sleepHours: number;
  sleepSatisfaction: number;
  wakeFatigue: number;
  plans: PlanType[];
};

export type NoonReset = {
  stress: number;
  irritation: number;
  focus: number;
  walked10min: boolean;
  breathing30sec: boolean;
};

export type NightReset = {
  achievement: number;
  detachedFromWork: number;
  bathed: boolean;
  todos: string[];
  phoneMinutes: number;
};

export type DailyRecord = {
  date: string;
  morning?: MorningCheck;
  noon?: NoonReset;
  night?: NightReset;
  score: number;
  notes: string[];
  createdAt: string;
  updatedAt: string;
};

export type RecordInput = Omit<DailyRecord, "score" | "notes" | "createdAt" | "updatedAt">;
