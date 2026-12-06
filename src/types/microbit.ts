export type LabMode = 'lesson' | 'quiz' | 'assembly' | 'workbench';

export type BoardSide = 'front' | 'back';

export type PartCategory =
  | 'input'
  | 'output'
  | 'processor'
  | 'sensor'
  | 'power'
  | 'connectivity';

export type CameraPreset = 'iso' | 'front' | 'back' | 'wide' | 'reset';

export type LedPatternId = 'heart' | 'smile' | 'arrow' | 'music' | 'sun' | 'moon' | 'alert' | 'off';

export type PartId =
  | 'led-matrix'
  | 'button-a'
  | 'button-b'
  | 'touch-logo'
  | 'mic-indicator'
  | 'edge-connector'
  | 'cpu-nrf52833'
  | 'speaker'
  | 'microphone'
  | 'motion-sensor'
  | 'ble-antenna'
  | 'usb-port'
  | 'battery-jst'
  | 'reset-button'
  | 'interface-chip';

export interface GlossaryTerm {
  term: string;
  reading?: string;
  meaning: string;
}

export interface MicrobitPart {
  id: PartId;
  name: string;
  shortName: string;
  englishName: string;
  side: BoardSide;
  category: PartCategory;
  isV2New: boolean;
  summary: string;
  description: string;
  examples: string[];
  trivia: string;
  glossary: GlossaryTerm[];
  position: [number, number, number];
  footprintSize: [number, number, number];
  rotationZ?: number;
  focusCamera: [number, number, number];
  assembleable: boolean;
  trayPosition?: [number, number, number];
  assemblyTip?: string;
}

export type QuizDifficulty = 'beginner' | 'intermediate' | 'v2-challenge';

export type ConfidenceLevel = 'confident' | 'unsure' | 'hint';

export interface QuizQuestion {
  id: string;
  targetPartId: PartId;
  difficulty: QuizDifficulty;
  prompt: string;
  hints: [string, string, string];
  explanation: string;
}

export interface QuizRecord {
  questionId: string;
  targetPartId: PartId;
  correct: boolean;
  skipped: boolean;
  attempts: number;
  hintsUsed: number;
  confidence?: ConfidenceLevel;
}

export interface SolderBurst {
  id: string;
  partId: PartId;
  position: [number, number, number];
  side: BoardSide;
  createdAt: number;
}

/** ワークベンチ（全30配線ミッション）関連型 */
export type MicrobitPinId = 'mb-p0' | 'mb-p1' | 'mb-p2' | 'mb-3v' | 'mb-gnd';

export type TerminalOwner =
  | 'microbit'
  | 'led'
  | 'resistor'
  | 'servo'
  | 'light-sensor'
  | 'buzzer'
  | 'traffic'
  | 'ext-button'
  | 'pot'
  | 'rgb'
  | 'ultrasonic'
  | 'soil'
  | 'pump'
  | 'neopixel'
  | 'fan'
  | 'vib'
  | 'temp'
  | 'sound'
  | 'pir'
  | 'reed'
  | 'touch'
  | 'ir'
  | 'rain'
  | 'tilt'
  | 'fire'
  | 'relay';

export interface TerminalNode {
  id: string;
  label: string;
  shortLabel: string;
  owner: TerminalOwner;
  position: [number, number, number];
  color: string;
  polarity?: 'positive' | 'negative' | 'signal' | 'neutral';
}

export interface WireConnection {
  id: string;
  from: string;
  to: string;
  color: string;
}

export type CircuitDiagnosticSeverity = 'ok' | 'warning' | 'danger' | 'incomplete';

export interface CircuitDiagnostic {
  severity: CircuitDiagnosticSeverity;
  title: string;
  message: string;
  tip?: string;
  canRun: boolean;
  overcurrent?: boolean;
  shortCircuit?: boolean;
  reversePolarity?: boolean;
}

export type MissionTheme =
  | 'led'
  | 'sound-display'
  | 'motor'
  | 'analog'
  | 'detect'
  | 'iot';

export type ExternalRigKind =
  | 'led-resistor'
  | 'traffic-light'
  | 'ext-button-led'
  | 'parallel-leds'
  | 'police-leds'
  | 'buzzer'
  | 'doorbell-buzzer'
  | 'rgb-led'
  | 'neopixel-strip'
  | 'led-bar-meter'
  | 'servo'
  | 'servo-gate'
  | 'dc-fan'
  | 'vibration-motor'
  | 'dual-servo'
  | 'light-auto-led'
  | 'pot-dimmer'
  | 'pot-servo'
  | 'temp-alarm'
  | 'sound-sensor-led'
  | 'ultrasonic'
  | 'pir-light'
  | 'reed-door'
  | 'touch-lamp'
  | 'ir-line'
  | 'soil-pump'
  | 'rain-servo'
  | 'tilt-alarm'
  | 'fire-fan'
  | 'relay-lamp';

export interface RealPartItem {
  name: string;
  qty: string;
  note?: string;
}

export interface WorkbenchMission {
  id: string;
  number: number;
  theme: MissionTheme;
  title: string;
  shortTitle: string;
  goal: string;
  difficulty: '初級' | '中級' | 'チャレンジ';
  rigKind: ExternalRigKind;
  description: string;
  steps: string[];
  caution: string;
  realParts: RealPartItem[];
  realSteps: string[];
  makecodeBlocks: string[];
  externalTerminals: TerminalNode[];
  sampleWires: Array<{ from: string; to: string; color: string }>;
  validate: (wires: WireConnection[]) => CircuitDiagnostic;
}

export interface CompareItem {
  category: string;
  feature: string;
  v1: string;
  v2: string;
  isMajorUpgrade: boolean;
  note: string;
}

export type PinCategory = 'ring-gpio' | 'power' | 'analog' | 'led-shared' | 'button' | 'bus' | 'gpio';

export interface EdgePinSpec {
  slot: number;
  name: string;
  isLargeRing: boolean;
  category: PinCategory;
  functions: string[];
  sharedWith?: string;
  note: string;
}
