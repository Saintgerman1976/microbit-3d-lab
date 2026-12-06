import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bot,
  Camera,
  Check,
  Code2,
  Copy,
  Lightbulb,
  Play,
  Radar,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  Square,
  Volume2,
} from 'lucide-react';
import {
  AI_COLOR_META,
  ROBOT_ACTION_LABEL,
  ROBOT_LIGHT_META,
  ROBOT_MISSIONS,
  TINYBIT_EXTENSIONS,
  generateTinybitCode,
} from '../data/robot';
import { useLabStore } from '../store/useLabStore';
import type { AiTargetColor, RobotAction, RobotLightColor, RobotLineRules } from '../types/microbit';

const LINE_ACTION_OPTIONS: RobotAction[] = ['Run', 'SpinLeft', 'SpinRight', 'Left', 'Right', 'Stop'];

export const RobotPanel: React.FC = () => {
  const robotMission = useLabStore((s) => s.robotMission);
  const robotRunning = useLabStore((s) => s.robotRunning);
  const robotManualAction = useLabStore((s) => s.robotManualAction);
  const robotSpeed = useLabStore((s) => s.robotSpeed);
  const robotLightColor = useLabStore((s) => s.robotLightColor);
  const robotTrack = useLabStore((s) => s.robotTrack);
  const robotLineRules = useLabStore((s) => s.robotLineRules);
  const robotLineObstacle = useLabStore((s) => s.robotLineObstacle);
  const robotObstacleThresholdCm = useLabStore((s) => s.robotObstacleThresholdCm);
  const robotObstacleAvoidMode = useLabStore((s) => s.robotObstacleAvoidMode);
  const robotAiTargetColor = useLabStore((s) => s.robotAiTargetColor);
  const robotAiTargetOrbit = useLabStore((s) => s.robotAiTargetOrbit);
  const robotAiTargetAngleDeg = useLabStore((s) => s.robotAiTargetAngleDeg);
  const telemetry = useLabStore((s) => s.robotTelemetry);

  const setRobotMission = useLabStore((s) => s.setRobotMission);
  const setRobotRunning = useLabStore((s) => s.setRobotRunning);
  const resetRobotPose = useLabStore((s) => s.resetRobotPose);
  const setRobotManualAction = useLabStore((s) => s.setRobotManualAction);
  const setRobotSpeed = useLabStore((s) => s.setRobotSpeed);
  const setRobotLightColor = useLabStore((s) => s.setRobotLightColor);
  const setRobotTrack = useLabStore((s) => s.setRobotTrack);
  const setRobotLineRule = useLabStore((s) => s.setRobotLineRule);
  const resetRobotLineRules = useLabStore((s) => s.resetRobotLineRules);
  const setRobotLineObstacle = useLabStore((s) => s.setRobotLineObstacle);
  const setRobotObstacleThresholdCm = useLabStore((s) => s.setRobotObstacleThresholdCm);
  const setRobotObstacleAvoidMode = useLabStore((s) => s.setRobotObstacleAvoidMode);
  const setRobotAiTargetColor = useLabStore((s) => s.setRobotAiTargetColor);
  const setRobotAiTargetOrbit = useLabStore((s) => s.setRobotAiTargetOrbit);
  const setRobotAiTargetAngleDeg = useLabStore((s) => s.setRobotAiTargetAngleDeg);
  const triggerRobotHorn = useLabStore((s) => s.triggerRobotHorn);

  const [subTab, setSubTab] = useState<'drive' | 'makecode'>('drive');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const missionMeta = useMemo(
    () => ROBOT_MISSIONS.find((m) => m.id === robotMission) ?? ROBOT_MISSIONS[0],
    [robotMission]
  );

  const generated = useMemo(
    () =>
      generateTinybitCode({
        missionId: robotMission,
        speed: robotSpeed,
        lightColor: robotLightColor,
        lineRules: robotLineRules,
        obstacleThresholdCm: robotObstacleThresholdCm,
        obstacleAvoidMode: robotObstacleAvoidMode,
        aiTargetColor: robotAiTargetColor,
      }),
    [
      robotMission,
      robotSpeed,
      robotLightColor,
      robotLineRules,
      robotObstacleThresholdCm,
      robotObstacleAvoidMode,
      robotAiTargetColor,
    ]
  );

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto lab-scroll p-4">
      {/* ブロック1：ゴール＆Tiny:bit Plus 4ミッション選択 */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-extrabold text-emerald-300">
            <Bot className="h-3.5 w-3.5" /> Yahboom Tiny:bit Plus 対応
          </span>
          <span className="text-[11px] font-bold text-amber-300">ESP32 AIカメラ搭載</span>
        </div>
        <h2 className="mt-1.5 text-base font-extrabold text-white">
          3Dコースで試走→実機で走らせよう！
        </h2>

        <div className="mt-2.5 grid grid-cols-2 gap-1.5">
          {ROBOT_MISSIONS.map((m) => {
            const active = m.id === robotMission;
            return (
              <button
                key={m.id}
                id={`robot-mission-${m.id}`}
                type="button"
                onClick={() => setRobotMission(m.id)}
                className={`rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition ${
                  active
                    ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200 shadow'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:bg-slate-800'
                }`}
              >
                <div className="truncate">
                  {m.number}. {m.shortTitle}
                </div>
                <div className="mt-0.5 text-[10px] text-slate-400">{m.difficulty}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* リアルタイムセンサーテレメトリバー */}
      <section className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-800 bg-[#0D141F] p-2.5 text-center">
        <div className="rounded-xl bg-slate-900/90 p-2">
          <div className="text-[10px] font-bold text-slate-400">底面IR (左 / 右)</div>
          <div className="mt-1 flex items-center justify-center gap-1.5 text-xs font-extrabold">
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] ${
                telemetry.leftBlack ? 'bg-rose-500 text-white' : 'bg-slate-200 text-slate-950'
              }`}
            >
              {telemetry.leftBlack ? '黒' : '白'}
            </span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] ${
                telemetry.rightBlack ? 'bg-rose-500 text-white' : 'bg-slate-200 text-slate-950'
              }`}
            >
              {telemetry.rightBlack ? '黒' : '白'}
            </span>
          </div>
        </div>
        <div className="rounded-xl bg-slate-900/90 p-2">
          <div className="text-[10px] font-bold text-slate-400">超音波距離</div>
          <div
            className={`mt-1 font-mono text-sm font-extrabold ${
              telemetry.braking ? 'text-rose-400' : 'text-sky-300'
            }`}
          >
            {telemetry.distanceCm} cm
          </div>
        </div>
        <div className="rounded-xl bg-slate-900/90 p-2">
          <div className="text-[10px] font-bold text-slate-400">
            {robotMission === 'line-trace' ? '周回 / タイム' : 'モーター命令'}
          </div>
          <div className="mt-1 truncate text-xs font-extrabold text-emerald-300">
            {robotMission === 'line-trace'
              ? `${telemetry.laps}周 ${telemetry.elapsedSec.toFixed(1)}s`
              : telemetry.currentAction}
          </div>
        </div>
      </section>

      {/* タブ切替：① 3D試走＆制御 / ② 実機MakeCode */}
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-800 bg-slate-900/90 p-1">
        <button
          id="robot-tab-drive"
          type="button"
          onClick={() => setSubTab('drive')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-extrabold transition ${
            subTab === 'drive' ? 'bg-emerald-500 text-slate-950 shadow' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Play className="h-3.5 w-3.5" /> ① 3D試走＆制御
        </button>
        <button
          id="robot-tab-makecode"
          type="button"
          onClick={() => setSubTab('makecode')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-extrabold transition ${
            subTab === 'makecode' ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Code2 className="h-3.5 w-3.5" /> ② 実機MakeCode
        </button>
      </div>

      {subTab === 'makecode' ? (
        /* ======================== 実機MakeCode書き出しガイド ======================== */
        <section className="rounded-2xl border border-amber-400/35 bg-[#141D2A] p-4 space-y-3.5">
          <div>
            <span className="rounded-md bg-amber-400/20 px-2 py-0.5 text-[11px] font-extrabold text-amber-300">
              Tiny:bit Plus 実機書き出し
            </span>
            <h3 className="mt-1.5 text-sm font-extrabold text-white">{missionMeta.title}</h3>
          </div>

          {/* 拡張機能URLコピー */}
          <div className="space-y-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 p-3">
            <div className="text-[11px] font-extrabold text-sky-300">
              ① MakeCode「拡張機能」にURLを貼り付けて追加
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-950 px-2.5 py-1.5 text-[11px]">
              <span className="truncate font-mono text-slate-200">{TINYBIT_EXTENSIONS.carUrl}</span>
              <button
                type="button"
                onClick={() => copyText('ext-car', TINYBIT_EXTENSIONS.carUrl)}
                className="flex shrink-0 items-center gap-1 rounded bg-slate-800 px-2 py-0.5 font-bold text-emerald-300 hover:bg-slate-700"
              >
                {copiedKey === 'ext-car' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedKey === 'ext-car' ? '済' : 'コピー'}
              </button>
            </div>
            {generated.needsCameraExt && (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-950 px-2.5 py-1.5 text-[11px]">
                <span className="truncate font-mono text-amber-200">{TINYBIT_EXTENSIONS.cameraUrl}</span>
                <button
                  type="button"
                  onClick={() => copyText('ext-cam', TINYBIT_EXTENSIONS.cameraUrl)}
                  className="flex shrink-0 items-center gap-1 rounded bg-slate-800 px-2 py-0.5 font-bold text-amber-300 hover:bg-slate-700"
                >
                  {copiedKey === 'ext-cam' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedKey === 'ext-cam' ? '済' : 'コピー'}
                </button>
              </div>
            )}
          </div>

          {/* 日本語ブロック構成 */}
          <div>
            <div className="text-xs font-extrabold text-emerald-300">② ブロックの組み立て方（設定値が連動！）</div>
            <pre className="mt-1.5 overflow-x-auto rounded-xl border border-slate-700/80 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-emerald-200">
              {generated.blocksJa.join('\n')}
            </pre>
          </div>

          {/* コピー可能なJavaScriptタブ用コード */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-amber-300">
                ③ MakeCode「JavaScript」タブ用コード
              </span>
              <button
                id="robot-copy-js"
                type="button"
                onClick={() => copyText('js', generated.javascript)}
                className="flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-extrabold text-slate-950 hover:bg-amber-300"
              >
                {copiedKey === 'js' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'js' ? 'コピーしました！' : 'コードをコピー'}
              </button>
            </div>
            <pre className="mt-1.5 max-h-48 overflow-auto lab-scroll rounded-xl border border-slate-700/80 bg-slate-950 p-3 font-mono text-[10px] leading-relaxed text-sky-200">
              {generated.javascript}
            </pre>
          </div>

          {/* 実機安全チェック */}
          <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-amber-300">
              <ShieldAlert className="h-3.5 w-3.5" /> 実機で動かすまえのチェック
            </div>
            <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-amber-100/90">
              {missionMeta.realSafetyNotes.map((n, i) => (
                <li key={i}>• {n}</li>
              ))}
            </ul>
          </div>
        </section>
      ) : (
        /* ======================== 3D試走＆制御パネル ======================== */
        <div className="space-y-3">
          {/* ミッション概要＆スタート／停止 */}
          <section className="rounded-2xl border border-slate-700/80 bg-[#141D2A] p-3.5 space-y-3">
            <div>
              <h3 className="text-[15px] font-extrabold text-white">{missionMeta.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">{missionMeta.description}</p>
            </div>

            {/* 自動系ミッションのスタート／リセット */}
            {robotMission !== 'manual' && (
              <div className="flex gap-2">
                <button
                  id="robot-run-toggle"
                  type="button"
                  onClick={() => setRobotRunning(!robotRunning)}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-extrabold shadow transition active:scale-[0.98] ${
                    robotRunning
                      ? 'bg-rose-500 text-white hover:bg-rose-400'
                      : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                  }`}
                >
                  {robotRunning ? (
                    <>
                      <Square className="h-4 w-4 fill-current" /> 停止
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" /> 自律走行スタート！
                    </>
                  )}
                </button>
                <button
                  id="robot-reset-btn"
                  type="button"
                  onClick={resetRobotPose}
                  className="flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
                  title="スタート位置へ戻す"
                >
                  <RotateCcw className="h-4 w-4" /> 戻す
                </button>
              </div>
            )}

            {/* 共通：走行スピード (0〜255) */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-sky-300">モーター速度 (Tinybit 0〜255)</span>
                <span className="font-mono text-white">{robotSpeed}</span>
              </div>
              <input
                type="range"
                min={45}
                max={240}
                value={robotSpeed}
                onChange={(e) => setRobotSpeed(Number(e.target.value))}
                className="lab-slider w-full"
              />
            </div>

            {/* ---- ミッション1：手動D-Pad＆クラクション ---- */}
            {robotMission === 'manual' && (
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRobotManualAction('Left')}
                    className={`rounded-xl py-2 text-[11px] font-bold ${robotManualAction === 'Left' ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                  >
                    ↖ 左カーブ
                  </button>
                  <button
                    id="robot-dpad-run"
                    type="button"
                    onClick={() => setRobotManualAction('Run')}
                    className={`flex items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-extrabold ${robotManualAction === 'Run' ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-white hover:bg-slate-700'}`}
                  >
                    <ArrowUp className="h-4 w-4" /> 前進
                  </button>
                  <button
                    type="button"
                    onClick={() => setRobotManualAction('Right')}
                    className={`rounded-xl py-2 text-[11px] font-bold ${robotManualAction === 'Right' ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                  >
                    右カーブ ↗
                  </button>

                  <button
                    type="button"
                    onClick={() => setRobotManualAction('SpinLeft')}
                    className={`flex items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-extrabold ${robotManualAction === 'SpinLeft' ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-white hover:bg-slate-700'}`}
                  >
                    <ArrowLeft className="h-4 w-4" /> 左旋回
                  </button>
                  <button
                    id="robot-dpad-stop"
                    type="button"
                    onClick={() => setRobotManualAction('Stop')}
                    className="rounded-xl bg-rose-500/85 py-2.5 text-xs font-extrabold text-white hover:bg-rose-500"
                  >
                    停止
                  </button>
                  <button
                    type="button"
                    onClick={() => setRobotManualAction('SpinRight')}
                    className={`flex items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-extrabold ${robotManualAction === 'SpinRight' ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-white hover:bg-slate-700'}`}
                  >
                    右旋回 <ArrowRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={resetRobotPose}
                    className="flex items-center justify-center gap-1 rounded-xl bg-slate-800 py-2 text-[11px] font-bold text-slate-300 hover:bg-slate-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> 位置戻す
                  </button>
                  <button
                    type="button"
                    onClick={() => setRobotManualAction('Back')}
                    className={`flex items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-extrabold ${robotManualAction === 'Back' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-white hover:bg-slate-700'}`}
                  >
                    <ArrowDown className="h-4 w-4" /> 後退
                  </button>
                  <button
                    type="button"
                    onClick={triggerRobotHorn}
                    className="flex items-center justify-center gap-1 rounded-xl bg-amber-400/20 border border-amber-400/40 py-2 text-[11px] font-extrabold text-amber-200 hover:bg-amber-400/30"
                  >
                    <Volume2 className="h-3.5 w-3.5" /> クラクション
                  </button>
                </div>
              </div>
            )}

            {/* ---- ミッション2：ライントレース・コース＆ルール編集 ---- */}
            {robotMission === 'line-trace' && (
              <div className="space-y-2.5 border-t border-slate-800 pt-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300">コース選択</span>
                  <div className="flex gap-1">
                    {(
                      [
                        ['oval', 'オーバル'],
                        ['figure8', '8の字'],
                      ] as const
                    ).map(([tk, lbl]) => (
                      <button
                        key={tk}
                        type="button"
                        onClick={() => setRobotTrack(tk)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                          robotTrack === tk ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs font-bold text-slate-200 cursor-pointer">
                  <span>コース上に障害物を置く（自動ブレーキ実験）</span>
                  <input
                    type="checkbox"
                    checked={robotLineObstacle}
                    onChange={(e) => setRobotLineObstacle(e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                </label>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold text-amber-300">
                      センサー制御ルール表（変更OK！）
                    </span>
                    <button
                      type="button"
                      onClick={resetRobotLineRules}
                      className="text-[10px] font-bold text-slate-400 hover:text-emerald-300"
                    >
                      初期ルールに戻す
                    </button>
                  </div>
                  {(
                    [
                      ['ww', '左:白 ／ 右:白'],
                      ['bw', '左:黒 ／ 右:白'],
                      ['wb', '左:白 ／ 右:黒'],
                      ['bb', '左:黒 ／ 右:黒'],
                    ] as Array<[keyof RobotLineRules, string]>
                  ).map(([key, label]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/90 px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-mono font-bold text-slate-200">{label}</span>
                      <select
                        value={robotLineRules[key]}
                        onChange={(e) => setRobotLineRule(key, e.target.value as RobotAction)}
                        className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] font-bold text-emerald-300 outline-none"
                      >
                        {LINE_ACTION_OPTIONS.map((act) => (
                          <option key={act} value={act}>
                            {ROBOT_ACTION_LABEL[act]}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ---- ミッション3：超音波・障害物回避設定 ---- */}
            {robotMission === 'obstacle' && (
              <div className="space-y-2.5 border-t border-slate-800 pt-2.5">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="flex items-center gap-1 text-amber-300">
                      <Radar className="h-3.5 w-3.5" /> ブレーキ／回避しきい値
                    </span>
                    <span className="font-mono text-white">{robotObstacleThresholdCm} cm</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={45}
                    value={robotObstacleThresholdCm}
                    onChange={(e) => setRobotObstacleThresholdCm(Number(e.target.value))}
                    className="lab-slider w-full"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRobotObstacleAvoidMode('avoid')}
                    className={`rounded-xl py-2 text-xs font-extrabold ${
                      robotObstacleAvoidMode === 'avoid'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    自動旋回で回避！
                  </button>
                  <button
                    type="button"
                    onClick={() => setRobotObstacleAvoidMode('stop')}
                    className={`rounded-xl py-2 text-xs font-extrabold ${
                      robotObstacleAvoidMode === 'stop'
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    手前で自動ブレーキ
                  </button>
                </div>
              </div>
            )}

            {/* ---- ミッション4：ESP32 AIカメラ色追従設定 ---- */}
            {robotMission === 'ai-color' && (
              <div className="space-y-2.5 border-t border-slate-800 pt-2.5">
                <div className="rounded-xl border border-sky-500/35 bg-slate-900/90 p-2.5 text-xs">
                  <div className="flex items-center justify-between font-bold">
                    <span className="flex items-center gap-1 text-sky-300">
                      <Camera className="h-3.5 w-3.5" /> ESP32 AIビジョン認識
                    </span>
                    <span className="font-mono text-[10px] text-emerald-300">TXD 115200bps</span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-200">
                    <span>
                      状態：
                      <strong className={telemetry.aiDetected ? 'text-emerald-300' : 'text-amber-300'}>
                        {telemetry.aiDetected
                          ? `認識中 (${telemetry.aiBearing === 'left' ? '左' : telemetry.aiBearing === 'right' ? '右' : '中央'})`
                          : 'スキャン探索中...'}
                      </strong>
                    </span>
                    <span className="font-mono">距離 {telemetry.aiDistanceCm}cm</span>
                  </div>
                </div>

                <div>
                  <div className="mb-1 text-[11px] font-bold text-slate-300">追いかける色を選ぶ</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['red', 'green', 'blue'] as AiTargetColor[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setRobotAiTargetColor(c)}
                        className={`rounded-xl py-2 text-xs font-extrabold transition ${
                          robotAiTargetColor === c
                            ? c === 'red'
                              ? 'bg-rose-500 text-white shadow'
                              : c === 'green'
                                ? 'bg-emerald-500 text-slate-950 shadow'
                                : 'bg-sky-500 text-slate-950 shadow'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {AI_COLOR_META[c].label.replace('ターゲット', '')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-300">ボールの位置を動かす</span>
                    <button
                      type="button"
                      onClick={() => setRobotAiTargetOrbit(!robotAiTargetOrbit)}
                      className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        robotAiTargetOrbit ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      <RotateCw className="h-3 w-3" /> {robotAiTargetOrbit ? '自動周回中' : '手動配置'}
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={359}
                    value={robotAiTargetAngleDeg}
                    onChange={(e) => setRobotAiTargetAngleDeg(Number(e.target.value))}
                    className="lab-slider w-full"
                  />
                </div>
              </div>
            )}
          </section>

          {/* 共通：前面 RGB ヘッドライト色 */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-300">
              <Lightbulb className="h-3.5 w-3.5 text-amber-300" /> 前面RGBヘッドライト色
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(Object.keys(ROBOT_LIGHT_META) as RobotLightColor[]).map((c) => {
                const meta = ROBOT_LIGHT_META[c];
                const active = robotLightColor === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setRobotLightColor(c)}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/15 text-white'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-slate-500"
                      style={{ backgroundColor: meta.hex }}
                    />
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </section>

          <button
            type="button"
            onClick={() => setSubTab('makecode')}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/45 bg-amber-400/15 py-2.5 text-xs font-extrabold text-amber-200 transition hover:bg-amber-400/25"
          >
            <Code2 className="h-4 w-4" />
            この設定のまま「② 実機MakeCode」コードを見る →
          </button>
        </div>
      )}
    </div>
  );
};
