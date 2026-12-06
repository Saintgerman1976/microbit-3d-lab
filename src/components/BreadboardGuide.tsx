import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { BREADBOARD_MINI_QUIZ } from '../data/breadboardSlots';
import { useLabStore } from '../store/useLabStore';

type FocusZone = 'all' | 'power' | 'columns' | 'trench';

const ZONE_INFO: Record<
  FocusZone,
  { title: string; badge: string; summary: string; colorClass: string }
> = {
  all: {
    title: '全体ルール（3つの基本だけ！）',
    badge: '全体表示',
    summary: '①上下は横につながる（電源）、②中央は縦5穴がつながる（部品）、③真ん中の溝は切れている（絶縁）。この3つだけで完璧！',
    colorClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100',
  },
  power: {
    title: '① 上下の赤（＋）・青（−）＝ 横一列につながる！',
    badge: '電源ライン（横）',
    summary: 'micro:bit の「3V」を赤の列に、「GND」を青の列につなぐと、その横一列のどの穴からも電源を取り出せます。',
    colorClass: 'border-rose-400/45 bg-rose-500/15 text-rose-100',
  },
  columns: {
    title: '② 中央の a〜e / f〜j ＝ 縦5穴がつながる！',
    badge: '部品エリア（縦5穴）',
    summary: '同じ列番号の縦5穴は裏で1本の金属クリップ。パーツの足とジャンパー線を「同じ縦の列」に挿すと電気的につながります！',
    colorClass: 'border-amber-400/45 bg-amber-400/15 text-amber-100',
  },
  trench: {
    title: '③ 真ん中の溝（eとfの間）＝ 電気は切れている！',
    badge: '中央の溝（絶縁）',
    summary: '溝をはさんだ上側（f〜j）と下側（a〜e）はつながっていません。タクトスイッチやICチップはこの溝をまたいで挿します。',
    colorClass: 'border-sky-400/45 bg-sky-500/15 text-sky-100',
  },
};

/**
 * 「ブレッドボードのしくみ」インタラクティブ学習パネル
 * （学習教材設計ルール準拠：結論ファースト・3〜4ブロック構成・インタラクティブ図解・ミニ検索練習）
 */
