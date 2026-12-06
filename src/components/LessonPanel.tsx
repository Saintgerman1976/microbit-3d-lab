import React, { useState } from 'react';
import {
  CheckCircle2,
  Lightbulb,
  Mic,
  Music,
  Play,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { CATEGORY_META, MICROBIT_PARTS, PARTS_BY_ID } from '../data/parts';
import { useLabStore } from '../store/useLabStore';
import type { BoardSide, LedPatternId } from '../types/microbit';

const LED_BUTTONS: Array<{ id: LedPatternId; label: string }> = [
  { id: 'heart', label: 'ハート' },
  { id: 'smile', label: 'スマイル' },
  { id: 'arrow', label: '矢印' },
  { id: 'music', label: 'おんぷ' },
  { id: 'off', label: 'OFF' },
];

export const LessonPanel: React.FC = () => {
  const selectedPartId = useLabStore((s) => s.selectedPartId);
  const discoveredParts = useLabStore((s) => s.discoveredParts);
  const ledPattern = useLabStore((s) => s.ledPattern);
  const micActive = useLabStore((s) => s.micActive);
  const selectPart = useLabStore((s) => s.selectPart);
  const setLedPattern = useLabStore((s) => s.setLedPattern);
  const triggerHardwareAction = useLabStore((s) => s.triggerHardwareAction);

  const [sideFilter, setSideFilter] = useState<'all' | BoardSide>('all');

  const part = selectedPartId ? PARTS_BY_ID[selectedPartId] : MICROBIT_PARTS[0];
  const catMeta = CATEGORY_META[part.category];
  const filteredParts =
    sideFilter === 'all'
      ? MICROBIT_PARTS
      : MICROBIT_PARTS.filter((p) => p.side === sideFilter);

  const discoveryPct = Math.round((discoveredParts.length / MICROBIT_PARTS.length) * 100);

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto lab-scroll p-4">
      {/* ブロック1：今日のゴール＆発見進捗 */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-extrabold text-emerald-300">
            今日のゴール
          </span>
          <span className="text-xs font-bold text-slate-300">
            発見 {discoveredParts.length} / {MICROBIT_PARTS.length}
          </span>
        </div>
        <h2 className="mt-1.5 text-base font-extrabold tracking-tight text-white">
          表と裏のパーツを調べよう！
        </h2>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-400 transition-all duration-500"
            style={{ width: `${discoveryPct}%` }}
          />
        </div>
        {discoveredParts.length === MICROBIT_PARTS.length && (
          <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            全15パーツコンプリート！クイズにも挑戦してみよう！
          </p>
        )}
      </section>

      {/* ブロック2：選択中パーツの詳細解説（結論ファースト） */}
      <section className="rounded-2xl border border-slate-700/80 bg-[#141D2A] p-4 shadow-lg">
        {/* ヘッダー：バッジ＆部品名 */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
              part.side === 'front'
                ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
            }`}
          >
            {part.side === 'front' ? '表面（おもて）' : '裏面（うら）'}
          </span>
          <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${catMeta.badgeClass}`}>
            {catMeta.label}
          </span>
          {part.isV2New && (
            <span className="rounded-md bg-amber-400 px-2 py-0.5 text-[11px] font-extrabold text-slate-950">
              V2 新機能
            </span>
          )}
        </div>

        <h3 className="mt-2 text-lg font-extrabold text-white leading-snug">{part.name}</h3>
        <p className="text-[11px] font-mono text-slate-400">{part.englishName}</p>

        {/* ① 結論（1行まとめ） */}
        <div className="mt-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3">
          <div className="text-[11px] font-extrabold text-emerald-300">① ひとことで言うと</div>
          <p className="mt-1 text-sm font-bold leading-relaxed text-emerald-50">
            {part.summary}
          </p>
        </div>

        {/* ② 役割・身近な使いみち */}
        <div className="mt-3.5 space-y-2">
          <div className="text-xs font-extrabold text-slate-300">② どんな働きをするの？</div>
          <p className="text-[13px] leading-relaxed text-slate-200">{part.description}</p>
          <ul className="space-y-1.5 pt-1">
            {part.examples.map((ex, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{ex}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* インタラクティブ実機アクション */}
        <div className="mt-4 rounded-xl border border-slate-700/80 bg-slate-900/75 p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold text-sky-300">
            <Play className="h-3.5 w-3.5" />
            3Dモデルでためしてみよう！
          </div>

          {part.id === 'led-matrix' && (
            <div className="flex flex-wrap gap-1.5">
              {LED_BUTTONS.map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setLedPattern(btn.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    ledPattern === btn.id
                      ? 'bg-rose-500 text-white shadow'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          )}

          {part.id === 'button-a' && (
            <button
              type="button"
              onClick={() => triggerHardwareAction('button-a')}
              className="w-full rounded-lg bg-emerald-500 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400 active:scale-95"
            >
              ボタン A を押す（LEDがスマイルに！）
            </button>
          )}

          {part.id === 'button-b' && (
            <button
              type="button"
              onClick={() => triggerHardwareAction('button-b')}
              className="w-full rounded-lg bg-sky-400 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-sky-300 active:scale-95"
            >
              ボタン B を押す（LEDが矢印に！）
            </button>
          )}

          {part.id === 'touch-logo' && (
            <button
              type="button"
              onClick={() => triggerHardwareAction('touch-logo')}
              className="w-full rounded-lg bg-amber-400 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-amber-300 active:scale-95"
            >
              金色のロゴにそっとタッチする
            </button>
          )}

          {part.id === 'speaker' && (
            <button
              type="button"
              onClick={() => triggerHardwareAction('speaker')}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400 active:scale-95"
            >
              <Music className="h-4 w-4" />
              内蔵スピーカーでメロディを鳴らす♪
            </button>
          )}

          {(part.id === 'microphone' || part.id === 'mic-indicator') && (
            <button
              type="button"
              onClick={() => triggerHardwareAction('mic')}
              className={`flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition ${
                micActive
                  ? 'bg-rose-500 text-white'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              <Mic className="h-4 w-4" />
              {micActive ? 'マイク録音ランプ ON（クリックでOFF）' : 'マイクをONにして赤いランプを点灯'}
            </button>
          )}

          {part.id === 'reset-button' && (
            <button
              type="button"
              onClick={() => triggerHardwareAction('reset')}
              className="w-full rounded-lg bg-slate-700 py-2 text-xs font-extrabold text-white transition hover:bg-slate-600"
            >
              リセットボタンを押して再起動テスト
            </button>
          )}

          {![
            'led-matrix',
            'button-a',
            'button-b',
            'touch-logo',
            'speaker',
            'microphone',
            'mic-indicator',
            'reset-button',
          ].includes(part.id) && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Volume2 className="h-4 w-4 shrink-0 text-slate-500" />
              <span>3Dモデルをズームして、端子や配線パターンをじっくり観察しよう！</span>
            </div>
          )}
        </div>

        {/* ③ 豆知識 */}
        <div className="mt-3.5 rounded-xl border border-amber-400/25 bg-amber-400/10 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-amber-300">
            <Lightbulb className="h-3.5 w-3.5" />
            まめ知識・V2ポイント
          </div>
          <p className="mt-1 text-xs leading-relaxed text-amber-100/90">{part.trivia}</p>
        </div>

        {/* ④ 専門用語のやさしい補足 */}
        {part.glossary.length > 0 && (
          <div className="mt-3 space-y-1.5 border-t border-slate-800 pt-3">
            <div className="text-[11px] font-bold text-slate-400">ことばメモ</div>
            {part.glossary.map((g, idx) => (
              <div key={idx} className="text-xs leading-relaxed text-slate-300">
                <span className="font-bold text-sky-300">{g.term}</span>
                {g.reading && <span className="ml-1 text-[10px] text-slate-500">（{g.reading}）</span>}
                <span className="mx-1 text-slate-500">：</span>
                <span>{g.meaning}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ブロック3：パーツ一覧ジャンプ */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-slate-300">パーツ一覧から選ぶ</h3>
          <div className="flex gap-1 rounded-lg bg-slate-950 p-0.5 text-[11px]">
            {(
              [
                ['all', 'すべて'],
                ['front', '表面'],
                ['back', '裏面'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSideFilter(val)}
                className={`rounded-md px-2 py-0.5 font-bold transition ${
                  sideFilter === val
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-1.5">
          {filteredParts.map((item) => {
            const active = item.id === part.id;
            const seen = discoveredParts.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectPart(item.id)}
                className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition ${
                  active
                    ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200'
                    : 'border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700 hover:bg-slate-800'
                }`}
              >
                <span className="truncate">{item.shortName}</span>
                <span className="ml-1 flex shrink-0 items-center gap-1">
                  {item.isV2New && (
                    <span className="rounded bg-amber-400/20 px-1 text-[9px] font-extrabold text-amber-300">
                      V2
                    </span>
                  )}
                  {seen && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
