"use client";

import { useEffect, useMemo, useState } from "react";
import { calculateScore, scoreLabel } from "@/lib/score";
import { readRecords, seedRecords, todayKey, upsertRecord } from "@/lib/storage";
import type { DailyRecord, MorningCheck, NightReset, NoonReset, PlanType, RecordInput } from "@/lib/types";

type Screen = "home" | "morning" | "noon" | "night" | "records" | "trend";

const plans: PlanType[] = ["外来", "手術", "当直", "会議", "救急当番"];
const navItems: { key: Screen; label: string }[] = [
  { key: "home", label: "ホーム" },
  { key: "morning", label: "朝" },
  { key: "noon", label: "昼" },
  { key: "night", label: "夜" },
  { key: "records", label: "記録" },
  { key: "trend", label: "推移" }
];

const defaultMorning: MorningCheck = {
  sleepHours: 6,
  sleepSatisfaction: 3,
  wakeFatigue: 3,
  plans: ["外来"]
};

const defaultNoon: NoonReset = {
  stress: 3,
  irritation: 3,
  focus: 3,
  walked10min: false,
  breathing30sec: false
};

const defaultNight: NightReset = {
  achievement: 3,
  detachedFromWork: 3,
  bathed: false,
  todos: ["", "", ""],
  phoneMinutes: 60
};

export default function Home() {
  const [screen, setScreen] = useState<Screen>("home");
  const [records, setRecords] = useState<DailyRecord[]>([]);
  const [date, setDate] = useState(todayKey());

  const currentRecord = useMemo(() => records.find((record) => record.date === date), [records, date]);
  const previousRecord = useMemo(
    () => records.filter((record) => record.date < date).sort((a, b) => b.date.localeCompare(a.date))[0],
    [records, date]
  );
  const activeInput: RecordInput = {
    date,
    morning: currentRecord?.morning,
    noon: currentRecord?.noon,
    night: currentRecord?.night
  };
  const preview = calculateScore(activeInput, previousRecord);
  const latestRecord = records[records.length - 1];
  const recoveryMode = Boolean(previousRecord?.morning?.plans.includes("当直"));

  useEffect(() => {
    const stored = readRecords();
    // localStorage is only available after client mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRecords(stored.length > 0 ? stored : seedRecords());
  }, []);

  const savePartial = (partial: Partial<RecordInput>) => {
    const nextRecords = upsertRecord({
      date,
      morning: currentRecord?.morning,
      noon: currentRecord?.noon,
      night: currentRecord?.night,
      ...partial
    });
    setRecords(nextRecords);
    setScreen("home");
  };

  return (
    <main className="min-h-screen bg-med-surface">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-4 pb-28 pt-[max(env(safe-area-inset-top),1.25rem)]">
        <header className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-med-teal">MedReset</p>
            <h1 className="mt-1 text-2xl font-semibold text-med-ink">自律神経チェック</h1>
          </div>
          <label className="text-right text-xs text-med-muted">
            記録日
            <input
              className="mt-1 h-11 w-36 rounded-md border border-med-line bg-white px-2 text-base text-med-ink"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </label>
        </header>

        {screen === "home" && (
          <HomeScreen
            latestRecord={latestRecord}
            currentScore={preview.score}
            recoveryMode={recoveryMode}
            notes={preview.notes}
            onNavigate={setScreen}
          />
        )}
        {screen === "morning" && (
          <MorningScreen initialValue={currentRecord?.morning ?? defaultMorning} onSave={(morning) => savePartial({ morning })} />
        )}
        {screen === "noon" && (
          <NoonScreen initialValue={currentRecord?.noon ?? defaultNoon} onSave={(noon) => savePartial({ noon })} />
        )}
        {screen === "night" && (
          <NightScreen initialValue={currentRecord?.night ?? defaultNight} onSave={(night) => savePartial({ night })} />
        )}
        {screen === "records" && <RecordsScreen records={[...records].reverse()} />}
        {screen === "trend" && <TrendScreen records={records} />}
      </div>
      <BottomNav active={screen} onChange={setScreen} />
    </main>
  );
}