export const BreadboardGuide: React.FC = () => {
  const showBreadboardXray = useLabStore((s) => s.showBreadboardXray);
  const toggleBreadboardXray = useLabStore((s) => s.toggleBreadboardXray);

  const [focusZone, setFocusZone] = useState<FocusZone>('all');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  const info = ZONE_INFO[focusZone];

  const powerHighlight = focusZone === 'all' || focusZone === 'power';
  const colHighlight = focusZone === 'all' || focusZone === 'columns';
  const trenchHighlight = focusZone === 'all' || focusZone === 'trench';

  return (
    <div className="space-y-3">
      {/* ブロック1：結論ファースト＋3D透視トグル */}
      <section className="rounded-2xl border border-emerald-500/35 bg-[#141D2A] p-3.5 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-extrabold text-emerald-300">
            <Layers className="h-3.5 w-3.5" /> ブレッドボードの基本
          </span>
          <span className="font-mono text-[10px] font-bold text-slate-400">BB-801 (400穴)</span>
        </div>
        <h3 className="mt-1.5 text-[15px] font-extrabold text-white">
          はんだ付け不要！裏でつながる穴
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">
          穴の中にバネ状の金属クリップが入っていて、パーツの足や線を挿すだけで回路が作れる実験板です。
        </p>

        {/* 左の3Dブレッドボード本体をリアルタイム透視するボタン！ */}
        <button
          id="wb-toggle-xray"
          type="button"
          onClick={toggleBreadboardXray}
          className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition active:scale-[0.98] ${
            showBreadboardXray
              ? 'bg-emerald-400 text-slate-950 shadow-lg'
              : 'border border-sky-400/50 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
          }`}
        >
          {showBreadboardXray ? (
            <>
              <EyeOff className="h-4 w-4" />
              <span>3D内部配線の透視をオフにする</span>
            </>
          ) : (
            <>
              <Eye className="h-4 w-4" />
              <span>3Dブレッドボードの中身を透視する！</span>
            </>
          )}
        </button>
      </section>

      {/* ブロック2：クリックで光る！内部配線インタラクティブ図解 */}
      <section className="rounded-2xl border border-slate-700/80 bg-[#141D2A] p-3.5 space-y-2.5">
        <div className="text-xs font-extrabold text-sky-300">
          ① ボタンを押して「中のつながり方」を確認しよう
        </div>

        <div className="grid grid-cols-4 gap-1">
          {(
            [
              ['all', '全体'],
              ['power', '電源(横)'],
              ['columns', '部品(縦)'],
              ['trench', '中央の溝'],
            ] as const
          ).map(([z, label]) => (
            <button
              key={z}
              id={`bb-zone-${z}`}
              type="button"
              onClick={() => setFocusZone(z)}
              className={`rounded-lg py-1.5 text-[11px] font-extrabold transition ${
                focusZone === z
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* 自己完結SVGブレッドボード内部配線図 */}
        <div className="rounded-xl border border-slate-700 bg-slate-950 p-2">
          <svg viewBox="0 0 320 192" className="w-full h-auto select-none" role="img" aria-label="ブレッドボード内部配線のしくみ図">
            {/* 白ABS外枠 */}
            <rect x="6" y="6" width="308" height="180" rx="10" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />

            {/* 上部 電源バス（横につながる赤＋・青−） */}
            <rect
              x="24"
              y="18"
              width="272"
              height="10"
              rx="4"
              fill={powerHighlight ? '#EF4444' : '#FCA5A5'}
              opacity={powerHighlight ? 0.92 : 0.25}
            />
            <rect
              x="24"
              y="33"
              width="272"
              height="10"
              rx="4"
              fill={powerHighlight ? '#3B82F6' : '#93C5FD'}
              opacity={powerHighlight ? 0.92 : 0.25}
            />
            <text x="14" y="27" fontSize="11" fontWeight="900" fill="#DC2626">+</text>
            <text x="15" y="42" fontSize="12" fontWeight="900" fill="#2563EB">-</text>

            {/* 下部 電源バス */}
            <rect
              x="24"
              y="149"
              width="272"
              height="10"
              rx="4"
              fill={powerHighlight ? '#3B82F6' : '#93C5FD'}
              opacity={powerHighlight ? 0.92 : 0.25}
            />
            <rect
              x="24"
              y="164"
              width="272"
              height="10"
              rx="4"
              fill={powerHighlight ? '#EF4444' : '#FCA5A5'}
              opacity={powerHighlight ? 0.92 : 0.25}
            />
            <text x="15" y="158" fontSize="12" fontWeight="900" fill="#2563EB">-</text>
            <text x="14" y="173" fontSize="11" fontWeight="900" fill="#DC2626">+</text>

            {/* 中央 縦5穴金属クリップ（上段 f〜j・下段 a〜e）× 12代表列 */}
            {Array.from({ length: 12 }).map((_, i) => {
              const cx = 34 + i * 23;
              return (
                <g key={i}>
                  {/* 上段 f〜j 縦5穴クリップ */}
                  <rect
                    x={cx - 5}
                    y="52"
                    width="10"
                    height="36"
                    rx="3"
                    fill={colHighlight ? '#10B981' : '#94A3B8'}
                    opacity={colHighlight ? 0.88 : 0.22}
                  />
                  {/* 下段 a〜e 縦5穴クリップ */}
                  <rect
                    x={cx - 5}
                    y="104"
                    width="10"
                    height="36"
                    rx="3"
                    fill={colHighlight ? '#F59E0B' : '#94A3B8'}
                    opacity={colHighlight ? 0.88 : 0.22}
                  />
                  {/* 穴ドット */}
                  {[57, 65, 73, 81].map((y, k) => (
                    <circle key={`t-${k}`} cx={cx} cy={y} r="1.8" fill="#0F172A" />
                  ))}
                  {[110, 118, 126, 134].map((y, k) => (
                    <circle key={`b-${k}`} cx={cx} cy={y} r="1.8" fill="#0F172A" />
                  ))}
                </g>
              );
            })}

            {/* 真ん中の溝（絶縁ギャップ） */}
            <rect
              x="20"
              y="91"
              width="280"
              height="10"
              rx="3"
              fill={trenchHighlight ? '#F43F5E' : '#CBD5E1'}
              opacity={trenchHighlight ? 0.85 : 0.65}
            />
            <text x="160" y="99" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#FFFFFF">
              中央の溝（上と下は電気的に切れている！）
            </text>

            {/* 行ラベル */}
            <text x="12" y="74" fontSize="9" fontWeight="800" fill="#334155">f-j</text>
            <text x="11" y="126" fontSize="9" fontWeight="800" fill="#334155">a-e</text>
          </svg>
        </div>

        {/* 選択中ゾーンの結論解説ボックス */}
        <div className={`rounded-xl border p-3 ${info.colorClass}`}>
          <div className="text-xs font-extrabold">{info.title}</div>
          <p className="mt-1 text-[11px] leading-relaxed opacity-95">{info.summary}</p>
        </div>
      </section>

      {/* ブロック3：やりがちなNG vs OK 2列比較 */}
      <section className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5">
          <div className="flex items-center gap-1 text-[11px] font-extrabold text-rose-300">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" /> ❌ NG（ショート）
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-rose-100/90">
            抵抗やLEDの2本の足を<strong>同じ縦の列</strong>に挿すと、部品を通らずショート！
          </p>
        </div>
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-2.5">
          <div className="flex items-center gap-1 text-[11px] font-extrabold text-emerald-300">
            <Sparkles className="h-3.5 w-3.5 shrink-0" /> ⭕ OK（正しい挿し方）
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-emerald-100/90">
            部品の足は<strong>別々の縦列</strong>へ！つなぐジャンパー線だけ同じ縦列に挿そう。
          </p>
        </div>
      </section>

      {/* ブロック4：2問ミニ確認クイズ（検索練習） */}
      <section className="rounded-2xl border border-slate-700/80 bg-slate-900/80 p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
          <HelpCircle className="h-3.5 w-3.5" /> ② 理解チェック（2問だけ！）
        </div>
        {BREADBOARD_MINI_QUIZ.map((q) => {
          const picked = quizAnswers[q.id];
          const answered = picked !== undefined;
          const correct = picked === q.correctIndex;
          return (
            <div key={q.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 space-y-2">
              <div className="text-[11px] font-bold text-slate-100 leading-snug">{q.question}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {q.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition ${
                      picked === idx
                        ? idx === q.correctIndex
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-rose-400 bg-rose-500/20 text-rose-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {answered && (
                <div
                  className={`flex items-start gap-1.5 rounded-lg px-2 py-1.5 text-[11px] leading-relaxed ${
                    correct ? 'bg-emerald-500/15 text-emerald-200' : 'bg-rose-500/15 text-rose-200'
                  }`}
                >
                  {correct ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-400" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-rose-400" />
                  )}
                  <span>{correct ? q.explanation : 'おしい！上の図解の「縦5穴」と「中央の溝」をもう1回見て選んでみよう。'}</span>
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
};
