import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cable,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Droplets,
  Eye,
  EyeOff,
  Flame,
  Hand,
  Hammer,
  Layers,
  Moon,
  Music,
  Palette,
  Pin,
  Play,
  Power,
  Radar,
  ShieldAlert,
  Sliders,
  Sparkles,
  Square,
  Sun,
  Thermometer,
  Trash2,
  Volume2,
  Wand2,
  Wind,
  X,
} from 'lucide-react';
import { MICROBIT_TERMINALS, MISSION_THEME_META, WORKBENCH_MISSIONS } from '../data/missions';
import { getMissionBreadboardSlots } from '../data/breadboardSlots';
import { playLabSound, playToneNote, useLabStore } from '../store/useLabStore';
import { BreadboardGuide } from './BreadboardGuide';
import type { MissionTheme } from '../types/microbit';

const BUZZER_NOTES = [
  { label: 'ド', freq: 523.25 },
  { label: 'レ', freq: 587.33 },
  { label: 'ミ', freq: 659.25 },
  { label: 'ファ', freq: 698.46 },
  { label: 'ソ', freq: 783.99 },
  { label: 'ラ', freq: 880.0 },
  { label: 'シ', freq: 987.77 },
  { label: 'ド↑', freq: 1046.5 },
];

const THEME_KEYS: MissionTheme[] = ['led', 'sound-display', 'motor', 'analog', 'detect', 'iot'];

