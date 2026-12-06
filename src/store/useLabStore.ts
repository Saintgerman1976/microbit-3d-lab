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
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playToneNote(freq: number, enabled: boolean, duration = 0.22) {
  if (!enabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.05, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playLabSound(
  type: 'click' | 'correct' | 'wrong' | 'solder' | 'melody' | 'buzz-warn' | 'wire' | 'chime' | 'relay',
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
  } else if (type === 'relay') {
    playTone(1200, now, 0.03, 'square', 0.05);
    playTone(420, now + 0.025, 0.04, 'triangle', 0.06);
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
  } else if (type === 'chime') {
    playTone(659.25, now, 0.24, 'sine', 0.09);
    playTone(523.25, now + 0.24, 0.42, 'sine', 0.09);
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

const CAMERA_PRESETS: Record<
  CameraPreset,
  { position: [number, number, number]; target: [number, number, number] }
> = {
  iso: { position: [2.8, 1.8, 7.2], target: [0, -0.45, 0] },
  front: { position: [0, -0.35, 7.6], target: [0, -0.35, 0] },
  back: { position: [0, 0.05, -7.2], target: [0, 0, 0] },
  wide: { position: [0.3, 0.65, 9.2], target: [0, -1.15, 0.25] },
  reset: { position: [2.2, 1.35, 8.2], target: [0, -0.7, 0] },
};

const WIRE_PALETTE = ['#F59E0B', '#EF4444', '#38BDF8', '#10B981', '#FACC15', '#475569'];

export type TrafficPhase = 'green' | 'yellow' | 'red';

interface LabState {
  mode: LabMode;
  compareOpen: boolean;
  compareTab: 'compare' | 'pinout';
  soundEnabled: boolean;

  cameraGoal: CameraGoal | null;
  autoRotate: boolean;
  showLabels: boolean;

  selectedPartId: PartId | null;
  hoveredPartId: PartId | null;
  discoveredParts: PartId[];
  ledPattern: LedPatternId;
  buttonAPressed: boolean;
  buttonBPressed: boolean;
  logoTouched: boolean;
  micActive: boolean;
  speakerPlaying: boolean;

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

  installedParts: PartId[];
  pickedTrayPartId: PartId | null;
  flyingPart: { partId: PartId; startedAt: number } | null;
  solderBursts: SolderBurst[];
  assemblyStartedAt: number | null;
  assemblyCompletedSeconds: number | null;

  // Workbench (全30ミッション対応)
  activeMissionId: string;
  wires: WireConnection[];
  pendingTerminalId: string | null;
  selectedWireColor: string;
  isRunning: boolean;
  completedMissions: string[];

  // インタラクティブ制御パラメータ（全30ミッション共通・専用）
  servoAngle: number;
  servoAngle2: number;
  servoAutoSweep: boolean;
  ambientLight: number;
  trafficPhase: TrafficPhase;
  trafficAuto: boolean;
  extButtonPressed: boolean;
  potValue: number;
  rgbState: { r: boolean; g: boolean; b: boolean };
  distanceCm: number;
  soilMoisture: number;
  simLevel: number; // 0..100 汎用スライダー（風量・温度・音量・雨量・傾き・炎・黒線・磁石距離など）
  simToggle: boolean; // 汎用スイッチ（踏切閉鎖・人感検知・タッチランプ・リレーON・バイブONなど）
  simMode: number; // 0 | 1 | 2 汎用パターン切替（NeoPixelパターン・レベルメーター等）

  // Actions
  setMode: (mode: LabMode) => void;
  setCompareOpen: (open: boolean, tab?: 'compare' | 'pinout') => void;
  setCompareTab: (tab: 'compare' | 'pinout') => void;
  toggleSound: () => void;

  setCameraPreset: (preset: CameraPreset) => void;
  clearCameraGoal: () => void;
  toggleAutoRotate: () => void;
  toggleLabels: () => void;

  selectPart: (partId: PartId | null) => void;
  setHoveredPart: (partId: PartId | null) => void;
  setLedPattern: (pattern: LedPatternId) => void;
  triggerHardwareAction: (
    action: 'button-a' | 'button-b' | 'touch-logo' | 'reset' | 'speaker' | 'mic'
  ) => void;

  answerQuizPart: (partId: PartId) => void;
  revealQuizHint: () => void;
  setQuizConfidence: (level: ConfidenceLevel) => void;
  skipQuizQuestion: () => void;
  nextQuizQuestion: () => void;
  restartQuiz: (missedOnly?: boolean) => void;

  pickTrayPart: (partId: PartId | null) => void;
  placePartOnBoard: (targetPartId: PartId) => void;
  completeFlyIn: (partId: PartId) => void;
  pruneSolderBursts: (now: number) => void;
  resetAssembly: () => void;
  autoAssembleNext: () => void;

  selectMission: (missionId: string) => void;
  clickTerminal: (terminalId: string) => void;
  cancelPendingTerminal: () => void;
  removeWire: (wireId: string) => void;
  clearWires: () => void;
  applySampleWires: () => void;
  toggleRunCircuit: () => void;
  setServoAngle: (angle: number) => void;
  setServoAngle2: (angle: number) => void;
  setServoAutoSweep: (on: boolean) => void;
  setAmbientLight: (val: number) => void;
  setTrafficPhase: (phase: TrafficPhase) => void;
  setTrafficAuto: (on: boolean) => void;
  setExtButtonPressed: (pressed: boolean) => void;
  setPotValue: (val: number) => void;
  toggleRgbChannel: (ch: 'r' | 'g' | 'b') => void;
  setRgbPreset: (r: boolean, g: boolean, b: boolean) => void;
  setDistanceCm: (cm: number) => void;
  setSoilMoisture: (val: number) => void;
  setSimLevel: (val: number) => void;
  setSimToggle: (on: boolean) => void;
  setSimMode: (mode: number) => void;
  setSelectedWireColor: (color: string) => void;
}

let cameraKeyCounter = 1;
const makeCameraGoal = (
  position: [number, number, number],
  target: [number, number, number]
): CameraGoal => ({
  position,
  target,
  key: ++cameraKeyCounter,
});

export const useLabStore = create<LabState>((set, get) => ({
  mode: 'lesson',
  compareOpen: false,
  compareTab: 'compare',
  soundEnabled: true,

  cameraGoal: null,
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
  completedMissions: [],

  servoAngle: 90,
  servoAngle2: 90,
  servoAutoSweep: true,
  ambientLight: 25,
  trafficPhase: 'green',
  trafficAuto: true,
  extButtonPressed: false,
  potValue: 70,
  rgbState: { r: true, g: true, b: false },
  distanceCm: 35,
  soilMoisture: 22,
  simLevel: 65,
  simToggle: true,
  simMode: 0,

  setMode: (mode) => {
    const state = get();
    playLabSound('click', state.soundEnabled);
    if (mode === 'assembly') {
      const firstRemaining =
        ASSEMBLEABLE_PART_IDS.find((id) => !state.installedParts.includes(id)) ?? null;
      set({
        mode,
        pickedTrayPartId: firstRemaining,
        assemblyStartedAt: state.assemblyStartedAt ?? Date.now(),
      });
    } else if (mode === 'workbench') {
      set({ mode, pendingTerminalId: null });
    } else if (mode === 'quiz') {
      set({ mode, showLabels: false });
    } else {
      set({ mode, showLabels: true });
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
    set({ selectedPartId: partId, discoveredParts: discovered });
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
    set({ quizHintLevel: nextHint });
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
      if (missedIds.length > 0) nextOrder = missedIds;
    }
    set({
      quizOrder: nextOrder,
      quizIndex: 0,
      quizHintLevel: 0,
      quizConfidence: null,
      quizFeedback: { status: 'idle' },
      quizRecords: [],
      quizFinished: false,
    });
  },

  pickTrayPart: (partId) => {
    const state = get();
    if (!partId || state.installedParts.includes(partId) || state.flyingPart) return;
    playLabSound('click', state.soundEnabled);
    set({ pickedTrayPartId: partId });
  },

  placePartOnBoard: (targetPartId) => {
    const state = get();
    if (state.flyingPart) return;
    if (state.installedParts.includes(targetPartId)) return;
    if (state.pickedTrayPartId !== targetPartId) {
      playLabSound('wrong', state.soundEnabled);
      return;
    }
    playLabSound('wire', state.soundEnabled);
    set({ flyingPart: { partId: targetPartId, startedAt: performance.now() } });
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
    if (allDone) playLabSound('correct', state.soundEnabled);

    set({
      installedParts: nextInstalled,
      flyingPart: null,
      pickedTrayPartId: remaining[0] ?? null,
      solderBursts: [...state.solderBursts, burst],
      assemblyCompletedSeconds: elapsed,
    });
  },

  pruneSolderBursts: (now) => {
    const bursts = get().solderBursts;
    if (bursts.length === 0) return;
    const filtered = bursts.filter((b) => now - b.createdAt < 1400);
    if (filtered.length !== bursts.length) set({ solderBursts: filtered });
  },

  resetAssembly: () => {
    playLabSound('click', get().soundEnabled);
    set({
      installedParts: [],
      pickedTrayPartId: ASSEMBLEABLE_PART_IDS[0],
      flyingPart: null,
      solderBursts: [],
      assemblyStartedAt: Date.now(),
      assemblyCompletedSeconds: null,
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
    set({ pickedTrayPartId: nextId });
    window.setTimeout(() => {
      get().placePartOnBoard(nextId);
    }, 80);
  },

  selectMission: (missionId) => {
    playLabSound('click', get().soundEnabled);
    set({
      activeMissionId: missionId,
      wires: [],
      pendingTerminalId: null,
      isRunning: false,
      extButtonPressed: false,
      simLevel: 65,
      simToggle: true,
      simMode: 0,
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

    let autoColor = state.selectedWireColor;
    if (
      from === 'mb-gnd' ||
      to === 'mb-gnd' ||
      from.includes('gnd') ||
      to.includes('gnd') ||
      from.includes('neg') ||
      to.includes('neg')
    ) {
      autoColor = '#475569';
    } else if (
      from === 'mb-3v' ||
      to === 'mb-3v' ||
      from.includes('vcc') ||
      to.includes('vcc')
    ) {
      autoColor = '#EF4444';
    } else if (from.includes('-r') || to.includes('-r')) {
      autoColor = '#EF4444';
    } else if (from.includes('-g') || to.includes('-g')) {
      autoColor = '#10B981';
    } else if (from.includes('-b') || to.includes('-b')) {
      autoColor = '#3B82F6';
    } else if (from.includes('-y') || to.includes('-y') || from.includes('trig') || to.includes('trig')) {
      autoColor = '#FACC15';
    } else if (from === 'mb-p1' || to === 'mb-p1' || from.includes('sig') || to.includes('sig')) {
      autoColor = '#FACC15';
    } else {
      autoColor = WIRE_PALETTE[state.wires.length % WIRE_PALETTE.length];
    }

    playLabSound('wire', state.soundEnabled);
    set({
      wires: [
        ...state.wires,
        {
          id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          from,
          to,
          color: autoColor,
        },
      ],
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
    set({
      wires: mission.sampleWires.map((sw, idx) => ({
        id: `sample-${mission.id}-${idx}`,
        from: sw.from,
        to: sw.to,
        color: sw.color,
      })),
      pendingTerminalId: null,
      isRunning: false,
    });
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
      } else if (mission.rigKind === 'relay-lamp') {
        playLabSound('relay', state.soundEnabled);
      } else {
        playLabSound('correct', state.soundEnabled);
      }
      const completed = state.completedMissions.includes(mission.id)
        ? state.completedMissions
        : [...state.completedMissions, mission.id];
      set({ isRunning: true, completedMissions: completed });
    } else {
      playLabSound('buzz-warn', state.soundEnabled);
      set({ isRunning: false });
    }
  },

  setServoAngle: (angle) =>
    set({ servoAngle: Math.max(0, Math.min(180, angle)), servoAutoSweep: false }),

  setServoAngle2: (angle) =>
    set({ servoAngle2: Math.max(0, Math.min(180, angle)), servoAutoSweep: false }),

  setServoAutoSweep: (on) => set({ servoAutoSweep: on }),

  setAmbientLight: (val) => set({ ambientLight: Math.max(0, Math.min(100, val)) }),

  setTrafficPhase: (phase) => {
    playLabSound('click', get().soundEnabled);
    set({ trafficPhase: phase, trafficAuto: false });
  },

  setTrafficAuto: (on) => set({ trafficAuto: on }),

  setExtButtonPressed: (pressed) => {
    const state = get();
    if (pressed) {
      const m = WORKBENCH_MISSIONS.find((x) => x.id === state.activeMissionId);
      if (m?.rigKind === 'doorbell-buzzer' && state.isRunning) {
        playLabSound('chime', state.soundEnabled);
      } else {
        playLabSound('click', state.soundEnabled);
      }
    }
    set({ extButtonPressed: pressed });
  },

  setPotValue: (val) => set({ potValue: Math.max(0, Math.min(100, val)) }),

  toggleRgbChannel: (ch) => {
    playLabSound('click', get().soundEnabled);
    set((s) => ({ rgbState: { ...s.rgbState, [ch]: !s.rgbState[ch] } }));
  },

  setRgbPreset: (r, g, b) => {
    playLabSound('click', get().soundEnabled);
    set({ rgbState: { r, g, b } });
  },

  setDistanceCm: (cm) => {
    const clamped = Math.max(5, Math.min(100, cm));
    const prev = get().distanceCm;
    if (clamped < 20 && prev >= 20 && get().isRunning) {
      playLabSound('buzz-warn', get().soundEnabled);
    }
    set({ distanceCm: clamped });
  },

  setSoilMoisture: (val) => set({ soilMoisture: Math.max(0, Math.min(100, val)) }),

  setSimLevel: (val) => set({ simLevel: Math.max(0, Math.min(100, val)) }),

  setSimToggle: (on) => {
    const state = get();
    const m = WORKBENCH_MISSIONS.find((x) => x.id === state.activeMissionId);
    if (m?.rigKind === 'relay-lamp' && state.isRunning) {
      playLabSound('relay', state.soundEnabled);
    } else {
      playLabSound('click', state.soundEnabled);
    }
    set({ simToggle: on });
  },

  setSimMode: (mode) => {
    playLabSound('click', get().soundEnabled);
    set({ simMode: mode });
  },

  setSelectedWireColor: (color) => set({ selectedWireColor: color }),
}));
