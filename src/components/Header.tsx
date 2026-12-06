import React from 'react';
import {
  BookOpen,
  Bot,
  Cpu,
  GitCompare,
  HelpCircle,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import { useLabStore } from '../store/useLabStore';
import type { LabMode } from '../types/microbit';

const NAV_ITEMS: Array<{
  mode: LabMode;
  label: string;
  en: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { mode: 'lesson', label: '観察', en: 'Lesson', icon: BookOpen },
  { mode: 'quiz', label: 'クイズ', en: 'Quiz', icon: HelpCircle },
  { mode: 'assembly', label: '組み立て', en: 'Assembly', icon: Wrench },
  { mode: 'workbench', label: '配線実験', en: 'Workbench', icon: Zap },
  { mode: 'robot', label: 'ロボット', en: 'Tiny:bit', icon: Bot },
];

export const Header: React.FC = () => {
  const mode = useLabStore((s) => s.mode);
  const soundEnabled = useLabStore((s) => s.soundEnabled);
  const setMode = useLabStore((s) => s.setMode);
  const setCompareOpen = useLabStore((s) => s.setCompareOpen);
  const toggleSound = useLabStore((s) => s.toggleSound);

  return (
    <header className="relative z-40 flex h-14 w-full min-w-0 shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-slate-800/90 bg-[#0E1520]/95 px-3 sm:px-5 backdrop-blur-md">
      {/* 左：ロゴ＆タイトル */}
      <div className="flex shrink-0 items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 shadow-inner">
          <Cpu className="h-5 w-5" />
        </div>
        <div className="leading-tight whitespace-nowrap">
          <div className="flex items-center gap-2">
            <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-slate-100">
              micro:bit 3D Lab
            </h1>
            <span className="hidden sm:inline-flex items-center rounded-md bg-amber-400/15 border border-amber-400/35 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-300">
              V2対応
            </span>
          </div>
          <p className="hidden xl:block text-[11px] text-slate-400">
            マイクロビット 3Dハードウェア＆回路ラボ
          </p>
        </div>
      </div>

      {/* 中央：4モード切替ナビゲーション */}
      <nav aria-label="学習モード" className="flex shrink-0 items-center gap-1 rounded-xl bg-slate-900/90 p-1 border border-slate-800">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = mode === item.mode;
          return (
            <button
              key={item.mode}
              id={`nav-mode-${item.mode}`}
              type="button"
              onClick={() => setMode(item.mode)}
              className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-bold transition-all ${
                active
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
              <span
                className={`hidden xl:inline text-[10px] font-semibold ${
                  active ? 'text-slate-900/75' : 'text-slate-500'
                }`}
              >
                {item.en}
              </span>
            </button>
          );
        })}
      </nav>

      {/* 右：V1/V2比較・ピン表 & 効果音トグル */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          id="nav-open-compare"
          type="button"
          onClick={() => setCompareOpen(true)}
          className="flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:border-amber-400/50 hover:bg-slate-800 hover:text-amber-300"
        >
          <GitCompare className="h-4 w-4 shrink-0 text-amber-400" />
          <span className="hidden sm:inline">V1/V2比較・ピン表</span>
          <span className="sm:hidden">比較</span>
        </button>

        <button
          id="nav-toggle-sound"
          type="button"
          onClick={toggleSound}
          title={soundEnabled ? '効果音をオフにする' : '効果音をオンにする'}
          aria-label={soundEnabled ? '効果音をオフにする' : '効果音をオンにする'}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${
            soundEnabled
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
              : 'border-slate-700 bg-slate-800/70 text-slate-500 hover:text-slate-300'
          }`}
        >
          {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
};
