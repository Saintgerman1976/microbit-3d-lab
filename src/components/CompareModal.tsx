import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Cpu, GitCompare, Sparkles, X } from 'lucide-react';
import { EDGE_PIN_SPECS, V1_V2_COMPARE_ITEMS } from '../data/compare';
import { useLabStore } from '../store/useLabStore';
import type { EdgePinSpec, PinCategory } from '../types/microbit';

const PIN_CAT_META: Record<PinCategory, { label: string; color: string; pill: string }> = {
  'ring-gpio': {
    label: '大型リング(0/1/2)',
    color: 'bg-amber-400 text-slate-950 border-amber-300',
    pill: 'bg-amber-400/20 text-amber-300 border-amber-400/40',
  },
  power: {
    label: '電源(3V/GND)',
    color: 'bg-rose-500 text-white border-rose-400',
    pill: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  },
  gpio: {
    label: '専用GPIO',
    color: 'bg-emerald-500 text-slate-950 border-emerald-400',
    pill: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  },
  bus: {
    label: '通信バス(I2C/SPI)',
    color: 'bg-sky-400 text-slate-950 border-sky-300',
    pill: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  },
  'led-shared': {
    label: 'LED共有',
    color: 'bg-slate-600 text-slate-100 border-slate-500',
    pill: 'bg-slate-700/70 text-slate-300 border-slate-600',
  },
  button: {
    label: 'ボタン共有',
    color: 'bg-teal-500 text-slate-950 border-teal-400',
    pill: 'bg-teal-500/20 text-teal-300 border-teal-500/40',
  },
  analog: {
    label: 'アナログ',
    color: 'bg-orange-400 text-slate-950 border-orange-300',
    pill: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  },
};

