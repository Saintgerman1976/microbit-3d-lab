import { create } from 'zustand';
import { ASSEMBLEABLE_PART_IDS, PARTS_BY_ID } from '../data/parts';
import { QUIZ_QUESTIONS } from '../data/quizzes';
import { WORKBENCH_MISSIONS } from '../data/missions';
import type {
  CameraPreset,
  ConfidenceLevel,
  LabMode,
  LedPatternId,
  PartId,
  QuizRecord,
  SolderBurst,
  WireConnection,
} from '../types/microbit';

/** 外部音声ファイル不要のプロシージャル Web Audio 効果音 */
let sharedAudioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playLabSound(
  type: 'click' | 'correct' | 'wrong' | 'solder' | 'melody' | 'buzz-warn' | 'wire',
  enabled: boolean
) {
  if (!enabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playTone = (
    freq: number,
    start: number,
    duration: number,
    wave: OscillatorType = 'triangle',
    gainPeak = 0.08
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  };

  if (type === 'click') {
    playTone(680, now, 0.06, 'sine', 0.06);
  } else if (type === 'wire') {
    playTone(520, now, 0.06, 'triangle', 0.06);
    playTone(780, now + 0.05, 0.08, 'triangle', 0.06);
  } else if (type === 'correct') {
    playTone(523.25, now, 0.12, 'triangle', 0.09);
    playTone(659.25, now + 0.09, 0.12, 'triangle', 0.09);
    playTone(783.99, now + 0.18, 0.22, 'triangle', 0.1);
  } else if (type === 'wrong') {
    playTone(240, now, 0.14, 'sawtooth', 0.05);
    playTone(195, now + 0.12, 0.18, 'sawtooth', 0.05);
  } else if (type === 'solder') {
    playTone(920, now, 0.07, 'sine', 0.07);
    playTone(1240, now + 0.06, 0.12, 'triangle', 0.08);
    playTone(1560, now + 0.13, 0.18, 'sine', 0.06);
  } else if (type === 'buzz-warn') {
    playTone(165, now, 0.18, 'sawtooth', 0.07);
    playTone(155, now + 0.2, 0.22, 'sawtooth', 0.07);
  } else if (type === 'melody') {
    const notes = [523.25, 587.33, 659.25, 783.99, 659.25, 1046.5];
    notes.forEach((f, i) => playTone(f, now + i * 0.12, 0.14, 'square', 0.045));
  }
}

export interface CameraGoal {
  position: [number, number, number];
  target: [number, number, number];
  key: number;
}

const CAMERA_PRESETS: Record<CameraPreset, { position: [number, number, number]; target: [number, number, number] }> = {
  iso: { position: [3.4, 2.3, 6.2], target: [0, 0, 0] },
  front: { position: [0, 0.05, 6.8], target: [0, 0, 0] },
  back: { position: [0, 0.05, -6.8], target: [0, 0, 0] },
  reset: { position: [3.2, 2.1, 6.4], target: [0, 0, 0] },
  assembly: { position: [0.6, 1.3, 8.1], target: [0, -1.05, 0] },
  workbench: { position: [0.3, 0.65, 8.7], target: [0, -1.15, 0.25] },
};

const WIRE_PALETTE = ['#F59E0B', '#EF4444', '#38BDF8', '#10B981', '#FACC15', '#475569'];

interface LabState {
  // Navigation & Global UI
  mode: LabMode;
  compareOpen: boolean;
  compareTab: 'compare' | 'pinout';
  soundEnabled: boolean;

  // Camera & Scene
  cameraGoal: CameraGoal | null;
  autoRotate: boolean;
  showLabels: boolean;

  // Lesson & Interactive Hardware
  selectedPartId: PartId | null;
  hoveredPartId: PartId | null;
  discoveredParts: PartId[];
  ledPattern: LedPatternId;
  buttonAPressed: boolean;
  buttonBPressed: boolean;
  logoTouched: boolean;
  micActive: boolean;
  speakerPlaying: boolean;

  // Quiz
  quizOrder: string[];
  quizIndex: number;
  quizHintLevel: number;
  quizConfidence: ConfidenceLevel | null;
  quizFeedback: {
    status: 'idle' | 'correct' | 'wrong';
    clickedPartId?: PartId;
    message?: string;
  };
  quizRecords: QuizRecord[];
  quizFinished: boolean;

  // Assembly
  installedParts: PartId[];
  pickedTrayPartId: PartId | null;
  flyingPart: { partId: PartId; startedAt: number } | null;
  solderBursts: SolderBurst[];
  assemblyStartedAt: number | null;
  assemblyCompletedSeconds: number | null;

  // Workbench
  activeMissionId: string;
  wires: WireConnection[];
  pendingTerminalId: string | null;
  selectedWireColor: string;
  isRunning: boolean;
  servoAngle: number;
  servoAutoSweep: boolean;
  ambientLight: number;
  completedMissions: string[];

  // Actions
  setMode: (mode: LabMode) => void;
  setCompareOpen: (open: boolean, tab?: 'compare' | 'pinout') => void;
  setCompareTab: (tab: 'compare' | 'pinout') => void;
  toggleSound: () => void;

  setCameraPreset: (preset: CameraPreset) => void;
  focusOnPart: (partId: PartId) => void;
  clearCameraGoal: () => void;
  toggleAutoRotate: () => void;
  toggleLabels: () => void;

  selectPart: (partId: PartId | null) => void;
  setHoveredPart: (partId: PartId | null) => void;
  setLedPattern: (pattern: LedPatternId) => void;
  triggerHardwareAction: (action: 'button-a' | 'button-b' | 'touch-logo' | 'reset' | 'speaker' | 'mic') => void;

  // Quiz actions
  answerQuizPart: (partId: PartId) => void;
  revealQuizHint: () => void;
  setQuizConfidence: (level: ConfidenceLevel) => void;
  skipQuizQuestion: () => void;
  nextQuizQuestion: () => void;
  restartQuiz: (missedOnly?: boolean) => void;

  // Assembly actions
  pickTrayPart: (partId: PartId | null) => void;
  placePartOnBoard: (targetPartId: PartId) => void;
  completeFlyIn: (partId: PartId) => void;
  pruneSolderBursts: (now: number) => void;
  resetAssembly: () => void;
  autoAssembleNext: () => void;

  // Workbench actions
  selectMission: (missionId: string) => void;
  clickTerminal: (terminalId: string) => void;
  cancelPendingTerminal: () => void;
  removeWire: (wireId: string) => void;
  clearWires: () => void;
  applySampleWires: () => void;
  toggleRunCircuit: () => void;
  setServoAngle: (angle: number) => void;
  setServoAutoSweep: (on: boolean) => void;
  setAmbientLight: (val: number) => void;
  setSelectedWireColor: (color: string) => void;
}

let cameraKeyCounter = 1;
const makeCameraGoal = (position: [number, number, number], target: [number, number, number]): CameraGoal => ({
  position,
  target,
  key: ++cameraKeyCounter,
});

export const useLabStore = create<LabState>((set, get) => ({
  mode: 'lesson',
  compareOpen: false,
  compareTab: 'compare',
  soundEnabled: true,

  cameraGoal: makeCameraGoal(CAMERA_PRESETS.iso.position, CAMERA_PRESETS.iso.target),
  autoRotate: false,
  showLabels: true,

  selectedPartId: 'led-matrix',
  hoveredPartId: null,
  discoveredParts: ['led-matrix'],
  ledPattern: 'heart',
  buttonAPressed: false,
  buttonBPressed: false,
  logoTouched: false,
  micActive: false,
  speakerPlaying: false,

  quizOrder: QUIZ_QUESTIONS.map((q) => q.id),
  quizIndex: 0,
  quizHintLevel: 0,
  quizConfidence: null,
  quizFeedback: { status: 'idle' },
  quizRecords: [],
  quizFinished: false,

  installedParts: [],
  pickedTrayPartId: ASSEMBLEABLE_PART_IDS[0],
  flyingPart: null,
  solderBursts: [],
  assemblyStartedAt: null,
  assemblyCompletedSeconds: null,

  activeMissionId: WORKBENCH_MISSIONS[0].id,
  wires: [],
  pendingTerminalId: null,
  selectedWireColor: '#F59E0B',
  isRunning: false,
  servoAngle: 90,
  servoAutoSweep: true,
  ambientLight: 25,
  completedMissions: [],

  setMode: (mode) => {
    const state = get();
    playLabSound('click', state.soundEnabled);
    if (mode === 'assembly') {
      const firstRemaining =
        ASSEMBLEABLE_PART_IDS.find((id) => !state.installedParts.includes(id)) ?? null;
      const side = firstRemaining ? PARTS_BY_ID[firstRemaining].side : 'front';
      set({
        mode,
        autoRotate: false,
        pickedTrayPartId: firstRemaining,
        assemblyStartedAt: state.assemblyStartedAt ?? Date.now(),
        cameraGoal: makeCameraGoal(
          side === 'back' ? [0.6, 1.3, -8.1] : CAMERA_PRESETS.assembly.position,
          CAMERA_PRESETS.assembly.target
        ),
      });
    } else if (mode === 'workbench') {
      set({
        mode,
        autoRotate: false,
        pendingTerminalId: null,
        cameraGoal: makeCameraGoal(
          CAMERA_PRESETS.workbench.position,
          CAMERA_PRESETS.workbench.target
        ),
      });
    } else if (mode === 'quiz') {
      set({
        mode,
        autoRotate: false,
        showLabels: false, // クイズ中はラベルでネタバレしないよう自動でOFF（トグルは可能）
        cameraGoal: makeCameraGoal(CAMERA_PRESETS.iso.position, CAMERA_PRESETS.iso.target),
      });
    } else {
      set({
        mode,
        showLabels: true,
        cameraGoal: makeCameraGoal(CAMERA_PRESETS.iso.position, CAMERA_PRESETS.iso.target),
      });
    }
  },

  setCompareOpen: (open, tab) =>
    set((s) => ({
      compareOpen: open,
      compareTab: tab ?? s.compareTab,
    })),

  setCompareTab: (tab) => set({ compareTab: tab }),

  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),

  setCameraPreset: (preset) => {
    const p = CAMERA_PRESETS[preset];
    set({
      cameraGoal: makeCameraGoal(p.position, p.target),
      autoRotate: preset === 'reset' ? false : get().autoRotate,
    });
  },

  focusOnPart: (partId) => {
    const part = PARTS_BY_ID[partId];
    if (!part) return;
    set({
      autoRotate: false,
      cameraGoal: makeCameraGoal(part.focusCamera, [part.position[0] * 0.45, part.position[1] * 0.45, 0]),
    });
  },

  clearCameraGoal: () => set({ cameraGoal: null }),

  toggleAutoRotate: () => set((s) => ({ autoRotate: !s.autoRotate, cameraGoal: null })),

  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),

  selectPart: (partId) => {
    const state = get();
    if (!partId) {
      set({ selectedPartId: null });
      return;
    }
    playLabSound('click', state.soundEnabled);
    const discovered = state.discoveredParts.includes(partId)
      ? state.discoveredParts
      : [...state.discoveredParts, partId];
    const part = PARTS_BY_ID[partId];
    set({
      selectedPartId: partId,
      discoveredParts: discovered,
      autoRotate: false,
      cameraGoal: makeCameraGoal(part.focusCamera, [part.position[0] * 0.45, part.position[1] * 0.45, 0]),
    });
  },

  setHoveredPart: (partId) => set({ hoveredPartId: partId }),

  setLedPattern: (pattern) => {
    playLabSound('click', get().soundEnabled);
    set({ ledPattern: pattern });
  },

  triggerHardwareAction: (action) => {
    const { soundEnabled } = get();
    if (action === 'button-a') {
      playLabSound('click', soundEnabled);
      set({ buttonAPressed: true, ledPattern: 'smile' });
      window.setTimeout(() => set({ buttonAPressed: false }), 260);
    } else if (action === 'button-b') {
      playLabSound('click', soundEnabled);
      set({ buttonBPressed: true, ledPattern: 'arrow' });
      window.setTimeout(() => set({ buttonBPressed: false }), 260);
    } else if (action === 'touch-logo') {
      playLabSound('correct', soundEnabled);
      set({ logoTouched: true, ledPattern: 'heart' });
      window.setTimeout(() => set({ logoTouched: false }), 650);
    } else if (action === 'reset') {
      playLabSound('click', soundEnabled);
      set({ ledPattern: 'off' });
      window.setTimeout(() => set({ ledPattern: 'heart' }), 420);
    } else if (action === 'speaker') {
      playLabSound('melody', soundEnabled);
      set({ speakerPlaying: true, ledPattern: 'music' });
      window.setTimeout(() => set({ speakerPlaying: false }), 950);
    } else if (action === 'mic') {
      const next = !get().micActive;
      playLabSound('click', soundEnabled);
      set({ micActive: next });
    }
  },

  // ======================== QUIZ ========================
  answerQuizPart: (partId) => {
    const state = get();
    if (state.quizFinished || state.quizFeedback.status === 'correct') return;
    const currentId = state.quizOrder[state.quizIndex];
    const question = QUIZ_QUESTIONS.find((q) => q.id === currentId);
    if (!question) return;

    if (partId === question.targetPartId) {
      playLabSound('correct', state.soundEnabled);
      const existing = state.quizRecords.find((r) => r.questionId === question.id);
      const record: QuizRecord = {
        questionId: question.id,
        targetPartId: question.targetPartId,
        correct: true,
        skipped: false,
        attempts: (existing?.attempts ?? 0) + 1,
        hintsUsed: state.quizHintLevel,
        confidence: state.quizConfidence ?? undefined,
      };
      const updatedRecords = [
        ...state.quizRecords.filter((r) => r.questionId !== question.id),
        record,
      ];
      const targetPart = PARTS_BY_ID[partId];
      set({
        quizFeedback: {
          status: 'correct',
          clickedPartId: partId,
          message: `大正解！「${targetPart.name}」を見つけたよ！`,
        },
        quizRecords: updatedRecords,
        cameraGoal: makeCameraGoal(targetPart.focusCamera, [
          targetPart.position[0] * 0.45,
          targetPart.position[1] * 0.45,
          0,
        ]),
      });
    } else {
      playLabSound('wrong', state.soundEnabled);
      const clickedPart = PARTS_BY_ID[partId];
      const existing = state.quizRecords.find((r) => r.questionId === question.id);
      const updatedRecords = [
        ...state.quizRecords.filter((r) => r.questionId !== question.id),
        {
          questionId: question.id,
          targetPartId: question.targetPartId,
          correct: false,
          skipped: false,
          attempts: (existing?.attempts ?? 0) + 1,
          hintsUsed: state.quizHintLevel,
          confidence: state.quizConfidence ?? undefined,
        },
      ];
      set({
        quizFeedback: {
          status: 'wrong',
          clickedPartId: partId,
          message: `おしい！それは「${clickedPart.shortName}」だよ。ヒントを見ながら探してみよう！`,
        },
        quizRecords: updatedRecords,
      });
    }
  },

  revealQuizHint: () => {
    const state = get();
    const nextHint = Math.min(3, state.quizHintLevel + 1);
    playLabSound('click', state.soundEnabled);
    const currentId = state.quizOrder[state.quizIndex];
    const question = QUIZ_QUESTIONS.find((q) => q.id === currentId);

    // ヒント3のときはカメラを対象パーツの面に向けてあげる
    let nextGoal = state.cameraGoal;
    if (nextHint === 3 && question) {
      const part = PARTS_BY_ID[question.targetPartId];
      nextGoal = makeCameraGoal(
        part.side === 'front' ? CAMERA_PRESETS.front.position : CAMERA_PRESETS.back.position,
        [0, 0, 0]
      );
    }
    set({ quizHintLevel: nextHint, cameraGoal: nextGoal });
  },

  setQuizConfidence: (level) => set({ quizConfidence: level }),

  skipQuizQuestion: () => {
    const state = get();
    const currentId = state.quizOrder[state.quizIndex];
    const question = QUIZ_QUESTIONS.find((q) => q.id === currentId);
    if (!question) return;
    playLabSound('click', state.soundEnabled);
    const updatedRecords = [
      ...state.quizRecords.filter((r) => r.questionId !== question.id),
      {
        questionId: question.id,
        targetPartId: question.targetPartId,
        correct: false,
        skipped: true,
        attempts: 0,
        hintsUsed: state.quizHintLevel,
        confidence: state.quizConfidence ?? undefined,
      },
    ];
    const isLast = state.quizIndex + 1 >= state.quizOrder.length;
    set({
      quizRecords: updatedRecords,
      quizIndex: isLast ? state.quizIndex : state.quizIndex + 1,
      quizHintLevel: 0,
      quizConfidence: null,
      quizFeedback: { status: 'idle' },
      quizFinished: isLast,
    });
  },

  nextQuizQuestion: () => {
    const state = get();
    playLabSound('click', state.soundEnabled);
    const isLast = state.quizIndex + 1 >= state.quizOrder.length;
    if (isLast) {
      set({ quizFinished: true });
    } else {
      set({
        quizIndex: state.quizIndex + 1,
        quizHintLevel: 0,
        quizConfidence: null,
        quizFeedback: { status: 'idle' },
      });
    }
  },

  restartQuiz: (missedOnly = false) => {
    const state = get();
    playLabSound('click', state.soundEnabled);
    let nextOrder = QUIZ_QUESTIONS.map((q) => q.id);
    if (missedOnly) {
      const missedIds = state.quizRecords
        .filter((r) => !r.correct || r.skipped)
        .map((r) => r.questionId);
      if (missedIds.length > 0) {
        nextOrder = missedIds;
      }
    }
    set({
      quizOrder: nextOrder,
      quizIndex: 0,
      quizHintLevel: 0,
      quizConfidence: null,
      quizFeedback: { status: 'idle' },
      quizRecords: [],
      quizFinished: false,
      cameraGoal: makeCameraGoal(CAMERA_PRESETS.iso.position, CAMERA_PRESETS.iso.target),
    });
  },

  // ======================== ASSEMBLY ========================
  pickTrayPart: (partId) => {
    const state = get();
    if (!partId || state.installedParts.includes(partId) || state.flyingPart) return;
    playLabSound('click', state.soundEnabled);
    const part = PARTS_BY_ID[partId];
    // 選んだ部品が取り付く面（表/裏）へカメラをやさしく向ける
    const targetCam: [number, number, number] =
      part.side === 'front' ? [0.6, 1.25, 8.0] : [-0.6, 1.25, -8.0];
    set({
      pickedTrayPartId: partId,
      autoRotate: false,
      cameraGoal: makeCameraGoal(targetCam, [0, -0.9, 0]),
    });
  },

  placePartOnBoard: (targetPartId) => {
    const state = get();
    if (state.flyingPart) return;
    if (state.installedParts.includes(targetPartId)) return;
    if (state.pickedTrayPartId !== targetPartId) {
      // 違う場所をクリックしたときは軽く注意音
      playLabSound('wrong', state.soundEnabled);
      return;
    }
    playLabSound('wire', state.soundEnabled);
    set({
      flyingPart: { partId: targetPartId, startedAt: performance.now() },
    });
  },

  completeFlyIn: (partId) => {
    const state = get();
    if (state.installedParts.includes(partId)) {
      set({ flyingPart: null });
      return;
    }
    playLabSound('solder', state.soundEnabled);
    const part = PARTS_BY_ID[partId];
    const nextInstalled = [...state.installedParts, partId];
    const remaining = ASSEMBLEABLE_PART_IDS.filter((id) => !nextInstalled.includes(id));
    const allDone = remaining.length === 0;
    const elapsed =
      allDone && state.assemblyStartedAt
        ? Math.max(1, Math.round((Date.now() - state.assemblyStartedAt) / 1000))
        : state.assemblyCompletedSeconds;

    const burst: SolderBurst = {
      id: `${partId}-${Date.now()}`,
      partId,
      position: part.position,
      side: part.side,
      createdAt: performance.now(),
    };

    const nextPick = remaining[0] ?? null;
    let nextCam = state.cameraGoal;
    if (allDone) {
      playLabSound('correct', state.soundEnabled);
      nextCam = makeCameraGoal(CAMERA_PRESETS.iso.position, [0, 0, 0]);
    } else if (nextPick && PARTS_BY_ID[nextPick].side !== part.side) {
      const nextSide = PARTS_BY_ID[nextPick].side;
      nextCam = makeCameraGoal(
        nextSide === 'front' ? [0.6, 1.25, 8.0] : [-0.6, 1.25, -8.0],
        [0, -0.9, 0]
      );
    }

    set({
      installedParts: nextInstalled,
      flyingPart: null,
      pickedTrayPartId: nextPick,
      solderBursts: [...state.solderBursts, burst],
      assemblyCompletedSeconds: elapsed,
      cameraGoal: nextCam,
    });
  },

  pruneSolderBursts: (now) => {
    const bursts = get().solderBursts;
    if (bursts.length === 0) return;
    const filtered = bursts.filter((b) => now - b.createdAt < 1400);
    if (filtered.length !== bursts.length) {
      set({ solderBursts: filtered });
    }
  },

  resetAssembly: () => {
    playLabSound('click', get().soundEnabled);
    const first = ASSEMBLEABLE_PART_IDS[0];
    set({
      installedParts: [],
      pickedTrayPartId: first,
      flyingPart: null,
      solderBursts: [],
      assemblyStartedAt: Date.now(),
      assemblyCompletedSeconds: null,
      cameraGoal: makeCameraGoal(CAMERA_PRESETS.assembly.position, CAMERA_PRESETS.assembly.target),
    });
  },

  autoAssembleNext: () => {
    const state = get();
    if (state.flyingPart) return;
    const nextId =
      state.pickedTrayPartId && !state.installedParts.includes(state.pickedTrayPartId)
        ? state.pickedTrayPartId
        : ASSEMBLEABLE_PART_IDS.find((id) => !state.installedParts.includes(id)) ?? null;
    if (!nextId) return;
    const part = PARTS_BY_ID[nextId];
    set({
      pickedTrayPartId: nextId,
      cameraGoal: makeCameraGoal(
        part.side === 'front' ? [0.6, 1.25, 8.0] : [-0.6, 1.25, -8.0],
        [0, -0.9, 0]
      ),
    });
    window.setTimeout(() => {
      get().placePartOnBoard(nextId);
    }, 180);
  },

  // ======================== WORKBENCH ========================
  selectMission: (missionId) => {
    playLabSound('click', get().soundEnabled);
    set({
      activeMissionId: missionId,
      wires: [],
      pendingTerminalId: null,
      isRunning: false,
      cameraGoal: makeCameraGoal(
        CAMERA_PRESETS.workbench.position,
        CAMERA_PRESETS.workbench.target
      ),
    });
  },

  clickTerminal: (terminalId) => {
    const state = get();
    if (!state.pendingTerminalId) {
      playLabSound('click', state.soundEnabled);
      set({ pendingTerminalId: terminalId });
      return;
    }

    if (state.pendingTerminalId === terminalId) {
      set({ pendingTerminalId: null });
      return;
    }

    const from = state.pendingTerminalId;
    const to = terminalId;
    // すでに同じ2端子間に配線があれば重複追加せず解除
    const existing = state.wires.find(
      (w) => (w.from === from && w.to === to) || (w.from === to && w.to === from)
    );
    if (existing) {
      playLabSound('click', state.soundEnabled);
      set({
        wires: state.wires.filter((w) => w.id !== existing.id),
        pendingTerminalId: null,
        isRunning: false,
      });
      return;
    }

    // 端子名に応じた自然なケーブル色を選ぶ（ユーザーが手動変更していなければ）
    let autoColor = state.selectedWireColor;
    if (from === 'mb-gnd' || to === 'mb-gnd' || from.includes('gnd') || to.includes('gnd') || from.includes('neg') || to.includes('neg')) {
      autoColor = '#475569';
    } else if (from === 'mb-3v' || to === 'mb-3v' || from.includes('vcc') || to.includes('vcc')) {
      autoColor = '#EF4444';
    } else if (from === 'mb-p1' || to === 'mb-p1' || from.includes('sig') || to.includes('sig')) {
      autoColor = '#FACC15';
    } else {
      autoColor = WIRE_PALETTE[state.wires.length % WIRE_PALETTE.length];
    }

    playLabSound('wire', state.soundEnabled);
    const newWire: WireConnection = {
      id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      from,
      to,
      color: autoColor,
    };

    set({
      wires: [...state.wires, newWire],
      pendingTerminalId: null,
      isRunning: false,
    });
  },

  cancelPendingTerminal: () => set({ pendingTerminalId: null }),

  removeWire: (wireId) => {
    playLabSound('click', get().soundEnabled);
    set((s) => ({
      wires: s.wires.filter((w) => w.id !== wireId),
      isRunning: false,
    }));
  },

  clearWires: () => {
    playLabSound('click', get().soundEnabled);
    set({ wires: [], pendingTerminalId: null, isRunning: false });
  },

  applySampleWires: () => {
    const state = get();
    const mission = WORKBENCH_MISSIONS.find((m) => m.id === state.activeMissionId);
    if (!mission) return;
    playLabSound('wire', state.soundEnabled);
    const wires: WireConnection[] = mission.sampleWires.map((sw, idx) => ({
      id: `sample-${mission.id}-${idx}`,
      from: sw.from,
      to: sw.to,
      color: sw.color,
    }));
    set({ wires, pendingTerminalId: null, isRunning: false });
  },

  toggleRunCircuit: () => {
    const state = get();
    if (state.isRunning) {
      playLabSound('click', state.soundEnabled);
      set({ isRunning: false });
      return;
    }
    const mission = WORKBENCH_MISSIONS.find((m) => m.id === state.activeMissionId);
    if (!mission) return;
    const diag = mission.validate(state.wires);
    if (diag.canRun) {
      if (mission.rigKind === 'buzzer') {
        playLabSound('melody', state.soundEnabled);
      } else {
        playLabSound('correct', state.soundEnabled);
      }
      const completed = state.completedMissions.includes(mission.id)
        ? state.completedMissions
        : [...state.completedMissions, mission.id];
      set({ isRunning: true, completedMissions: completed });
    } else {
      playLabSound('buzz-warn', state.soundEnabled);
      // 危険・警告演出を見せるために一瞬 isRunning は false のままにする
      set({ isRunning: false });
    }
  },

  setServoAngle: (angle) => set({ servoAngle: Math.max(0, Math.min(180, angle)), servoAutoSweep: false }),

  setServoAutoSweep: (on) => set({ servoAutoSweep: on }),

  setAmbientLight: (val) => set({ ambientLight: Math.max(0, Math.min(100, val)) }),

  setSelectedWireColor: (color) => set({ selectedWireColor: color }),
}));
