import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLabStore } from './store/useLabStore';
import { Header } from './components/Header';
import { CameraToolbar } from './components/CameraToolbar';
import { LessonPanel } from './components/LessonPanel';
import { QuizPanel } from './components/QuizPanel';
import { AssemblyPanel } from './components/AssemblyPanel';
import { WorkbenchPanel } from './components/WorkbenchPanel';
import { CompareModal } from './components/CompareModal';
import { MicrobitScene } from './three/components/MicrobitScene';

export const App: React.FC = () => {
  const mode = useLabStore((s) => s.mode);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0B1117] text-slate-100">
      <Header />

      {/* メイン2ペインレイアウト（左: 3Dラボビューポート / 右: 学習・操作パネル） */}
      <main className="relative flex flex-1 flex-col lg:flex-row overflow-hidden">
        {/* 3D ビューポート */}
        <div className="relative flex-1 min-h-[46vh] lg:min-h-0">
          <MicrobitScene />
          <CameraToolbar />
        </div>

        {/* 右側インタラクティブ学習パネル */}
        <aside className="z-20 flex h-[48vh] lg:h-full w-full lg:w-[400px] xl:w-[430px] shrink-0 flex-col border-t lg:border-t-0 lg:border-l border-slate-800/90 bg-[#0E1520]/95 backdrop-blur-md">
          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.16 }}
              className="h-full w-full"
            >
              {mode === 'lesson' && <LessonPanel />}
              {mode === 'quiz' && <QuizPanel />}
              {mode === 'assembly' && <AssemblyPanel />}
              {mode === 'workbench' && <WorkbenchPanel />}
            </motion.div>
          </AnimatePresence>
        </aside>
      </main>

      {/* V1 vs V2 比較＆25ピン配置リファレンスモーダル */}
      <CompareModal />
    </div>
  );
};

export default App;
