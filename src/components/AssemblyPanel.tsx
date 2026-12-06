import React from 'react';
import {
  CheckCircle2,
  Flame,
  FlipHorizontal2,
  RotateCcw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { ASSEMBLEABLE_PART_IDS, PARTS_BY_ID } from '../data/parts';
import { useLabStore } from '../store/useLabStore';

export const AssemblyPanel: React.FC = () => {
  const installedParts = useLabStore((s) => s.installedParts);
  const pickedTrayPartId = useLabStore((s) => s.pickedTrayPartId);
  const flyingPart = useLabStore((s) => s.flyingPart);
  const assemblyCompletedSeconds = useLabStore((s) => s.assemblyCompletedSeconds);

  const pickTrayPart = useLabStore((s) => s.pickTrayPart);
  const placePartOnBoard = useLabStore((s) => s.placePartOnBoard);
  const resetAssembly = useLabStore((s) => s.resetAssembly);
  const autoAssembleNext = useLabStore((s) => s.autoAssembleNext);
  const setCameraPreset = useLabStore((s) => s.setCameraPreset);

  const total = ASSEMBLEABLE_PART_IDS.length;
  const doneCount = installedParts.length;
  const pct = Math.round((doneCount / total) * 100);
  const allDone = doneCount >= total;

  const pickedPart = pickedTrayPartId ? PARTS_BY_ID[pickedTrayPartId] : null;
  const frontIds = ASSEMBLEABLE_PART_IDS.filter((id) => PARTS_BY_ID[id].side === 'front');
  const backIds = ASSEMBLEABLE_PART_IDS.filter((id) => PARTS_BY_ID[id].side === 'back');

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto lab-scroll p-4">
      {/* ブロック1：ゴール＆進捗バー */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-400/15 px-2 py-0.5 text-[11px] font-extrabold text-amber-300">
            分解＆組み立てラボ
          </span>
          <span className="text-xs font-extrabold text-emerald-400">
            {doneCount} / {total} パーツ ({pct}%)
          </span>
        </div>
        <h2 className="mt-1.5 text-base font-extrabold text-white">
          基板に部品をはんだ付けしよう！
        </h2>
        <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-400 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* 3ステップ視線ガイド */}
        <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-[10px] font-bold">
          <div className="rounded-lg bg-slate-800/80 py-1.5 px-1 text-slate-200">
            <span className="text-emerald-400">①</span> トレイで選択
          </div>
          <div className="rounded-lg bg-slate-800/80 py-1.5 px-1 text-slate-200">
            <span className="text-amber-300">②</span> 光る枠をクリック
          </div>
          <div className="rounded-lg bg-slate-800/80 py-1.5 px-1 text-slate-200">
            <span className="text-sky-300">③</span> はんだ付け！
          </div>
        </div>
      </section>

      {/* ブロック2：完了祝福 or 選択中パーツの操作ガイド */}
      {allDone ? (
        <section className="rounded-2xl border border-emerald-400/50 bg-emerald-500/15 p-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400/20 text-emerald-300">
            <Sparkles className="h-7 w-7" />
          </div>
          <h3 className="mt-2.5 text-lg font-extrabold text-white">
            micro:bit V2 組み立て完成！
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-emerald-100">
            表と裏のすべての主要パーツを基板にはんだ付けできました！
          </p>
          {assemblyCompletedSeconds !== null && (
            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 px-3 py-1 text-xs font-bold text-amber-300 border border-amber-400/35">
              かかった時間：{assemblyCompletedSeconds} 秒
            </div>
          )}
          <button
            type="button"
            onClick={resetAssembly}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-emerald-400"
          >
            <RotateCcw className="h-4 w-4" />
            もう一度分解してチャレンジ！
          </button>
        </section>
      ) : pickedPart ? (
        <section className="rounded-2xl border border-emerald-500/40 bg-[#141D2A] p-4 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[11px] font-extrabold text-emerald-300">
              いま持っている部品
            </span>
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                pickedPart.side === 'front'
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'bg-amber-400/20 text-amber-300'
              }`}
            >
              {pickedPart.side === 'front' ? '表面（おもて）に実装' : '裏面（うら）に実装'}
            </span>
          </div>

          <h3 className="mt-2 text-base font-extrabold text-white">{pickedPart.name}</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            {pickedPart.assemblyTip ?? pickedPart.summary}
          </p>

          <div className="mt-3.5 flex gap-2">
            <button
              id="assembly-solder-btn"
              type="button"
              disabled={Boolean(flyingPart)}
              onClick={() => placePartOnBoard(pickedPart.id)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 text-xs font-extrabold text-slate-950 shadow transition hover:bg-emerald-400 disabled:opacity-50"
            >
              <Flame className="h-4 w-4" />
              光る場所にはんだ付け！
            </button>
            <button
              type="button"
              onClick={() => setCameraPreset(pickedPart.side === 'front' ? 'front' : 'back')}
              className="flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
              title="取付面を見る"
            >
              <FlipHorizontal2 className="h-4 w-4" />
              <span>{pickedPart.side === 'front' ? '表へ' : '裏へ'}</span>
            </button>
          </div>
        </section>
      ) : null}

      {/* ブロック3：部品トレイ一覧（表・裏別） */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5 space-y-3">
        <div>
          <div className="text-[11px] font-extrabold text-sky-300">表面（おもて）のパーツ (3個)</div>
          <div className="mt-1.5 grid grid-cols-1 gap-1.5">
            {frontIds.map((id) => {
              const p = PARTS_BY_ID[id];
              const installed = installedParts.includes(id);
              const picked = pickedTrayPartId === id;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={installed}
                  onClick={() => pickTrayPart(id)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    installed
                      ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300/80 cursor-default'
                      : picked
                        ? 'border-emerald-400 bg-emerald-500/20 text-white shadow'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  <span>{p.shortName}</span>
                  {installed ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> 実装済
                    </span>
                  ) : picked ? (
                    <span className="rounded bg-emerald-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                      選択中
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-500">トレイ上</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-extrabold text-amber-300">裏面（うら）のパーツ (7個)</div>
          <div className="mt-1.5 grid grid-cols-1 gap-1.5">
            {backIds.map((id) => {
              const p = PARTS_BY_ID[id];
              const installed = installedParts.includes(id);
              const picked = pickedTrayPartId === id;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={installed}
                  onClick={() => pickTrayPart(id)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    installed
                      ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300/80 cursor-default'
                      : picked
                        ? 'border-amber-400 bg-amber-400/20 text-white shadow'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  <span>{p.shortName}</span>
                  {installed ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> 実装済
                    </span>
                  ) : picked ? (
                    <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                      選択中
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-500">トレイ上</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* フッター操作 */}
      {!allDone && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={Boolean(flyingPart)}
            onClick={autoAssembleNext}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/15 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25 disabled:opacity-50"
          >
            <Wand2 className="h-3.5 w-3.5" />
            1つお手本装着
          </button>
          <button
            type="button"
            onClick={resetAssembly}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 py-2 text-xs font-bold text-slate-300 hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            ぜんぶ分解
          </button>
        </div>
      )}
    </div>
  );
};
