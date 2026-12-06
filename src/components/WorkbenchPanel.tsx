import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Cable,
  CheckCircle2,
  Moon,
  Music,
  Play,
  ShieldAlert,
  Square,
  Sun,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { MICROBIT_TERMINALS, WORKBENCH_MISSIONS } from '../data/missions';
import { playLabSound, useLabStore } from '../store/useLabStore';

export const WorkbenchPanel: React.FC = () => {
  const activeMissionId = useLabStore((s) => s.activeMissionId);
  const wires = useLabStore((s) => s.wires);
  const pendingTerminalId = useLabStore((s) => s.pendingTerminalId);
  const isRunning = useLabStore((s) => s.isRunning);
  const servoAngle = useLabStore((s) => s.servoAngle);
  const servoAutoSweep = useLabStore((s) => s.servoAutoSweep);
  const ambientLight = useLabStore((s) => s.ambientLight);
  const completedMissions = useLabStore((s) => s.completedMissions);
  const soundEnabled = useLabStore((s) => s.soundEnabled);

  const selectMission = useLabStore((s) => s.selectMission);
  const cancelPendingTerminal = useLabStore((s) => s.cancelPendingTerminal);
  const removeWire = useLabStore((s) => s.removeWire);
  const clearWires = useLabStore((s) => s.clearWires);
  const applySampleWires = useLabStore((s) => s.applySampleWires);
  const toggleRunCircuit = useLabStore((s) => s.toggleRunCircuit);
  const setServoAngle = useLabStore((s) => s.setServoAngle);
  const setServoAutoSweep = useLabStore((s) => s.setServoAutoSweep);
  const setAmbientLight = useLabStore((s) => s.setAmbientLight);

  const mission = useMemo(
    () => WORKBENCH_MISSIONS.find((m) => m.id === activeMissionId) ?? WORKBENCH_MISSIONS[0],
    [activeMissionId]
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
      {/* ブロック1：ゴール＆ミッション選択 */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-extrabold text-emerald-300">
            配線シミュレーター
          </span>
          <span className="text-xs font-bold text-slate-400">
            クリア {completedMissions.length} / {WORKBENCH_MISSIONS.length}
          </span>
        </div>
        <h2 className="mt-1.5 text-base font-extrabold text-white">
          安全な回路を配線して動かそう！
        </h2>

        <div className="mt-2.5 grid grid-cols-2 gap-1.5">
          {WORKBENCH_MISSIONS.map((m) => {
            const active = m.id === mission.id;
            const cleared = completedMissions.includes(m.id);
            return (
              <button
                key={m.id}
                id={`wb-mission-${m.number}`}
                type="button"
                onClick={() => selectMission(m.id)}
                className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition ${
                  active
                    ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:bg-slate-800'
                }`}
              >
                <span className="truncate">
                  M{m.number}. {m.title.slice(0, 7)}…
                </span>
                {cleared && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* ブロック2：ミッション内容＆手順 */}
      <section className="rounded-2xl border border-slate-700/80 bg-[#141D2A] p-3.5 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-md bg-sky-500/15 border border-sky-500/35 px-2 py-0.5 text-[11px] font-extrabold text-sky-300">
            ミッション {mission.number}（{mission.difficulty}）
          </span>
        </div>
        <h3 className="mt-2 text-[15px] font-extrabold text-white">{mission.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">{mission.description}</p>

        {/* 手順リスト */}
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

        {/* 配線中ガイド */}
        {pendingTerminalId && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200">
            <span>
              「{terminalLabelMap.get(pendingTerminalId)}」を選択中 → つなぎ先をクリック！
            </span>
            <button
              type="button"
              onClick={cancelPendingTerminal}
              className="ml-2 rounded p-0.5 hover:bg-emerald-500/25"
              title="選択キャンセル"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* ブロック3：リアルタイム通電チェック＆実行コントロール */}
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

        {/* 実行 / 停止メインボタン */}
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

        {/* 実行中のインタラクティブ操作パネル（ミッション別） */}
        {isRunning && diagnostic.canRun && mission.rigKind === 'servo' && (
          <div className="rounded-2xl border border-emerald-500/35 bg-slate-900/90 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-emerald-300">サーボ角度コントロール</span>
              <button
                type="button"
                onClick={() => setServoAutoSweep(!servoAutoSweep)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                  servoAutoSweep
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300'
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
                    <Moon className="h-3.5 w-3.5 text-amber-300" /> 暗い（自動点灯！）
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

        {isRunning && diagnostic.canRun && mission.rigKind === 'buzzer' && (
          <button
            type="button"
            onClick={() => playLabSound('melody', soundEnabled)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/45 bg-amber-400/15 py-2.5 text-xs font-extrabold text-amber-200 hover:bg-amber-400/25"
          >
            <Music className="h-4 w-4" />
            メロディをもう一度鳴らす♪
          </button>
        )}
      </section>

      {/* ブロック4：接続中のケーブル一覧＆ヘルパー */}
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

        {/* 安全のまめ知識 */}
        <p className="mt-3 border-t border-slate-800 pt-2.5 text-[11px] leading-relaxed text-amber-200/80">
          ⚡ 安全メモ：{mission.caution}
        </p>
      </section>
    </div>
  );
};