function HomeScreen({
  latestRecord,
  currentScore,
  recoveryMode,
  notes,
  onNavigate
}: {
  latestRecord?: DailyRecord;
  currentScore: number;
  recoveryMode: boolean;
  notes: string[];
  onNavigate: (screen: Screen) => void;
}) {
  return (
    <section className="space-y-4">
      <div className="rounded-lg border border-med-line bg-med-card p-5 shadow-soft">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-sm text-med-muted">今日の自律神経スコア</p>
            <p className="mt-2 text-5xl font-semibold text-med-ink">{currentScore}</p>
          </div>
          <span className={badgeClass(currentScore)}>{scoreLabel(currentScore)}</span>
        </div>
        <div className="mt-5 h-2 rounded-full bg-slate-100">
          <div className="h-2 rounded-full bg-med-teal" style={{ width: `${currentScore}%` }} />
        </div>
      </div>

      {recoveryMode && (
        <div className="rounded-lg border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900">
          回復モード: 前日当直の翌日です。昼は歩行か呼吸法のどちらか一つだけで十分です。
        </div>
      )}

      <div className="grid grid-cols-1 gap-3">
        <ActionCard title="朝チェック" detail="睡眠と今日の予定を記録" action="開始" onClick={() => onNavigate("morning")} />
        <ActionCard title="昼リセット" detail="ストレスを短時間で補正" action="開始" onClick={() => onNavigate("noon")} />
        <ActionCard title="夜リセット" detail="仕事から離れる準備" action="開始" onClick={() => onNavigate("night")} />
      </div>

      <div className="rounded-lg border border-med-line bg-white p-4">
        <p className="text-sm font-semibold text-med-ink">今日の評価</p>
        <ul className="mt-2 space-y-1 text-sm text-med-muted">
          {(notes.length > 0 ? notes : ["入力が増えると評価コメントが更新されます。"]).map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </div>

      {latestRecord && (
        <p className="text-center text-xs text-med-muted">
          最終記録: {latestRecord.date} / {latestRecord.score}点
        </p>
      )}
    </section>
  );
}

function MorningScreen({ initialValue, onSave }: { initialValue: MorningCheck; onSave: (value: MorningCheck) => void }) {
  const [value, setValue] = useState(initialValue);

  return (
    <FormCard title="朝チェック" action="朝の状態を保存" onSubmit={() => onSave(value)}>
      <RangeField
        label="睡眠時間"
        value={value.sleepHours}
        min={3}
        max={9}
        step={0.5}
        suffix="時間"
        onChange={(sleepHours) => setValue({ ...value, sleepHours })}
      />
      <RangeField
        label="睡眠満足度"
        value={value.sleepSatisfaction}
        min={1}
        max={5}
        onChange={(sleepSatisfaction) => setValue({ ...value, sleepSatisfaction })}
      />
      <RangeField
        label="起床時疲労感"
        value={value.wakeFatigue}
        min={1}
        max={5}
        onChange={(wakeFatigue) => setValue({ ...value, wakeFatigue })}
      />
      <div>
        <p className="mb-2 text-sm font-medium text-med-ink">今日の予定</p>
        <div className="grid grid-cols-2 gap-2">
          {plans.map((plan) => {
            const active = value.plans.includes(plan);
            return (
              <button
                key={plan}
                className={`min-h-12 rounded-md border px-3 py-3 text-sm font-medium ${
                  active ? "border-med-teal bg-teal-50 text-med-teal" : "border-med-line bg-white text-med-muted"
                }`}
                type="button"
                onClick={() =>
                  setValue({
                    ...value,
                    plans: active ? value.plans.filter((item) => item !== plan) : [...value.plans, plan]
                  })
                }
              >
                {plan}
              </button>
            );
          })}
        </div>
      </div>
    </FormCard>
  );
}

function NoonScreen({ initialValue, onSave }: { initialValue: NoonReset; onSave: (value: NoonReset) => void }) {
  const [value, setValue] = useState(initialValue);

  return (
    <FormCard title="昼リセット" action="昼の状態を保存" onSubmit={() => onSave(value)}>
      <RangeField label="ストレス" value={value.stress} min={1} max={5} onChange={(stress) => setValue({ ...value, stress })} />
      <RangeField
        label="イライラ"
        value={value.irritation}
        min={1}
        max={5}
        onChange={(irritation) => setValue({ ...value, irritation })}
      />
      <RangeField label="集中力" value={value.focus} min={1} max={5} onChange={(focus) => setValue({ ...value, focus })} />
      <ToggleField
        label="10分歩行した"
        checked={value.walked10min}
        onChange={(walked10min) => setValue({ ...value, walked10min })}
      />
      <ToggleField
        label="30秒呼吸法を実施した"
        checked={value.breathing30sec}
        onChange={(breathing30sec) => setValue({ ...value, breathing30sec })}
      />
    </FormCard>
  );
}

function NightScreen({ initialValue, onSave }: { initialValue: NightReset; onSave: (value: NightReset) => void }) {
  const [value, setValue] = useState(initialValue);

  const updateTodo = (index: number, todo: string) => {
    const todos = [...value.todos];
    todos[index] = todo;
    setValue({ ...value, todos });
  };

  return (
    <FormCard title="夜リセット" action="夜の状態を保存" onSubmit={() => onSave(value)}>
      <RangeField
        label="今日の達成感"
        value={value.achievement}
        min={1}
        max={5}
        onChange={(achievement) => setValue({ ...value, achievement })}
      />
      <RangeField
        label="仕事から頭が離れている"
        value={value.detachedFromWork}
        min={1}
        max={5}
        onChange={(detachedFromWork) => setValue({ ...value, detachedFromWork })}
      />
      <ToggleField label="入浴した" checked={value.bathed} onChange={(bathed) => setValue({ ...value, bathed })} />
      <div className="space-y-2">
        <p className="text-sm font-medium text-med-ink">明日のToDo 3つだけ</p>
        {[0, 1, 2].map((index) => (
          <input
            key={index}
            className="min-h-12 w-full rounded-md border border-med-line bg-white px-3 py-3 text-base outline-none focus:border-med-teal"
            placeholder={`ToDo ${index + 1}`}
            value={value.todos[index] ?? ""}
            onChange={(event) => updateTodo(index, event.target.value)}
          />
        ))}
      </div>
      <RangeField
        label="夜のスマホ時間"
        value={value.phoneMinutes}
        min={0}
        max={180}
        step={10}
        suffix="分"
        onChange={(phoneMinutes) => setValue({ ...value, phoneMinutes })}
      />
    </FormCard>
  );
}

function RecordsScreen({ records }: { records: DailyRecord[] }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-med-ink">記録一覧</h2>
      {records.map((record) => (
        <article key={record.date} className="rounded-lg border border-med-line bg-white p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-med-ink">{record.date}</p>
              <p className="mt-1 text-xs text-med-muted">{record.morning?.plans.join(" / ") || "予定未入力"}</p>
            </div>
            <span className={badgeClass(record.score)}>{record.score}点</span>
          </div>
          {record.notes.length > 0 && <p className="mt-3 text-sm text-med-muted">{record.notes[0]}</p>}
        </article>
      ))}
    </section>
  );
}

