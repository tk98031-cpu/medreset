import type { DailyRecord, RecordInput } from "./types";

const clampScore = (score: number) => Math.max(0, Math.min(100, Math.round(score)));

export function calculateScore(input: RecordInput, previousRecord?: DailyRecord) {
  let score = 76;
  const notes: string[] = [];

  if (previousRecord?.morning?.plans.includes("当直")) {
    score -= 8;
    notes.push("回復モード: 前日当直のため負荷を低めに扱う日です。");
  }

  if (input.morning) {
    const { sleepHours, sleepSatisfaction, wakeFatigue, plans } = input.morning;

    if (sleepHours < 5) {
      score -= 16;
      notes.push("睡眠不足の影響が大きい状態です。");
    } else if (sleepHours < 6) {
      score -= 9;
    } else if (sleepHours >= 7) {
      score += 5;
    }

    score += (sleepSatisfaction - 3) * 4;
    score -= (wakeFatigue - 3) * 5;

    if (plans.includes("手術")) {
      score -= 6;
      notes.push("手術日のためストレス負荷を高めに評価しています。");
    }
    if (plans.includes("救急当番")) {
      score -= 7;
      notes.push("救急当番日のため交感神経負荷を高めに評価しています。");
    }
    if (plans.includes("会議")) {
      score -= 3;
      notes.push("会議負荷: 判断疲労と対人調整の負荷があります。");
    }
    if (plans.includes("当直")) {
      score -= 5;
      notes.push("当直日は翌日に回復モードを表示します。");
    }
  }

  if (input.noon) {
    const { stress, irritation, focus, walked10min, breathing30sec } = input.noon;
    score -= (stress - 3) * 6;
    score -= (irritation - 3) * 5;
    score += (focus - 3) * 4;

    if (walked10min) score += 8;
    if (breathing30sec) score += 6;
  }

  if (input.night) {
    const { achievement, detachedFromWork, bathed, todos, phoneMinutes } = input.night;
    score += (achievement - 3) * 3;
    score += (detachedFromWork - 3) * 4;

    if (bathed) score += 6;
    if (todos.filter(Boolean).length > 0) score += 5;

    if (phoneMinutes > 120) {
      score -= 12;
      notes.push("夜のスマホ時間が長く、睡眠準備を妨げる可能性があります。");
    } else if (phoneMinutes > 60) {
      score -= 7;
    } else if (phoneMinutes <= 30) {
      score += 4;
    }
  }

  const normalized = clampScore(score);
  if (normalized >= 82) notes.push("副交感神経優位へ戻しやすい状態です。");
  if (normalized < 55) notes.push("短い休息か業務後の遮断を優先してください。");

  return {
    score: normalized,
    notes
  };
}

export function scoreLabel(score: number) {
  if (score >= 82) return "安定";
  if (score >= 68) return "注意";
  if (score >= 52) return "負荷高め";
  return "回復優先";
}
