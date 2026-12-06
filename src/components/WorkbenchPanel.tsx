import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cable,
  CheckCircle2,
  Code2,
  Droplets,
  Hand,
  Hammer,
  Moon,
  Music,
  Palette,
  Play,
  Radar,
  ShieldAlert,
  Sliders,
  Square,
  Sun,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { MICROBIT_TERMINALS, WORKBENCH_MISSIONS } from '../data/missions';
import { playLabSound, playToneNote, useLabStore } from '../store/useLabStore';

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

export const WorkbenchPanel: React.FC = () => {
  const activeMissionId = useLabStore((s) => s.activeMissionId);
  const wires = useLabStore((s) => s.wires);
  const pendingTerminalId = useLabStore((s) => s.pendingTerminalId);
  const isRunning = useLabStore((s) => s.isRunning);
  const completedMissions = useLabStore((s) => s.completedMissions);
  const soundEnabled = useLabStore((s) => s.soundEnabled);

  const servoAngle = useLabStore((s) => s.servoAngle);
  const servoAutoSweep = useLabStore((s) => s.servoAutoSweep);
  const ambientLight = useLabStore((s) => s.ambientLight);
  const trafficPhase = useLabStore((s) => s.trafficPhase);
  const trafficAuto = useLabStore((s) => s.trafficAuto);
  const extButtonPressed = useLabStore((s) => s.extButtonPressed);
  const potValue = useLabStore((s) => s.potValue);
  const rgbState = useLabStore((s) => s.rgbState);
  const distanceCm = useLabStore((s) => s.distanceCm);
  const soilMoisture = useLabStore((s) => s.soilMoisture);

  const selectMission = useLabStore((s) => s.selectMission);
  const cancelPendingTerminal = useLabStore((s) => s.cancelPendingTerminal);
  const removeWire = useLabStore((s) => s.removeWire);
  const clearWires = useLabStore((s) => s.clearWires);
  const applySampleWires = useLabStore((s) => s.applySampleWires);
  const toggleRunCircuit = useLabStore((s) => s.toggleRunCircuit);
  const setServoAngle = useLabStore((s) => s.setServoAngle);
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

  const [diffFilter, setDiffFilter] = useState<'all' | '初級' | '中級' | 'チャレンジ'>('all');
  const [subTab, setSubTab] = useState<'sim' | 'build'>('sim');

  const mission = useMemo(
    () => WORKBENCH_MISSIONS.find((m) => m.id === activeMissionId) ?? WORKBENCH_MISSIONS[0],
    [activeMissionId]
  );

  const filteredMissions = useMemo(
    () =>
      diffFilter === 'all'
        ? WORKBENCH_MISSIONS
        : WORKBENCH_MISSIONS.filter((m) => m.difficulty === diffFilter),
    [diffFilter]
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

  return (
    <div className="flex h-full flex-col gap-3.5 overflow-y-auto lab-scroll p-4">
      {/* ブロック1：ゴール＆10ミッション選択 */}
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
          配線して実物工作に活かそう！
        </h2>

        {/* 難易度フィルタ */}
        <div className="mt-2.5 flex gap-1 rounded-lg bg-slate-950 p-0.5 text-[11px]">
          {(['all', '初級', '中級', 'チャレンジ'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setDiffFilter(lvl)}
              className={`flex-1 rounded-md py-1 font-bold transition ${
                diffFilter === lvl
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {lvl === 'all' ? '全10実験' : lvl}
            </button>
          ))}
        </div>

        {/* 10ミッションリスト */}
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
                className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-left text-xs font-bold transition ${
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
      </section>

      {/* ブロック2：ステップ切替タブ（①シミュレーターで学ぶ / ②実際に作ろう） */}
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-800 bg-slate-900/90 p-1">
        <button
          id="wb-tab-sim"
          type="button"
          onClick={() => setSubTab('sim')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-extrabold transition ${
            subTab === 'sim'
              ? 'bg-emerald-500 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Cable className="h-3.5 w-3.5" />
          ① 配線＆実験
        </button>
        <button
          id="wb-tab-build"
          type="button"
          onClick={() => setSubTab('build')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-extrabold transition ${
            subTab === 'build'
              ? 'bg-amber-400 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Hammer className="h-3.5 w-3.5" />
          ② 実際に作ろう
        </button>
      </div>

      {subTab === 'build' ? (
        /* ======================== 実物工作＆MakeCodeガイド ======================== */
        <div className="space-y-3.5">
          <section className="rounded-2xl border border-amber-400/35 bg-[#141D2A] p-4 space-y-3">
            <div>
              <span className="rounded-md bg-amber-400/20 px-2 py-0.5 text-[11px] font-extrabold text-amber-300">
                実物チャレンジ・ミッション {mission.number}
              </span>
              <h3 className="mt-1.5 text-base font-extrabold text-white">{mission.title}</h3>
            </div>

            {/* 準備するパーツリスト */}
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

            {/* 実物組み立て安全手順 */}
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

            {/* MakeCode ブロック見本 */}
            <div>
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                <Code2 className="h-3.5 w-3.5" />
                ③ MakeCode ブロック構成例
              </div>
              <pre className="mt-1.5 overflow-x-auto rounded-xl border border-slate-700/80 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-emerald-200">
                {mission.makecodeBlocks.join('\n')}
              </pre>
            </div>
          </section>
        </div>
      ) : (
        /* ======================== シミュレーター配線＆実行 ======================== */
        <>
          <section className="rounded-2xl border border-slate-700/80 bg-[#141D2A] p-3.5 shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-sky-500/15 border border-sky-500/35 px-2 py-0.5 text-[11px] font-extrabold text-sky-300">
                実験 {mission.number}（{mission.difficulty}）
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
                <button
                  type="button"
                  onClick={cancelPendingTerminal}
                  className="ml-2 rounded p-0.5 hover:bg-emerald-500/25"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </section>

          {/* リアルタイム通電チェック＆実行 */}
          <section className="space-y-2.5">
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

            <button
              id="wb-run-toggle"
              type="button"
              onClick={toggleRunCircuit}
              className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-extrabold shadow-lg transition active:scale-[0.98] ${
                isRunning
                  ? 'bg-rose-500 text-white hover:bg-rose-400'
                  : diagnostic.canRun
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
              }`}
            >
              {isRunning ? (
                <>
                  <Square className="h-4 w-4 fill-current" />
                  <span>停止する（通電 OFF）</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>実行する（通電テスト）</span>
                </>
              )}
            </button>

            {/* ---- 各ミッション専用インタラクティブ操作UI（実行中） ---- */}
            {isRunning && diagnostic.canRun && mission.rigKind === 'traffic-light' && (
              <div className="rounded-2xl border border-emerald-500/35 bg-slate-900/90 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-emerald-300">信号機コントロール</span>
                  <button
                    type="button"
                    onClick={() => setTrafficAuto(!trafficAuto)}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                      trafficAuto ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {trafficAuto ? '自動サイクル中' : '手動切替モード'}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['green', '青（緑）', 'bg-emerald-500 text-slate-950'],
                      ['yellow', '黄', 'bg-amber-400 text-slate-950'],
                      ['red', '赤', 'bg-rose-500 text-white'],
                    ] as const
                  ).map(([ph, label, activeCls]) => (
                    <button
                      key={ph}
                      type="button"
                      onClick={() => setTrafficPhase(ph)}
                      className={`rounded-lg py-1.5 text-xs font-extrabold transition ${
                        !trafficAuto && trafficPhase === ph
                          ? activeCls
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isRunning && diagnostic.canRun && mission.rigKind === 'ext-button-led' && (
              <div className="rounded-2xl border border-sky-500/35 bg-slate-900/90 p-3.5">
                <button
                  type="button"
                  onMouseDown={() => setExtButtonPressed(true)}
                  onMouseUp={() => setExtButtonPressed(false)}
                  onMouseLeave={() => setExtButtonPressed(false)}
                  onTouchStart={() => setExtButtonPressed(true)}
                  onTouchEnd={() => setExtButtonPressed(false)}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-extrabold transition ${
                    extButtonPressed
                      ? 'bg-emerald-400 text-slate-950 scale-[0.98]'
                      : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                  }`}
                >
                  <Hand className="h-4 w-4" />
                  {extButtonPressed ? '押しています！（LED 点灯中）' : '押しつづけて外部スイッチON！'}
                </button>
              </div>
            )}

            {isRunning && diagnostic.canRun && mission.rigKind === 'buzzer' && (
              <div className="rounded-2xl border border-amber-400/40 bg-slate-900/90 p-3.5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => playLabSound('melody', soundEnabled)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                >
                  <Music className="h-4 w-4" />
                  メロディを再生♪
                </button>
                <div className="grid grid-cols-4 gap-1">
                  {BUZZER_NOTES.map((n) => (
                    <button
                      key={n.label}
                      type="button"
                      onClick={() => playToneNote(n.freq, soundEnabled)}
                      className="rounded-lg bg-slate-800 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400 hover:text-slate-950 active:scale-95 transition"
                    >
                      {n.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isRunning && diagnostic.canRun && mission.rigKind === 'servo' && (
              <div className="rounded-2xl border border-emerald-500/35 bg-slate-900/90 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-emerald-300">サーボ角度コントロール</span>
                  <button
                    type="button"
                    onClick={() => setServoAutoSweep(!servoAutoSweep)}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                      servoAutoSweep ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {servoAutoSweep ? '自動スイング中' : '手動モード'}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={180}
                  value={servoAngle}
                  onChange={(e) => setServoAngle(Number(e.target.value))}
                  className="lab-slider w-full"
                />
                <div className="flex justify-between text-[11px] font-mono text-slate-400">
                  <span>0°</span>
                  <span className="font-bold text-white">目標 {servoAngle}°</span>
                  <span>180°</span>
                </div>
              </div>
            )}

            {isRunning && diagnostic.canRun && mission.rigKind === 'light-auto-led' && (
              <div className="rounded-2xl border border-sky-500/35 bg-slate-900/90 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-sky-300">部屋の明るさシミュレーター</span>
                  <span className="flex items-center gap-1 text-white">
                    {ambientLight < 50 ? (
                      <>
                        <Moon className="h-3.5 w-3.5 text-amber-300" /> 暗い（点灯！）
                      </>
                    ) : (
                      <>
                        <Sun className="h-3.5 w-3.5 text-amber-300" /> 明るい（消灯）
                      </>
                    )}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={ambientLight}
                  onChange={(e) => setAmbientLight(Number(e.target.value))}
                  className="lab-slider w-full"
                />
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>夜 (0%)</span>
                  <span className="font-mono font-bold text-slate-200">{ambientLight}%</span>
                  <span>昼 (100%)</span>
                </div>
              </div>
            )}

            {isRunning && diagnostic.canRun && mission.rigKind === 'pot-dimmer' && (
              <div className="rounded-2xl border border-sky-500/35 bg-slate-900/90 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1 text-sky-300">
                    <Sliders className="h-3.5 w-3.5" /> ダイヤルつまみ（アナログ値）
                  </span>
                  <span className="font-mono text-white">
                    {Math.round((potValue / 100) * 1023)} / 1023
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={potValue}
                  onChange={(e) => setPotValue(Number(e.target.value))}
                  className="lab-slider w-full"
                />
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>消灯 (0%)</span>
                  <span className="font-mono font-bold text-sky-300">明るさ {potValue}%</span>
                  <span>最大 (100%)</span>
                </div>
              </div>
            )}

            {isRunning && diagnostic.canRun && mission.rigKind === 'rgb-led' && (
              <div className="rounded-2xl border border-emerald-500/35 bg-slate-900/90 p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <Palette className="h-3.5 w-3.5" /> 光の三原色（R・G・B 切替）
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleRgbChannel('r')}
                    className={`rounded-lg py-2 text-xs font-extrabold transition ${
                      rgbState.r ? 'bg-rose-500 text-white shadow' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    赤 R ({rgbState.r ? 'ON' : 'OFF'})
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleRgbChannel('g')}
                    className={`rounded-lg py-2 text-xs font-extrabold transition ${
                      rgbState.g ? 'bg-emerald-500 text-slate-950 shadow' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    緑 G ({rgbState.g ? 'ON' : 'OFF'})
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleRgbChannel('b')}
                    className={`rounded-lg py-2 text-xs font-extrabold transition ${
                      rgbState.b ? 'bg-sky-500 text-slate-950 shadow' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    青 B ({rgbState.b ? 'ON' : 'OFF'})
                  </button>
                </div>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {[
                    { label: 'きいろ', r: true, g: true, b: false },
                    { label: '水色', r: false, g: true, b: true },
                    { label: 'ピンク', r: true, g: false, b: true },
                    { label: '白', r: true, g: true, b: true },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setRgbPreset(p.r, p.g, p.b)}
                      className="rounded-md bg-slate-800 px-2 py-1 text-[11px] font-bold text-slate-200 hover:bg-slate-700"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isRunning && diagnostic.canRun && mission.rigKind === 'ultrasonic' && (
              <div className="rounded-2xl border border-sky-500/35 bg-slate-900/90 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1 text-sky-300">
                    <Radar className="h-3.5 w-3.5" /> 障害物までの距離
                  </span>
                  <span className={distanceCm < 20 ? 'font-extrabold text-rose-400' : 'text-white'}>
                    {distanceCm < 20 ? `接近警告 (${distanceCm}cm)` : `安全 (${distanceCm}cm)`}
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={distanceCm}
                  onChange={(e) => setDistanceCm(Number(e.target.value))}
                  className="lab-slider w-full"
                />
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>近い (5cm)</span>
                  <span className="text-amber-300">警告ライン: 20cm</span>
                  <span>遠い (100cm)</span>
                </div>
              </div>
            )}

            {isRunning && diagnostic.canRun && mission.rigKind === 'soil-pump' && (
              <div className="rounded-2xl border border-sky-500/35 bg-slate-900/90 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1 text-sky-300">
                    <Droplets className="h-3.5 w-3.5" /> 土のしめり具合
                  </span>
                  <span className={soilMoisture < 35 ? 'font-extrabold text-sky-300' : 'text-emerald-300'}>
                    {soilMoisture < 35 ? '乾燥 → 自動水やり中！' : 'うるおい十分（停止）'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={soilMoisture}
                  onChange={(e) => setSoilMoisture(Number(e.target.value))}
                  className="lab-slider w-full"
                />
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>カラカラ (0%)</span>
                  <span className="font-mono text-white">{soilMoisture}%</span>
                  <span>たっぷり (100%)</span>
                </div>
              </div>
            )}

            {/* 実物工作タブへの誘導バナー（通電成功時） */}
            {isRunning && diagnostic.canRun && (
              <button
                type="button"
                onClick={() => setSubTab('build')}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/45 bg-amber-400/15 py-2.5 text-xs font-extrabold text-amber-200 transition hover:bg-amber-400/25"
              >
                <Hammer className="h-4 w-4" />
                実験成功！次は「② 実際に作ろう」で実物パーツ＆コードを見る →
              </button>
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
                  <Wand2 className="h-3 w-3" />
                  お手本配線
                </button>
                <button
                  type="button"
                  onClick={clearWires}
                  disabled={wires.length === 0}
                  className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-bold text-slate-400 hover:text-rose-300 disabled:opacity-40"
                >
                  <Trash2 className="h-3 w-3" />
                  全削除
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
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: w.color }}
                      />
                      <span className="font-mono font-bold text-slate-200">
                        {terminalLabelMap.get(w.from) ?? w.from}
                      </span>
                      <span className="text-slate-500">⇄</span>
                      <span className="font-mono font-bold text-slate-200">
                        {terminalLabelMap.get(w.to) ?? w.to}
                      </span>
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
