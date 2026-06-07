import type { DailyRecord, RecordInput } from "./types";
import { calculateScore } from "./score";

const STORAGE_KEY = "medreset.records.v1";

export function todayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function readRecords() {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const records = JSON.parse(raw) as DailyRecord[];
    return records.sort((a, b) => a.date.localeCompare(b.date));
  } catch {
    return [];
  }
}

export function writeRecords(records: DailyRecord[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

export function upsertRecord(input: RecordInput) {
  const records = readRecords();
  const existing = records.find((record) => record.date === input.date);
  const previousRecord = records
    .filter((record) => record.date < input.date)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const calculated = calculateScore(input, previousRecord);
  const timestamp = new Date().toISOString();
  const nextRecord: DailyRecord = {
    ...existing,
    ...input,
    score: calculated.score,
    notes: calculated.notes,
    createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp
  };
  const nextRecords = [...records.filter((record) => record.date !== input.date), nextRecord].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  writeRecords(nextRecords);
  return nextRecords;
}

export function seedRecords() {
  const now = new Date();
  const seeded: DailyRecord[] = Array.from({ length: 10 }).map((_, index) => {
    const date = new Date(now);
    date.setDate(now.getDate() - (9 - index));
    const key = todayKey(date);
    const input: RecordInput = {
      date: key,
      morning: {
        sleepHours: [5.5, 6, 6.5, 4.5, 7, 6, 5, 7.5, 6.5, 6][index],
        sleepSatisfaction: [3, 3, 4, 2, 4, 3, 2, 5, 4, 3][index],
        wakeFatigue: [3, 3, 2, 5, 2, 3, 4, 2, 2, 3][index],
        plans:
          index === 3
            ? ["当直"]
            : index === 6
              ? ["手術", "会議"]
              : index === 8
                ? ["救急当番"]
                : ["外来"]
      },
      noon: {
        stress: [3, 3, 2, 5, 4, 3, 5, 2, 4, 3][index],
        irritation: [2, 3, 2, 4, 3, 3, 4, 2, 3, 3][index],
        focus: [3, 4, 4, 2, 3, 3, 2, 5, 3, 4][index],
        walked10min: [true, false, true, false, true, true, false, true, true, false][index],
        breathing30sec: [true, true, true, false, true, false, false, true, true, true][index]
      },
      night: {
        achievement: [3, 3, 4, 2, 4, 3, 3, 5, 4, 3][index],
        detachedFromWork: [3, 3, 4, 1, 3, 3, 2, 4, 3, 3][index],
        bathed: [true, true, true, false, true, true, true, true, true, false][index],
        todos: ["確認", "返信", "準備"],
        phoneMinutes: [45, 70, 30, 130, 55, 60, 110, 25, 65, 50][index]
      }
    };
    const previousInput = index > 0 ? seededRecordFromInput(key, input) : undefined;
    const calculated = calculateScore(input, previousInput);

    return {
      ...input,
      score: calculated.score,
      notes: calculated.notes,
      createdAt: new Date(date).toISOString(),
      updatedAt: new Date(date).toISOString()
    };
  });

  for (let index = 1; index < seeded.length; index += 1) {
    const recalculated = calculateScore(seeded[index], seeded[index - 1]);
    seeded[index] = {
      ...seeded[index],
      score: recalculated.score,
      notes: recalculated.notes
    };
  }

  writeRecords(seeded);
  return seeded;
}

function seededRecordFromInput(date: string, input: RecordInput): DailyRecord {
  const calculated = calculateScore(input);
  const timestamp = new Date().toISOString();

  return {
    ...input,
    date,
    score: calculated.score,
    notes: calculated.notes,
    createdAt: timestamp,
    updatedAt: timestamp
  };
}
