import React from 'react';
import {
  Compass,
  Eye,
  FlipHorizontal2,
  Maximize2,
  RotateCcw,
  RotateCw,
  Square,
  Tag,
} from 'lucide-react';
import { useLabStore } from '../store/useLabStore';
import type { CameraPreset } from '../types/microbit';

export const CameraToolbar: React.FC = () => {
  const autoRotate = useLabStore((s) => s.autoRotate);
  const showLabels = useLabStore((s) => s.showLabels);
  const mode = useLabStore((s) => s.mode);
  const setCameraPreset = useLabStore((s) => s.setCameraPreset);
  const toggleAutoRotate = useLabStore((s) => s.toggleAutoRotate);
  const toggleLabels = useLabStore((s) => s.toggleLabels);

  const presets: Array<{
    id: CameraPreset;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'iso', label: '斜め', icon: Compass },
    { id: 'front', label: '表', icon: Square },
    mode === 'robot' || mode === 'workbench'
      ? { id: 'top', label: '真上', icon: Eye }
      : { id: 'back', label: '裏', icon: FlipHorizontal2 },
    { id: 'wide', label: '全体', icon: Maximize2 },
    { id: 'reset', label: 'リセット', icon: RotateCcw },
  ];

  return (
    <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 flex w-full max-w-[calc(100%-1rem)] -translate-x-1/2 flex-col items-center gap-1.5 px-1">
      <div className="hidden sm:block max-w-full truncate rounded-full bg-slate-950/65 px-3 py-0.5 text-[11px] text-slate-400 backdrop-blur-sm border border-slate-800/70">
        {mode === 'workbench'
          ? '視点固定中（実寸 1:1 実験台）：端子クリックで配線 ／ ケーブルクリックで取り外し'
          : mode === 'robot'
            ? '視点固定中（240×170cm 超大型ロボット台）：スクロールでズーム ／「全体」「真上」ボタンでコース全景'
            : mode === 'assembly'
              ? '視点固定中：ドラッグで回転 ／ トレイの部品を選んで光る枠をクリック'
              : '視点固定中：ドラッグで360°回転 ／ スクロールで拡大縮小'}
      </div>

      <div className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-slate-700/80 bg-[#0F1722]/90 p-1.5 shadow-2xl backdrop-blur-md">
        {presets.map((p) => {
          const Icon = p.icon;
          return (
            <button
              key={p.id}
              id={`cam-preset-${p.id}`}
              type="button"
              onClick={() => setCameraPreset(p.id)}
              className="flex shrink-0 whitespace-nowrap items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-slate-800 hover:text-emerald-300 active:scale-95"
            >
              <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>{p.label}</span>
            </button>
          );
        })}

        <div className="mx-1 h-5 w-px shrink-0 bg-slate-700/80" />

        <button
          id="cam-toggle-autorotate"
          type="button"
          onClick={toggleAutoRotate}
          className={`flex shrink-0 whitespace-nowrap items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
            autoRotate
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <RotateCw className={`h-3.5 w-3.5 shrink-0 ${autoRotate ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">自動回転</span>
        </button>

        <button
          id="cam-toggle-labels"
          type="button"
          onClick={toggleLabels}
          className={`flex shrink-0 whitespace-nowrap items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
            showLabels
              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Tag className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">ラベル</span>
        </button>
      </div>
    </div>
  );
};
