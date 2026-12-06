import React from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  SkipForward,
  XCircle,
} from 'lucide-react';
import { QUIZ_QUESTIONS } from '../data/quizzes';
import { PARTS_BY_ID } from '../data/parts';
import { useLabStore } from '../store/useLabStore';
import type { ConfidenceLevel, QuizDifficulty } from '../types/microbit';

const DIFF_META: Record<QuizDifficulty, { label: string; cls: string }> = {
  beginner: { label: '初級', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' },
  intermediate: { label: '中級', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/35' },
  'v2-challenge': { label: 'V2チャレンジ', cls: 'bg-amber-400/20 text-amber-300 border-amber-400/40' },
};

const CONFIDENCE_OPTIONS: Array<{ id: ConfidenceLevel; emoji: string; label: string }> = [
  { id: 'confident', emoji: '😊', label: 'わかった！' },
  { id: 'unsure', emoji: '😐', label: 'ちょっと迷う' },
  { id: 'hint', emoji: '💦', label: 'むずかしい' },
];

export const QuizPanel: React.FC = () => {
  const quizOrder = useLabStore((s) => s.quizOrder);
  const quizIndex = useLabStore((s) => s.quizIndex);
  const quizHintLevel = useLabStore((s) => s.quizHintLevel);
  const quizConfidence = useLabStore((s) => s.quizConfidence);
  const quizFeedback = useLabStore((s) => s.quizFeedback);
  const quizRecords = useLabStore((s) => s.quizRecords);
  const quizFinished = useLabStore((s) => s.quizFinished);

  const revealQuizHint = useLabStore((s) => s.revealQuizHint);
  const setQuizConfidence = useLabStore((s) => s.setQuizConfidence);
  const skipQuizQuestion = useLabStore((s) => s.skipQuizQuestion);
  const nextQuizQuestion = useLabStore((s) => s.nextQuizQuestion);
  const restartQuiz = useLabStore((s) => s.restartQuiz);
  const setCameraPreset = useLabStore((s) => s.setCameraPreset);

  const correctCount = quizRecords.filter((r) => r.correct).length;
  const totalCount = quizOrder.length;

  // ======================== 完了リザルト画面 ========================
  if (quizFinished) {
    const pct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
    const missedCount = totalCount - correctCount;
    const rankLabel =
      pct === 100
        ? 'micro:bit V2 マスター！'
        : pct >= 70
          ? 'はかせ級！すごい！'
          : 'ナイスチャレンジ！';

    return (
      <div className="flex h-full flex-col gap-4 overflow-y-auto lab-scroll p-4">
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/20 border border-amber-400/40 text-amber-300">
            <Award className="h-8 w-8" />
          </div>
          <p className="mt-3 text-xs font-extrabold text-emerald-300">クイズ完了スタンプ</p>
          <h2 className="mt-1 text-xl font-extrabold text-white">{rankLabel}</h2>
          <div className="mt-3 text-4xl font-black text-emerald-400">
            {correctCount}
            <span className="text-lg font-bold text-slate-400"> / {totalCount} 問正解</span>
          </div>
          <p className="mt-1 text-xs text-slate-300">正答率 {pct}%</p>
        </div>

        {/* 問題ごとのふりかえり */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5">
          <h3 className="text-xs font-extrabold text-slate-300">ふりかえり結果</h3>
          <div className="mt-2.5 space-y-1.5">
            {quizOrder.map((qId, idx) => {
              const q = QUIZ_QUESTIONS.find((item) => item.id === qId);
              const rec = quizRecords.find((r) => r.questionId === qId);
              if (!q) return null;
              const part = PARTS_BY_ID[q.targetPartId];
              return (
                <div
                  key={qId}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {rec?.correct ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                    )}
                    <span className="truncate font-bold text-slate-200">
                      Q{idx + 1}. {part.shortName}
                    </span>
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-400">
                    {rec?.correct
                      ? rec.hintsUsed > 0
                        ? `ヒント${rec.hintsUsed}`
                        : 'ノーヒント！'
                      : 'スキップ'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {missedCount > 0 && (
            <button
              type="button"
              onClick={() => restartQuiz(true)}
              className="flex items-center justify-center gap-2 rounded-xl bg-amber-400 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-amber-300"
            >
              <RotateCcw className="h-4 w-4" />
              まちがえた {missedCount} 問だけリトライ！
            </button>
          )}
          <button
            type="button"
            onClick={() => restartQuiz(false)}
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-emerald-400"
          >
            <RotateCcw className="h-4 w-4" />
            全10問にもう一度挑戦する
          </button>
        </div>
      </div>
    );
  }

  // ======================== 出題中UI ========================
  const currentQ =
    QUIZ_QUESTIONS.find((q) => q.id === quizOrder[quizIndex]) ?? QUIZ_QUESTIONS[0];
  const diff = DIFF_META[currentQ.difficulty];
  const isAnsweredCorrect = quizFeedback.status === 'correct';

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto lab-scroll p-4">
      {/* ブロック1：ゴール＆スコア進捗 */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/15 px-2 py-0.5 text-[11px] font-extrabold text-sky-300">
            3D 部品探しクイズ
          </span>
          <span className="text-xs font-extrabold text-emerald-400">
            スコア {correctCount} / {totalCount}
          </span>
        </div>
        <h2 className="mt-1.5 text-base font-extrabold text-white">
          ヒントから3D部品を見つけよう！
        </h2>
        <div className="mt-2.5 flex items-center gap-2">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-sky-400 transition-all duration-300"
              style={{ width: `${((quizIndex + (isAnsweredCorrect ? 1 : 0)) / totalCount) * 100}%` }}
            />
          </div>
          <span className="text-xs font-bold text-slate-400">
            第 {quizIndex + 1} / {totalCount} 問
          </span>
        </div>
      </section>

      {/* ブロック2：問題カード */}
      <section className="rounded-2xl border border-slate-700/80 bg-[#141D2A] p-4 shadow-lg">
        <div className="flex items-center justify-between">
          <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${diff.cls}`}>
            {diff.label}
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setCameraPreset('front')}
              className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-300 hover:bg-slate-700"
            >
              表を見る
            </button>
            <button
              type="button"
              onClick={() => setCameraPreset('back')}
              className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-300 hover:bg-slate-700"
            >
              裏を見る
            </button>
          </div>
        </div>

        <p className="mt-3 text-[15px] font-extrabold leading-relaxed text-white">
          {currentQ.prompt}
        </p>

        <div className="mt-3 flex items-center gap-2 rounded-xl bg-slate-900/80 px-3 py-2 text-xs text-slate-300 border border-slate-800">
          <HelpCircle className="h-4 w-4 shrink-0 text-sky-400" />
          <span>左の3Dモデルを回して、答えのパーツを直接クリックしよう！</span>
        </div>

        {/* 自信度チェック（メタ認知） */}
        {!isAnsweredCorrect && (
          <div className="mt-3.5">
            <div className="text-[11px] font-bold text-slate-400">
              答えるまえの気持ち（タップして記録）
            </div>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {CONFIDENCE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setQuizConfidence(opt.id)}
                  className={`flex flex-col items-center rounded-xl border py-1.5 text-[11px] font-bold transition ${
                    quizConfidence === opt.id
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <span className="text-base leading-none">{opt.emoji}</span>
                  <span className="mt-1">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 段階的ヒント */}
        {quizHintLevel > 0 && (
          <div className="mt-3.5 space-y-1.5 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3">
            {currentQ.hints.slice(0, quizHintLevel).map((h, i) => (
              <div key={i} className="flex items-start gap-2 text-xs text-amber-100">
                <span className="shrink-0 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                  ヒント{i + 1}
                </span>
                <span className="leading-relaxed">{h}</span>
              </div>
            ))}
          </div>
        )}

        {/* フィードバック表示 */}
        {quizFeedback.status === 'correct' && (
          <div className="mt-3.5 rounded-xl border border-emerald-400/50 bg-emerald-500/15 p-3.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-300">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{quizFeedback.message}</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-emerald-100">
              {currentQ.explanation}
            </p>
          </div>
        )}

        {quizFeedback.status === 'wrong' && (
          <div className="mt-3.5 rounded-xl border border-rose-500/45 bg-rose-500/15 p-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-rose-300">
              <XCircle className="h-4 w-4 shrink-0" />
              <span>{quizFeedback.message}</span>
            </div>
          </div>
        )}
      </section>

      {/* ブロック3：操作ボタン */}
      <div className="flex flex-col gap-2">
        {isAnsweredCorrect ? (
          <button
            id="quiz-next-btn"
            type="button"
            onClick={nextQuizQuestion}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:bg-emerald-400 active:scale-[0.98]"
          >
            <span>{quizIndex + 1 >= totalCount ? '結果を見る' : '次の問題へすすむ'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              id="quiz-hint-btn"
              type="button"
              disabled={quizHintLevel >= 3}
              onClick={revealQuizHint}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 py-2.5 text-xs font-extrabold text-amber-200 transition hover:bg-amber-400/25 disabled:opacity-40"
            >
              <Lightbulb className="h-4 w-4" />
              <span>ヒント ({quizHintLevel}/3)</span>
            </button>
            <button
              id="quiz-skip-btn"
              type="button"
              onClick={skipQuizQuestion}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 py-2.5 text-xs font-bold text-slate-300 transition hover:bg-slate-700"
            >
              <SkipForward className="h-4 w-4" />
              <span>スキップ</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