export const WorkbenchPanel: React.FC = () => {
  const activeMissionId = useLabStore((s) => s.activeMissionId);
  const insertedSlots = useLabStore((s) => s.insertedSlots);
  const showBreadboardXray = useLabStore((s) => s.showBreadboardXray);
  const wires = useLabStore((s) => s.wires);
  const pendingTerminalId = useLabStore((s) => s.pendingTerminalId);
  const isRunning = useLabStore((s) => s.isRunning);
  const completedMissions = useLabStore((s) => s.completedMissions);
  const soundEnabled = useLabStore((s) => s.soundEnabled);

  const servoAngle = useLabStore((s) => s.servoAngle);
  const servoAngle2 = useLabStore((s) => s.servoAngle2);
  const servoAutoSweep = useLabStore((s) => s.servoAutoSweep);
  const ambientLight = useLabStore((s) => s.ambientLight);
  const trafficPhase = useLabStore((s) => s.trafficPhase);
  const trafficAuto = useLabStore((s) => s.trafficAuto);
  const extButtonPressed = useLabStore((s) => s.extButtonPressed);
  const potValue = useLabStore((s) => s.potValue);
  const rgbState = useLabStore((s) => s.rgbState);
  const distanceCm = useLabStore((s) => s.distanceCm);
  const soilMoisture = useLabStore((s) => s.soilMoisture);
  const simLevel = useLabStore((s) => s.simLevel);
  const simToggle = useLabStore((s) => s.simToggle);
  const simMode = useLabStore((s) => s.simMode);

  const selectMission = useLabStore((s) => s.selectMission);
  const insertBreadboardSlot = useLabStore((s) => s.insertBreadboardSlot);
  const removeBreadboardSlot = useLabStore((s) => s.removeBreadboardSlot);
  const insertAllBreadboardSlots = useLabStore((s) => s.insertAllBreadboardSlots);
  const toggleBreadboardXray = useLabStore((s) => s.toggleBreadboardXray);
  const cancelPendingTerminal = useLabStore((s) => s.cancelPendingTerminal);
  const removeWire = useLabStore((s) => s.removeWire);
  const clearWires = useLabStore((s) => s.clearWires);
  const applySampleWires = useLabStore((s) => s.applySampleWires);
  const toggleRunCircuit = useLabStore((s) => s.toggleRunCircuit);
  const setServoAngle = useLabStore((s) => s.setServoAngle);
  const setServoAngle2 = useLabStore((s) => s.setServoAngle2);
  const setServoAutoSweep = useLabStore((s) => s.setServoAutoSweep);
  const setAmbientLight = useLabStore((s) => s.setAmbientLight);
  const setTrafficPhase = useLabStore((s) => s.setTrafficPhase);
  const setTrafficAuto = useLabStore((s) => s.setTrafficAuto);
  const setExtButtonPressed = useLabStore((s) => s.setExtButtonPressed);
  const setPotValue = useLabStore((s) => s.setPotValue);
  const toggleRgbChannel = useLabStore((s) => s.toggleRgbChannel);
  const setRgbPreset = useLabStore((s) => s.setRgbPreset);
  const setDistanceCm = useLabStore((s) => s.setDistanceCm);
  const setSoilMoisture = useLabStore((s) => s.setSoilMoisture);
  const setSimLevel = useLabStore((s) => s.setSimLevel);
  const setSimToggle = useLabStore((s) => s.setSimToggle);
  const setSimMode = useLabStore((s) => s.setSimMode);

  const [themeFilter, setThemeFilter] = useState<'all' | MissionTheme>('all');
  const [diffFilter, setDiffFilter] = useState<'all' | '初級' | '中級' | 'チャレンジ'>('all');
  const [subTab, setSubTab] = useState<'sim' | 'breadboard' | 'build'>('sim');

  const missionIndex = Math.max(
    0,
    WORKBENCH_MISSIONS.findIndex((m) => m.id === activeMissionId)
  );
  const mission = WORKBENCH_MISSIONS[missionIndex] ?? WORKBENCH_MISSIONS[0];

  const missionSlots = useMemo(() => getMissionBreadboardSlots(mission), [mission]);
  const insertedCount = useMemo(
    () => missionSlots.filter((s) => insertedSlots.includes(s.slotId)).length,
    [missionSlots, insertedSlots]
  );
  const allSlotsInserted = insertedCount === missionSlots.length;

  const filteredMissions = useMemo(
    () =>
      WORKBENCH_MISSIONS.filter((m) => {
        if (themeFilter !== 'all' && m.theme !== themeFilter) return false;
        if (diffFilter !== 'all' && m.difficulty !== diffFilter) return false;
        return true;
      }),
    [themeFilter, diffFilter]
  );

  const diagnostic = useMemo(() => mission.validate(wires), [mission, wires]);

  const terminalLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of [...MICROBIT_TERMINALS, ...mission.externalTerminals]) {
      map.set(t.id, t.shortLabel);
    }
    return map;
  }, [mission]);

  const diagStyles = {
    ok: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100',
    warning: 'border-amber-400/50 bg-amber-400/15 text-amber-100',
    danger: 'border-rose-500/60 bg-rose-500/20 text-rose-100',
    incomplete: 'border-slate-700 bg-slate-900/80 text-slate-200',
  }[diagnostic.severity];

  const clearPct = Math.round((completedMissions.length / WORKBENCH_MISSIONS.length) * 100);
  const themeMeta = MISSION_THEME_META[mission.theme];

  const goPrev = () => {
    const prevIdx = (missionIndex - 1 + WORKBENCH_MISSIONS.length) % WORKBENCH_MISSIONS.length;
    selectMission(WORKBENCH_MISSIONS[prevIdx].id);
  };
  const goNext = () => {
    const nextIdx = (missionIndex + 1) % WORKBENCH_MISSIONS.length;
    selectMission(WORKBENCH_MISSIONS[nextIdx].id);
  };

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto lab-scroll p-4">
      {/* ブロック1：ゴール＆全30ミッション・カリキュラム選択 */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-extrabold text-emerald-300">
            シミュレーター → 実物工作
          </span>
          <span className="text-xs font-extrabold text-emerald-400">
            クリア {completedMissions.length} / {WORKBENCH_MISSIONS.length}
          </span>
        </div>
        <h2 className="mt-1.5 text-base font-extrabold text-white">
          全30実験を配線して実物工作へ！
        </h2>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div className="h-full rounded-full bg-emerald-400 transition-all duration-300" style={{ width: `${clearPct}%` }} />
        </div>

        {/* テーマフィルタ（6分野） */}
        <div className="mt-2.5 flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setThemeFilter('all')}
            className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
              themeFilter === 'all' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            全30
          </button>
          {THEME_KEYS.map((tk) => (
            <button
              key={tk}
              type="button"
              onClick={() => setThemeFilter(tk)}
              className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                themeFilter === tk ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {MISSION_THEME_META[tk].shortLabel}
            </button>
          ))}
        </div>

        {/* 難易度フィルタ */}
        <div className="mt-1.5 flex gap-1 rounded-lg bg-slate-950 p-0.5 text-[10px]">
          {(['all', '初級', '中級', 'チャレンジ'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setDiffFilter(lvl)}
              className={`flex-1 rounded-md py-1 font-bold transition ${
                diffFilter === lvl ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {lvl === 'all' ? '全レベル' : lvl}
            </button>
          ))}
        </div>

        {/* ミッション一覧（スクロール可） */}
        <div className="mt-2 grid max-h-36 grid-cols-2 gap-1.5 overflow-y-auto lab-scroll pr-0.5">
          {filteredMissions.map((m) => {
            const active = m.id === mission.id;
            const cleared = completedMissions.includes(m.id);
            return (
              <button
                key={m.id}
                id={`wb-mission-${m.number}`}
                type="button"
                onClick={() => selectMission(m.id)}
                className={`flex items-center justify-between rounded-xl border px-2 py-1.5 text-left text-[11px] font-bold transition ${
                  active
                    ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:bg-slate-800'
                }`}
              >
                <span className="truncate">
                  {m.number}. {m.shortTitle}
                </span>
                {cleared && <CheckCircle2 className="ml-1 h-3.5 w-3.5 shrink-0 text-emerald-400" />}
              </button>
            );
          })}
        </div>

        {/* 前へ・次へ クイック送り */}
        <div className="mt-2 flex items-center justify-between border-t border-slate-800/80 pt-2 text-[11px]">
          <button
            type="button"
            onClick={goPrev}
            className="flex items-center gap-0.5 rounded-lg bg-slate-800 px-2 py-1 font-bold text-slate-300 hover:bg-slate-700"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> 前の実験
          </button>
          <span className="font-mono font-bold text-slate-400">
            M{mission.number} / {WORKBENCH_MISSIONS.length}
          </span>
          <button
            type="button"
            onClick={goNext}
            className="flex items-center gap-0.5 rounded-lg bg-slate-800 px-2 py-1 font-bold text-slate-300 hover:bg-slate-700"
          >
            次の実験 <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* ブロック2：ステップ切替タブ（①挿す＆配線 / ②ブレッドボード / ③実際に作ろう） */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-slate-900/90 p-1">
        <button
          id="wb-tab-sim"
          type="button"
          onClick={() => setSubTab('sim')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-extrabold transition ${
            subTab === 'sim' ? 'bg-emerald-500 text-slate-950 shadow' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Cable className="h-3.5 w-3.5 shrink-0" /> ① 挿す＆配線
        </button>
        <button
          id="wb-tab-breadboard"
          type="button"
          onClick={() => setSubTab('breadboard')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-extrabold transition ${
            subTab === 'breadboard' ? 'bg-sky-400 text-slate-950 shadow' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Layers className="h-3.5 w-3.5 shrink-0" /> ② しくみ解説
        </button>
        <button
          id="wb-tab-build"
          type="button"
          onClick={() => setSubTab('build')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-extrabold transition ${
            subTab === 'build' ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Hammer className="h-3.5 w-3.5 shrink-0" /> ③ 実際に作ろう
        </button>
      </div>

      {subTab === 'breadboard' ? (
        <BreadboardGuide />
      ) : subTab === 'build' ? (
        <section className="rounded-2xl border border-amber-400/35 bg-[#141D2A] p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-amber-400/20 px-2 py-0.5 text-[11px] font-extrabold text-amber-300">
              実物工作 M{mission.number}
            </span>
            <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${themeMeta.badgeClass}`}>
              {themeMeta.label}
            </span>
          </div>
          <h3 className="text-base font-extrabold text-white">{mission.title}</h3>

          <div>
            <div className="text-xs font-extrabold text-emerald-300">① 準備するもの</div>
            <ul className="mt-1.5 space-y-1.5">
              {mission.realParts.map((rp, i) => (
                <li
                  key={i}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-100">{rp.name}</div>
                    {rp.note && <div className="mt-0.5 text-[11px] text-slate-400">{rp.note}</div>}
                  </div>
                  <span className="shrink-0 rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                    {rp.qty}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="text-xs font-extrabold text-sky-300">② 実物でつなぐ手順</div>
            <ol className="mt-1.5 space-y-1.5">
              {mission.realSteps.map((step, i) => (
                <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-slate-200">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-[10px] font-extrabold text-sky-300">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
              <Code2 className="h-3.5 w-3.5" /> ③ MakeCode ブロック構成例
            </div>
            <pre className="mt-1.5 overflow-x-auto rounded-xl border border-slate-700/80 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-emerald-200">
              {mission.makecodeBlocks.join('\n')}
            </pre>
          </div>
        </section>
      ) : (
        <>
          {/* 3ステップ進行ガイド（視線誘導） */}
          <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-extrabold">
            <div
              className={`rounded-xl border px-2 py-1.5 transition ${
                allSlotsInserted
                  ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                  : 'border-emerald-400 bg-emerald-500/20 text-white shadow'
              }`}
            >
              {allSlotsInserted ? '✓ ' : ''}1. パーツを挿す
            </div>
            <div
              className={`rounded-xl border px-2 py-1.5 transition ${
                allSlotsInserted && diagnostic.canRun
                  ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                  : allSlotsInserted
                    ? 'border-sky-400 bg-sky-500/20 text-white shadow'
                    : 'border-slate-800 bg-slate-900/60 text-slate-500'
              }`}
            >
              {allSlotsInserted && diagnostic.canRun ? '✓ ' : ''}2. ケーブル配線
            </div>
            <div
              className={`rounded-xl border px-2 py-1.5 transition ${
                isRunning && allSlotsInserted && diagnostic.canRun
                  ? 'border-amber-400 bg-amber-400/20 text-amber-200 shadow'
                  : allSlotsInserted && diagnostic.canRun
                    ? 'border-amber-400/50 bg-amber-400/10 text-amber-200'
                    : 'border-slate-800 bg-slate-900/60 text-slate-500'
              }`}
            >
              3. 通電テスト
            </div>
          </div>

          {/* STEP 1：パーツをブレッドボードに挿そう */}
          <section
            className={`rounded-2xl border p-3.5 shadow-lg transition ${
              allSlotsInserted
                ? 'border-emerald-500/40 bg-[#122026]'
                : 'border-emerald-400/60 bg-[#141D2A]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Pin className="h-4 w-4 shrink-0 text-emerald-400" />
                <span className="text-xs font-extrabold text-white">
                  STEP 1：パーツをブレッドボードに挿そう
                </span>
              </div>
              <span
                id="wb-inserted-count"
                className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px] font-extrabold ${
                  allSlotsInserted
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-400/20 text-amber-300'
                }`}
              >
                {insertedCount} / {missionSlots.length}
              </span>
            </div>

            {!allSlotsInserted && (
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                3Dブレッドボードの<span className="font-bold text-emerald-300">光る枠</span>か<span className="font-bold text-sky-300">トレイ上のパーツ</span>、または下の「挿す」ボタンを押そう！
              </p>
            )}

            <div className="mt-2.5 space-y-2">
              {missionSlots.map((slot, idx) => {
                const isInserted = insertedSlots.includes(slot.slotId);
                return (
                  <div
                    key={slot.slotId}
                    className={`rounded-xl border p-2.5 transition ${
                      isInserted
                        ? 'border-emerald-500/35 bg-emerald-500/10'
                        : 'border-slate-700/80 bg-slate-950/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: slot.accentColor }}
                          />
                          <span className="truncate text-xs font-extrabold text-slate-100">
                            {slot.name}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10px] font-bold text-sky-300">
                          挿入位置：{slot.holeHint}
                        </div>
                      </div>
                      <button
                        id={`wb-insert-slot-${idx}`}
                        type="button"
                        onClick={() =>
                          isInserted
                            ? removeBreadboardSlot(slot.slotId)
                            : insertBreadboardSlot(slot.slotId)
                        }
                        className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold transition active:scale-95 ${
                          isInserted
                            ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-rose-500/20 hover:text-rose-200 hover:border-rose-400/40'
                            : 'bg-emerald-500 text-slate-950 shadow hover:bg-emerald-400'
                        }`}
                      >
                        {isInserted ? '✓ 挿した（抜く）' : '挿す'}
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400">{slot.tip}</p>
                  </div>
                );
              })}
            </div>

            {/* クイック操作（全部挿す / 3D透視 / しくみ解説へ） */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {!allSlotsInserted && (
                <button
                  id="wb-insert-all"
                  type="button"
                  onClick={insertAllBreadboardSlots}
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-400/45 px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-200 hover:bg-emerald-500/30"
                >
                  <Sparkles className="h-3.5 w-3.5" /> 全部まとめて挿す
                </button>
              )}
              <button
                id="wb-quick-xray"
                type="button"
                onClick={toggleBreadboardXray}
                className={`flex items-center justify-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-extrabold transition ${
                  showBreadboardXray
                    ? 'border-sky-300 bg-sky-400 text-slate-950'
                    : 'border-slate-700 bg-slate-800/90 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {showBreadboardXray ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showBreadboardXray ? '透視OFF' : '中身を透視'}
              </button>
              <button
                id="wb-open-bb-guide"
                type="button"
                onClick={() => setSubTab('breadboard')}
                className="flex items-center justify-center gap-1 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1.5 text-[11px] font-bold text-sky-300 hover:bg-sky-500/20"
              >
                <Layers className="h-3.5 w-3.5" /> しくみを見る
              </button>
            </div>
          </section>

          {/* STEP 2：ミッション説明＆配線手順 */}
          <section className="rounded-2xl border border-slate-700/80 bg-[#141D2A] p-3.5 shadow-lg">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-md bg-sky-500/15 border border-sky-500/35 px-2 py-0.5 text-[11px] font-extrabold text-sky-300">
                実験 {mission.number}（{mission.difficulty}）
              </span>
              <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${themeMeta.badgeClass}`}>
                {themeMeta.shortLabel}
              </span>
            </div>
            <h3 className="mt-2 text-[15px] font-extrabold text-white">{mission.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">{mission.description}</p>

            <ol className="mt-2.5 space-y-1.5">
              {mission.steps.map((step, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-slate-200">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-[10px] font-extrabold text-emerald-300">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            {pendingTerminalId && (
              <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200">
                <span>
                  「{terminalLabelMap.get(pendingTerminalId)}」を選択中 → つなぎ先をクリック！
                </span>
                <button type="button" onClick={cancelPendingTerminal} className="ml-2 rounded p-0.5 hover:bg-emerald-500/25">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </section>

          {/* STEP 3：リアルタイム通電チェック＆実行 */}
          <section className="space-y-2.5">
            {!allSlotsInserted ? (
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-emerald-100">
                <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-300">
                  <Pin className="h-4 w-4 shrink-0" />
                  <span>まずは STEP 1 でパーツをブレッドボードに挿そう！</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  残り <span className="font-extrabold text-amber-300">{missionSlots.length - insertedCount}個</span> のパーツをブレッドボードに挿すと、ジャンパー線を挿せるピン端子が現れます。
                </p>
              </div>
            ) : (
              <div className={`rounded-2xl border p-3.5 ${diagStyles}`}>
                <div className="flex items-center gap-2 text-xs font-extrabold">
                  {diagnostic.severity === 'danger' ? (
                    <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                  ) : diagnostic.severity === 'warning' ? (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                  ) : diagnostic.severity === 'ok' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Cable className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <span>{diagnostic.title}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed opacity-90">{diagnostic.message}</p>
                {diagnostic.tip && (
                  <p className="mt-1.5 rounded-lg bg-slate-950/35 px-2.5 py-1.5 text-[11px] leading-relaxed">
                    ヒント：{diagnostic.tip}
                  </p>
                )}
              </div>
            )}

            <button
              id="wb-run-toggle"
              type="button"
              onClick={toggleRunCircuit}
              className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-extrabold shadow-lg transition active:scale-[0.98] ${
                isRunning
                  ? 'bg-rose-500 text-white hover:bg-rose-400'
                  : allSlotsInserted && diagnostic.canRun
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
              }`}
            >
              {isRunning ? (
                <>
                  <Square className="h-4 w-4 fill-current" /> <span>停止する（通電 OFF）</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />{' '}
                  <span>{allSlotsInserted ? '実行する（通電テスト）' : 'パーツを挿して配線したら実行！'}</span>
                </>
              )}
            </button>

            {/* ======================== 全30実験インタラクティブ操作UI ======================== */}
            {isRunning && allSlotsInserted && diagnostic.canRun && (
              <>
                {mission.rigKind === 'traffic-light' && (
                  <div className="rounded-2xl border border-emerald-500/35 bg-slate-900/90 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-emerald-300">信号機コントロール</span>
                      <button
                        type="button"
                        onClick={() => setTrafficAuto(!trafficAuto)}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${trafficAuto ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
                      >
                        {trafficAuto ? '自動サイクル中' : '手動切替'}
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          ['green', '青（緑）', 'bg-emerald-500 text-slate-950'],
                          ['yellow', '黄', 'bg-amber-400 text-slate-950'],
                          ['red', '赤', 'bg-rose-500 text-white'],
                        ] as const
                      ).map(([ph, label, cls]) => (
                        <button
                          key={ph}
                          type="button"
                          onClick={() => setTrafficPhase(ph)}
                          className={`rounded-lg py-1.5 text-xs font-extrabold ${!trafficAuto && trafficPhase === ph ? cls : 'bg-slate-800 text-slate-300'}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {(mission.rigKind === 'ext-button-led' || mission.rigKind === 'doorbell-buzzer') && (
                  <div className="rounded-2xl border border-sky-500/35 bg-slate-900/90 p-3.5">
                    <button
                      type="button"
                      onMouseDown={() => setExtButtonPressed(true)}
                      onMouseUp={() => setExtButtonPressed(false)}
                      onMouseLeave={() => setExtButtonPressed(false)}
                      onTouchStart={() => setExtButtonPressed(true)}
                      onTouchEnd={() => setExtButtonPressed(false)}
                      className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-extrabold transition ${
                        extButtonPressed ? 'bg-emerald-400 text-slate-950' : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                      }`}
                    >
                      <Hand className="h-4 w-4" />
                      {mission.rigKind === 'doorbell-buzzer'
                        ? extButtonPressed
                          ? 'ピンポーン♪ 鳴動中！'
                          : '呼び出しボタンを押す（ピンポーン♪）'
                        : extButtonPressed
                          ? '押しています！（LED 点灯中）'
                          : '押しつづけて外部スイッチON！'}
                    </button>
                  </div>
                )}

                {mission.rigKind === 'police-leds' && (
                  <div className="rounded-2xl border border-sky-500/35 bg-slate-900/90 p-3.5 space-y-2">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-sky-300">フラッシュ点滅スピード</span>
                      <span className="font-mono text-white">{simLevel}%</span>
                    </div>
                    <input type="range" min={0} max={100} value={simLevel} onChange={(e) => setSimLevel(Number(e.target.value))} className="lab-slider w-full" />
                  </div>
                )}

                {mission.rigKind === 'buzzer' && (
                  <div className="rounded-2xl border border-amber-400/40 bg-slate-900/90 p-3.5 space-y-2">
                    <button
                      type="button"
                      onClick={() => playLabSound('melody', soundEnabled)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                    >
                      <Music className="h-4 w-4" /> メロディを再生♪
                    </button>
                    <div className="grid grid-cols-4 gap-1">
                      {BUZZER_NOTES.map((n) => (
                        <button
                          key={n.label}
                          type="button"
                          onClick={() => playToneNote(n.freq, soundEnabled)}
                          className="rounded-lg bg-slate-800 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400 hover:text-slate-950"
                        >
                          {n.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {mission.rigKind === 'rgb-led' && (
                  <div className="rounded-2xl border border-emerald-500/35 bg-slate-900/90 p-3.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                      <Palette className="h-3.5 w-3.5" /> 光の三原色（R・G・B 切替）
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button type="button" onClick={() => toggleRgbChannel('r')} className={`rounded-lg py-2 text-xs font-extrabold ${rgbState.r ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-400'}`}>赤 R</button>
                      <button type="button" onClick={() => toggleRgbChannel('g')} className={`rounded-lg py-2 text-xs font-extrabold ${rgbState.g ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'}`}>緑 G</button>
                      <button type="button" onClick={() => toggleRgbChannel('b')} className={`rounded-lg py-2 text-xs font-extrabold ${rgbState.b ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-400'}`}>青 B</button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {[
                        { label: 'きいろ', r: true, g: true, b: false },
                        { label: '水色', r: false, g: true, b: true },
                        { label: 'ピンク', r: true, g: false, b: true },
                        { label: '白', r: true, g: true, b: true },
                      ].map((p) => (
                        <button key={p.label} type="button" onClick={() => setRgbPreset(p.r, p.g, p.b)} className="rounded-md bg-slate-800 px-2 py-1 text-[11px] font-bold text-slate-200 hover:bg-slate-700">
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {mission.rigKind === 'neopixel-strip' && (
                  <div className="rounded-2xl border border-emerald-500/35 bg-slate-900/90 p-3.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                      <Sparkles className="h-3.5 w-3.5" /> NeoPixel 点灯パターン
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {['虹色ウェーブ', 'ナイトライダー', '単色光'].map((label, idx) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => setSimMode(idx)}
                          className={`rounded-lg py-1.5 text-[11px] font-extrabold ${simMode === idx ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {mission.rigKind === 'led-bar-meter' && (
                  <div className="rounded-2xl border border-emerald-500/35 bg-slate-900/90 p-3.5 space-y-2">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-emerald-300">メーター入力値</span>
                      <span className="font-mono text-white">{simLevel}%</span>
                    </div>
                    <input type="range" min={0} max={100} value={simLevel} onChange={(e) => setSimLevel(Number(e.target.value))} className="lab-slider w-full" />
                  </div>
                )}

                {(mission.rigKind === 'servo' || mission.rigKind === 'dual-servo') && (
                  <div className="rounded-2xl border border-emerald-500/35 bg-slate-900/90 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-emerald-300">サーボ角度コントロール</span>
                      <button
                        type="button"
                        onClick={() => setServoAutoSweep(!servoAutoSweep)}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${servoAutoSweep ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
                      >
                        {servoAutoSweep ? '自動スイング中' : '手動モード'}
                      </button>
                    </div>
                    <input type="range" min={0} max={180} value={servoAngle} onChange={(e) => setServoAngle(Number(e.target.value))} className="lab-slider w-full" />
                    <div className="flex justify-between text-[11px] font-mono text-slate-400">
                      <span>0°</span>
                      <span className="text-white font-bold">P1: {servoAngle}°</span>
                      <span>180°</span>
                    </div>
                    {mission.rigKind === 'dual-servo' && (
                      <>
                        <input type="range" min={0} max={180} value={servoAngle2} onChange={(e) => setServoAngle2(Number(e.target.value))} className="lab-slider w-full" />
                        <div className="flex justify-between text-[11px] font-mono text-slate-400">
                          <span>0°</span>
                          <span className="text-sky-300 font-bold">P2(上下): {servoAngle2}°</span>
                          <span>180°</span>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {(mission.rigKind === 'servo-gate' ||
                  mission.rigKind === 'vibration-motor' ||
                  mission.rigKind === 'pir-light' ||
                  mission.rigKind === 'touch-lamp' ||
                  mission.rigKind === 'relay-lamp') && (
                  <div className="rounded-2xl border border-emerald-500/35 bg-slate-900/90 p-3.5">
                    <button
                      type="button"
                      onClick={() => setSimToggle(!simToggle)}
                      className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition ${
                        simToggle ? 'bg-emerald-400 text-slate-950' : 'bg-slate-700 text-white hover:bg-slate-600'
                      }`}
                    >
                      <Power className="h-4 w-4" />
                      {mission.rigKind === 'servo-gate'
                        ? simToggle
                          ? '列車通過中（クリックで遮断機を上げる）'
                          : '遮断機オープン（クリックで下ろす！）'
                        : mission.rigKind === 'vibration-motor'
                          ? simToggle
                            ? 'バイブ ON（クリックで停止）'
                            : 'バイブ OFF（クリックで振動テスト）'
                          : mission.rigKind === 'pir-light'
                            ? simToggle
                              ? '人が通った！検知ON（クリックで解除）'
                              : '誰もいない（クリックで人が通るテスト）'
                            : mission.rigKind === 'touch-lamp'
                              ? simToggle
                                ? 'タッチランプ ON（クリックで消灯）'
                                : 'タッチランプ OFF（クリックで点灯）'
                              : simToggle
                                ? 'リレー ON（強力ライト点灯中！）'
                                : 'リレー OFF（クリックでカチッとON！）'}
                    </button>
                  </div>
                )}

                {mission.rigKind === 'dc-fan' && (
                  <div className="rounded-2xl border border-sky-500/35 bg-slate-900/90 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-1 text-sky-300"><Wind className="h-3.5 w-3.5" /> 扇風機の風量 (PWM)</span>
                      <span className="font-mono text-white">{simLevel}%</span>
                    </div>
                    <input type="range" min={0} max={100} value={simLevel} onChange={(e) => setSimLevel(Number(e.target.value))} className="lab-slider w-full" />
                  </div>
                )}

                {mission.rigKind === 'light-auto-led' && (
                  <div className="rounded-2xl border border-sky-500/35 bg-slate-900/90 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-sky-300">部屋の明るさ</span>
                      <span className="flex items-center gap-1 text-white">
                        {ambientLight < 50 ? <><Moon className="h-3.5 w-3.5 text-amber-300" /> 暗い（点灯！）</> : <><Sun className="h-3.5 w-3.5 text-amber-300" /> 明るい</>}
                      </span>
                    </div>
                    <input type="range" min={0} max={100} value={ambientLight} onChange={(e) => setAmbientLight(Number(e.target.value))} className="lab-slider w-full" />
                  </div>
                )}

                {(mission.rigKind === 'pot-dimmer' || mission.rigKind === 'pot-servo') && (
                  <div className="rounded-2xl border border-sky-500/35 bg-slate-900/90 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-1 text-sky-300"><Sliders className="h-3.5 w-3.5" /> ダイヤルつまみ</span>
                      <span className="font-mono text-white">{potValue}% ({Math.round((potValue / 100) * 1023)})</span>
                    </div>
                    <input type="range" min={0} max={100} value={potValue} onChange={(e) => setPotValue(Number(e.target.value))} className="lab-slider w-full" />
                  </div>
                )}

                {mission.rigKind === 'temp-alarm' && (
                  <div className="rounded-2xl border border-amber-400/35 bg-slate-900/90 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-1 text-amber-300"><Thermometer className="h-3.5 w-3.5" /> 気温シミュレーター</span>
                      <span className={Math.round((simLevel / 100) * 45) >= 30 ? 'text-rose-400 font-extrabold' : 'text-white'}>
                        {Math.round((simLevel / 100) * 45)}℃（警告: 30℃以上）
                      </span>
                    </div>
                    <input type="range" min={0} max={100} value={simLevel} onChange={(e) => setSimLevel(Number(e.target.value))} className="lab-slider w-full" />
                  </div>
                )}

                {mission.rigKind === 'sound-sensor-led' && (
                  <div className="rounded-2xl border border-amber-400/35 bg-slate-900/90 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-1 text-amber-300"><Volume2 className="h-3.5 w-3.5" /> まわりの音量</span>
                      <span className="font-mono text-white">{simLevel}%（点灯: 60%以上）</span>
                    </div>
                    <input type="range" min={0} max={100} value={simLevel} onChange={(e) => setSimLevel(Number(e.target.value))} className="lab-slider w-full" />
                  </div>
                )}

                {mission.rigKind === 'ultrasonic' && (
                  <div className="rounded-2xl border border-sky-500/35 bg-slate-900/90 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-1 text-sky-300"><Radar className="h-3.5 w-3.5" /> 障害物までの距離</span>
                      <span className={distanceCm < 20 ? 'text-rose-400 font-extrabold' : 'text-white'}>{distanceCm}cm</span>
                    </div>
                    <input type="range" min={5} max={100} value={distanceCm} onChange={(e) => setDistanceCm(Number(e.target.value))} className="lab-slider w-full" />
                  </div>
                )}

                {(mission.rigKind === 'reed-door' ||
                  mission.rigKind === 'ir-line' ||
                  mission.rigKind === 'rain-servo' ||
                  mission.rigKind === 'tilt-alarm' ||
                  mission.rigKind === 'fire-fan') && (
                  <div className="rounded-2xl border border-sky-500/35 bg-slate-900/90 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-1 text-sky-300">
                        {mission.rigKind === 'fire-fan' && <Flame className="h-3.5 w-3.5 text-orange-400" />}
                        {mission.rigKind === 'reed-door'
                          ? 'ドアと磁石の距離'
                          : mission.rigKind === 'ir-line'
                            ? 'センサーの横位置（中央=黒線）'
                            : mission.rigKind === 'rain-servo'
                              ? '雨量センサー（50%以上で雨）'
                              : mission.rigKind === 'tilt-alarm'
                                ? '傾き角度（45°以上で転倒）'
                                : '炎・煙レベル（50%以上で換気）'}
                      </span>
                      <span className="font-mono text-white">
                        {mission.rigKind === 'tilt-alarm' ? `${Math.round((simLevel / 100) * 90)}°` : `${simLevel}%`}
                      </span>
                    </div>
                    <input type="range" min={0} max={100} value={simLevel} onChange={(e) => setSimLevel(Number(e.target.value))} className="lab-slider w-full" />
                  </div>
                )}

                {mission.rigKind === 'soil-pump' && (
                  <div className="rounded-2xl border border-sky-500/35 bg-slate-900/90 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-1 text-sky-300"><Droplets className="h-3.5 w-3.5" /> 土のしめり具合</span>
                      <span className={soilMoisture < 35 ? 'text-sky-300 font-extrabold' : 'text-emerald-300'}>
                        {soilMoisture < 35 ? '乾燥 → 自動水やり中！' : 'うるおい十分'}
                      </span>
                    </div>
                    <input type="range" min={0} max={100} value={soilMoisture} onChange={(e) => setSoilMoisture(Number(e.target.value))} className="lab-slider w-full" />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setSubTab('build')}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/45 bg-amber-400/15 py-2.5 text-xs font-extrabold text-amber-200 transition hover:bg-amber-400/25"
                >
                  <Hammer className="h-4 w-4" />
                  実験成功！「③ 実際に作ろう」で実物パーツ＆MakeCodeを見る →
                </button>
              </>
            )}
          </section>

          {/* ケーブル一覧＆ヘルパー */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-300">
                つないだケーブル ({wires.length}本)
              </h3>
              <div className="flex gap-1.5">
                <button
                  id="wb-sample-wires"
                  type="button"
                  onClick={applySampleWires}
                  className="flex items-center gap-1 rounded-lg bg-sky-500/15 border border-sky-500/35 px-2 py-1 text-[11px] font-bold text-sky-300 hover:bg-sky-500/25"
                >
                  <Wand2 className="h-3 w-3" /> お手本配線
                </button>
                <button
                  type="button"
                  onClick={clearWires}
                  disabled={wires.length === 0}
                  className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-bold text-slate-400 hover:text-rose-300 disabled:opacity-40"
                >
                  <Trash2 className="h-3 w-3" /> 全削除
                </button>
              </div>
            </div>

            {wires.length === 0 ? (
              <p className="mt-2.5 text-xs text-slate-500">
                まだケーブルがつながっていません。3D上の丸い端子をクリックして結ぼう！
              </p>
            ) : (
              <div className="mt-2.5 space-y-1.5">
                {wires.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: w.color }} />
                      <span className="font-mono font-bold text-slate-200">{terminalLabelMap.get(w.from) ?? w.from}</span>
                      <span className="text-slate-500">⇄</span>
                      <span className="font-mono font-bold text-slate-200">{terminalLabelMap.get(w.to) ?? w.to}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeWire(w.id)}
                      className="rounded p-1 text-slate-500 hover:bg-rose-500/20 hover:text-rose-300"
                      title="ケーブルを外す"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <p className="mt-3 border-t border-slate-800 pt-2.5 text-[11px] leading-relaxed text-amber-200/80">
              ⚡ 安全メモ：{mission.caution}
            </p>
          </section>
        </>
      )}
    </div>
  );
};