export const CompareModal: React.FC = () => {
  const compareOpen = useLabStore((s) => s.compareOpen);
  const compareTab = useLabStore((s) => s.compareTab);
  const setCompareOpen = useLabStore((s) => s.setCompareOpen);
  const setCompareTab = useLabStore((s) => s.setCompareTab);

  const [selectedPin, setSelectedPin] = useState<EdgePinSpec>(EDGE_PIN_SPECS[1]); // P0
  const [pinFilter, setPinFilter] = useState<'all' | PinCategory>('all');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && compareOpen) setCompareOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [compareOpen, setCompareOpen]);

  const filteredPins =
    pinFilter === 'all'
      ? EDGE_PIN_SPECS
      : EDGE_PIN_SPECS.filter((p) => p.category === pinFilter);

  return (
    <AnimatePresence>
      {compareOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-6 backdrop-blur-sm"
          onClick={() => setCompareOpen(false)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="compare-modal-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-700/80 bg-[#101824] shadow-2xl"
          >
            {/* モーダルヘッダー */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300">
                  <GitCompare className="h-5 w-5" />
                </div>
                <div>
                  <h2 id="compare-modal-title" className="text-base font-extrabold text-white">
                    ハードウェアリファレンス
                  </h2>
                  <p className="text-xs text-slate-400">
                    micro:bit V1 と V2 のちがい・25ピン完全ピン配置表
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setCompareTab('compare')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      compareTab === 'compare'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    V1 vs V2 比較表
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareTab('pinout')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      compareTab === 'pinout'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    25ピン配置マップ
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setCompareOpen(false)}
                  aria-label="閉じる"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* モーダル本文 */}
            <div className="flex-1 overflow-y-auto lab-scroll p-5">
              {compareTab === 'compare' ? (
                <div className="space-y-4">
                  {/* 要点まとめ */}
                  <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-300">
                      <Sparkles className="h-4 w-4" />
                      ひと目でわかる V2 の大進化ポイント！
                    </div>
                    <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-emerald-50">
                      micro:bit V2 は <strong>「スピーカー」「マイク」「金色タッチロゴ」「下辺のくぼみ」「電源オフ」</strong> が追加され、CPUは4倍高速・RAMは8倍にパワーアップしました！
                    </p>
                  </div>

                  {/* 比較テーブル */}
                  <div className="overflow-hidden rounded-2xl border border-slate-800">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 bg-slate-900/90 text-slate-400">
                          <th className="px-4 py-3 font-bold">項目</th>
                          <th className="px-4 py-3 font-bold">micro:bit V1</th>
                          <th className="px-4 py-3 font-bold text-emerald-300">micro:bit V2</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80 bg-[#0D141F]">
                        {V1_V2_COMPARE_ITEMS.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-800/40 transition">
                            <td className="px-4 py-3 align-top">
                              <div className="flex items-center gap-1.5 font-extrabold text-slate-100">
                                <span>{row.feature}</span>
                                {row.isMajorUpgrade && (
                                  <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-950">
                                    V2進化
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 text-[11px] text-slate-500">{row.category}</div>
                            </td>
                            <td className="px-4 py-3 align-top text-slate-400">{row.v1}</td>
                            <td className="px-4 py-3 align-top">
                              <div className="font-bold text-emerald-200">{row.v2}</div>
                              <div className="mt-1 text-[11px] text-slate-400">{row.note}</div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* インタラクティブ 25ピン エッジコネクタ図 */}
                  <div className="rounded-2xl border border-slate-800 bg-[#0B111A] p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                        <Cpu className="h-4 w-4" />
                        表面から見た 25ピン エッジコネクタ（各ピンをクリックして詳細表示）
                      </div>
                      <span className="text-[11px] text-slate-400">左(P3/0) → 右(GND)</span>
                    </div>

                    {/* ピンストリップ可視化 */}
                    <div className="mt-4 flex items-end justify-between gap-1 overflow-x-auto pb-2 pt-3">
                      {EDGE_PIN_SPECS.map((pin) => {
                        const active = selectedPin.slot === pin.slot;
                        const cat = PIN_CAT_META[pin.category];
                        return (
                          <button
                            key={pin.slot}
                            type="button"
                            onClick={() => setSelectedPin(pin)}
                            className={`group flex flex-col items-center rounded-t-lg border transition-all ${
                              pin.isLargeRing ? 'w-11 h-24 justify-between py-2' : 'w-5 h-16 justify-end pb-1.5'
                            } ${
                              active
                                ? 'ring-2 ring-white scale-105 z-10 ' + cat.color
                                : pin.isLargeRing
                                  ? 'bg-amber-400/85 text-slate-950 border-amber-300 hover:bg-amber-300'
                                  : 'bg-amber-500/35 text-amber-100 border-amber-400/40 hover:bg-amber-400/60'
                            }`}
                            title={`${pin.name} (${pin.functions.join(' / ')})`}
                          >
                            {pin.isLargeRing && (
                              <span className="h-5 w-5 rounded-full bg-[#0B111A] border-2 border-amber-200/80" />
                            )}
                            <span
                              className={`font-mono font-extrabold leading-none ${
                                pin.isLargeRing ? 'text-xs' : 'text-[9px] -rotate-90 mb-2'
                              }`}
                            >
                              {pin.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* 選択ピンの詳細カード */}
                    <div className="mt-3 rounded-xl border border-slate-700/80 bg-[#141D2A] p-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-amber-400 px-2.5 py-0.5 font-mono text-sm font-black text-slate-950">
                          {selectedPin.name}
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                            PIN_CAT_META[selectedPin.category].pill
                          }`}
                        >
                          {PIN_CAT_META[selectedPin.category].label}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          左から {selectedPin.slot} 番目の端子
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {selectedPin.functions.map((fn, idx) => (
                          <span
                            key={idx}
                            className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-200"
                          >
                            {fn}
                          </span>
                        ))}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {selectedPin.note}
                      </p>
                    </div>
                  </div>

                  {/* カテゴリフィルター＋ピン一覧 */}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPinFilter('all')}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                        pinFilter === 'all'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      すべて (25)
                    </button>
                    {(
                      ['ring-gpio', 'power', 'gpio', 'bus', 'led-shared', 'button'] as const
                    ).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPinFilter(cat)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                          pinFilter === cat
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {PIN_CAT_META[cat].label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredPins.map((pin) => (
                      <button
                        key={pin.slot}
                        type="button"
                        onClick={() => setSelectedPin(pin)}
                        className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                          selectedPin.slot === pin.slot
                            ? 'border-emerald-400 bg-emerald-500/10'
                            : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                        }`}
                      >
                        <span className="flex h-8 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-800 font-mono text-xs font-extrabold text-amber-300">
                          {pin.name}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-100">
                            {pin.functions.join(' / ')}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400 line-clamp-2">
                            {pin.note}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
