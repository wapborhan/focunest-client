"use client";
import { useEffect, useState } from "react";
import { Minus, Pause, Play, Plus } from "lucide-react";
import { LABELS } from "@/lib/ibadat/constants";

function formatTimer(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function ReadingTimerCard({
  activeBook,
  goalMin,
  selectedBookTodayMin,
  selectedBookGoalPct,
  lang,
  saving,
  onUseMinutes,
  onUpdateGoal,
}) {
  const t = LABELS[lang];
  const r = t.reading;
  const targetSec = goalMin * 60;

  const [timerMode, setTimerMode] = useState("stopwatch");
  const [running, setRunning] = useState(false);
  const [stopwatchSec, setStopwatchSec] = useState(0);
  const [remainingSec, setRemainingSec] = useState(targetSec);
  const [goalInput, setGoalInput] = useState(String(goalMin));

  useEffect(() => {
    setGoalInput(String(goalMin));
  }, [goalMin]);

  useEffect(() => {
    setRunning(false);
    setStopwatchSec(0);
    setRemainingSec(targetSec);
  }, [activeBook?.id, targetSec]);

  useEffect(() => {
    if (!activeBook && running) setRunning(false);
  }, [activeBook, running]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      if (timerMode === "stopwatch") {
        setStopwatchSec((s) => s + 1);
      } else {
        setRemainingSec((s) => {
          if (s <= 1) {
            setRunning(false);
            return 0;
          }
          return s - 1;
        });
      }
    }, 1000);
    return () => clearInterval(id);
  }, [running, timerMode]);

  const displayedSec = timerMode === "stopwatch" ? stopwatchSec : remainingSec;
  const elapsedSec =
    timerMode === "stopwatch"
      ? stopwatchSec
      : Math.max(0, targetSec - remainingSec);

  const ringRadius = 36;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - selectedBookGoalPct / 100);

  return (
    <div className="space-y-4">
      <section className="card p-4 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          {r.timer}
        </p>
        <p className="mt-1 truncate text-xs text-muted">
          {activeBook
            ? activeBook.title
            : lang === "bn"
              ? "আগে একটি বই নির্বাচন করুন"
              : "Select a book first"}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-surface-2 p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setTimerMode("stopwatch");
            }}
            className={`rounded-lg px-2 py-1.5 transition ${
              timerMode === "stopwatch"
                ? "bg-surface text-primary shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            {lang === "bn" ? "০০:০০ থেকে" : "From 00:00"}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setTimerMode("goal");
            }}
            className={`rounded-lg px-2 py-1.5 transition ${
              timerMode === "goal"
                ? "bg-surface text-primary shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            {lang === "bn" ? `লক্ষ্য (${goalMin} মি.)` : `Goal (${goalMin}m)`}
          </button>
        </div>
        <p className="my-3 text-4xl font-bold tabular-nums tracking-tight text-primary">
          {formatTimer(displayedSec)}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            disabled={(!activeBook && !running) || (timerMode === "goal" && remainingSec === 0)}
            onClick={() => {
              if (!activeBook && !running) return;
              setRunning((v) => !v);
            }}
            className="btn btn-primary"
          >
            {running ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}
            {running ? r.pauseTimer : r.startTimer}
          </button>
          <button
            type="button"
            disabled={elapsedSec === 0}
            onClick={() => {
              setRunning(false);
              onUseMinutes(String(Math.max(1, Math.round(elapsedSec / 60))));
              if (timerMode === "stopwatch") setStopwatchSec(0);
              else setRemainingSec(targetSec);
            }}
            className="btn btn-ghost"
          >
            {r.useTimer}
          </button>
        </div>
      </section>

      <section className="card p-4 space-y-3">
        <div className="flex items-center gap-3.5">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 88 88" aria-hidden>
              <circle
                cx="44"
                cy="44"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="7"
                className="text-line"
              />
              {selectedBookGoalPct > 0 && (
                <circle
                  cx="44"
                  cy="44"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  className="text-primary transition-all duration-500"
                />
              )}
            </svg>
            <span className="absolute text-sm font-bold tabular-nums text-ink">
              {selectedBookGoalPct}%
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              {r.dailyGoal}
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-ink">
              {activeBook ? activeBook.title : r.todayMinutes}
            </p>
            <p className="text-xs tabular-nums text-muted">
              {selectedBookTodayMin} / {goalMin} min
            </p>
          </div>
        </div>

        <div>
          <label className="lbl" htmlFor="reading-daily-goal">
            {r.dailyGoal}
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={saving || goalMin <= 1}
              aria-label="Decrease reading goal"
              onClick={() => {
                const next = Math.max(1, goalMin - 5);
                setGoalInput(String(next));
                if (next !== goalMin) onUpdateGoal(next);
              }}
              className="btn btn-ghost shrink-0 px-2.5 py-2"
            >
              <Minus size={15} aria-hidden />
            </button>
            <input
              id="reading-daily-goal"
              type="number"
              min={1}
              max={600}
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              className="field text-center tabular-nums"
            />
            <button
              type="button"
              disabled={saving || goalMin >= 600}
              aria-label="Increase reading goal"
              onClick={() => {
                const next = Math.min(600, goalMin + 5);
                setGoalInput(String(next));
                if (next !== goalMin) onUpdateGoal(next);
              }}
              className="btn btn-ghost shrink-0 px-2.5 py-2"
            >
              <Plus size={15} aria-hidden />
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                const g = Math.max(1, Math.min(600, parseInt(goalInput, 10) || 0));
                if (g > 0) onUpdateGoal(g);
              }}
              className="btn btn-primary shrink-0"
            >
              {t.common.save}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