function TrendScreen({ records }: { records: DailyRecord[] }) {
  const recent = records.slice(-14);
  const points = recent.map((record, index) => {
    const x = recent.length === 1 ? 150 : 20 + (index * 260) / (recent.length - 1);
    const y = 120 - record.score;
    return `${x},${y}`;
  });

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold text-med-ink">スコア推移</h2>
      <div className="rounded-lg border border-med-line bg-white p-4">
        <svg className="h-44 w-full" viewBox="0 0 300 140" role="img" aria-label="直近14日のスコア推移">
          {[40, 60, 80, 100].map((line) => (
            <g key={line}>
              <line x1="20" x2="280" y1={120 - line} y2={120 - line} stroke="#dbe4ea" strokeWidth="1" />
              <text x="0" y={124 - line} fill="#64748b" fontSize="9">
                {line}
              </text>
            </g>
          ))}
          {points.length > 1 && <polyline fill="none" points={points.join(" ")} stroke="#167f7b" strokeWidth="4" strokeLinecap="round" />}
          {recent.map((record, index) => {
            const [x, y] = points[index].split(",").map(Number);
            return <circle key={record.date} cx={x} cy={y} r="4" fill="#2d6cdf" />;
          })}
        </svg>
        <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-med-muted">
          {recent.slice(-3).map((record) => (
            <div key={record.date} className="rounded-md bg-med-surface p-2">
              <p>{record.date.slice(5)}</p>
              <p className="font-semibold text-med-ink">{record.score}点</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ActionCard({
  title,
  detail,
  action,
  onClick
}: {
  title: string;
  detail: string;
  action: string;
  onClick: () => void;
}) {
  return (
    <button className="min-h-20 rounded-lg border border-med-line bg-white p-4 text-left shadow-soft" type="button" onClick={onClick}>
      <span className="flex items-center justify-between">
        <span>
          <span className="block font-semibold text-med-ink">{title}</span>
          <span className="mt-1 block text-sm text-med-muted">{detail}</span>
        </span>
        <span className="rounded-md bg-med-teal px-3 py-2 text-sm font-semibold text-white">{action}</span>
      </span>
    </button>
  );
}

function FormCard({
  title,
  action,
  onSubmit,
  children
}: {
  title: string;
  action: string;
  onSubmit: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-med-line bg-white p-5 shadow-soft">
      <h2 className="text-lg font-semibold text-med-ink">{title}</h2>
      <div className="mt-5 space-y-5">{children}</div>
      <button className="mt-6 min-h-14 w-full rounded-md bg-med-teal px-4 py-4 font-semibold text-white" type="button" onClick={onSubmit}>
        {action}
      </button>
    </section>
  );
}

function RangeField({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = "",
  onChange
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex items-center justify-between text-sm font-medium text-med-ink">
        {label}
        <span className="text-base font-semibold text-med-teal">
          {value}
          {suffix}
        </span>
      </span>
      <input
        className="mt-3 w-full"
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function ToggleField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <button
      className={`flex w-full items-center justify-between rounded-md border px-4 py-4 ${
        checked ? "border-med-teal bg-teal-50 text-med-teal" : "border-med-line bg-white text-med-ink"
      }`}
      type="button"
      onClick={() => onChange(!checked)}
    >
      <span className="text-sm font-medium">{label}</span>
      <span className={`h-6 w-11 rounded-full p-1 transition ${checked ? "bg-med-teal" : "bg-slate-300"}`}>
        <span className={`block h-4 w-4 rounded-full bg-white transition ${checked ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

function BottomNav({ active, onChange }: { active: Screen; onChange: (screen: Screen) => void }) {
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 border-t border-med-line bg-white/95 px-2 pt-2 backdrop-blur">
      <div className="mx-auto grid max-w-md grid-cols-6 gap-1">
        {navItems.map((item) => (
          <button
            key={item.key}
            className={`min-h-12 rounded-md px-1 py-2 text-xs font-semibold ${
              active === item.key ? "bg-teal-50 text-med-teal" : "text-med-muted"
            }`}
            type="button"
            onClick={() => onChange(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </nav>
  );
}

function badgeClass(score: number) {
  if (score >= 82) return "rounded-md bg-teal-50 px-3 py-2 text-sm font-semibold text-med-teal";
  if (score >= 68) return "rounded-md bg-sky-50 px-3 py-2 text-sm font-semibold text-med-blue";
  if (score >= 52) return "rounded-md bg-amber-50 px-3 py-2 text-sm font-semibold text-med-amber";
  return "rounded-md bg-rose-50 px-3 py-2 text-sm font-semibold text-med-rose";
}
