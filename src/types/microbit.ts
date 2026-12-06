export type LabMode = 'lesson' | 'quiz' | 'assembly' | 'workbench';

export type BoardSide = 'front' | 'back';

export type PartCategory =
  | 'input'
  | 'output'
  | 'processor'
  | 'sensor'
  | 'power'
  | 'connectivity';

export type CameraPreset = 'iso' | 'front' | 'back' | 'reset' | 'workbench' | 'assembly';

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
  /** 1行の結論（最重要） */
  summary: string;
  /** 役割のくわしい説明（短く2〜3行） */
  description: string;
  /** 身近な使いみち（2〜3個） */
  examples: string[];
  /** 豆知識・V2ポイント */
  trivia: string;
  /** 専門用語のかんたん補足 */
  glossary: GlossaryTerm[];
  /** 基板上の中心座標 [x, y, z] (ボード中心=0, W=5.2, H=4.2, T=0.16) */
  position: [number, number, number];
  /** パーツの当たり判定・フットプリントサイズ [w, h, d] */
  footprintSize: [number, number, number];
  /** パーツ固有のZ軸回転 (rad) */
  rotationZ?: number;
  /** フォーカス時のカメラ位置 [x, y, z] */
  focusCamera: [number, number, number];
  /** 分解・組み立て対象かどうか */
  assembleable: boolean;
  /** 組み立てトレイ上の座標 [x, y, z] */
  trayPosition?: [number, number, number];
  /** 組み立てガイドのひとこと */
  assemblyTip?: string;
}

export type QuizDifficulty = 'beginner' | 'intermediate' | 'v2-challenge';

export type ConfidenceLevel = 'confident' | 'unsure' | 'hint';

export interface QuizQuestion {
  id: string;
  targetPartId: PartId;
  difficulty: QuizDifficulty;
  prompt: string;
  /** 3段階ヒント */
  hints: [string, string, string];
  /** 正解時の解説 */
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

/** ワークベンチ（配線シミュレーション）関連型 */
export type MicrobitPinId = 'mb-p0' | 'mb-p1' | 'mb-p2' | 'mb-3v' | 'mb-gnd';

export type TerminalOwner =
  | 'microbit'
  | 'led'
  | 'resistor'
  | 'servo'
  | 'light-sensor'
  | 'buzzer';

export interface TerminalNode {
  id: string;
  label: string;
  shortLabel: string;
  owner: TerminalOwner;
  /** ワールド3D座標 [x, y, z] */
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
  /** 通電成功して動作可能か */
  canRun: boolean;
  /** 過電流（LED焼き切れ警告） */
  overcurrent?: boolean;
  /** 短絡（ショート） */
  shortCircuit?: boolean;
  /** 逆接続 */
  reversePolarity?: boolean;
}

export type ExternalRigKind = 'led-resistor' | 'servo' | 'light-auto-led' | 'buzzer';

export interface WorkbenchMission {
  id: string;
  number: number;
  title: string;
  goal: string;
  difficulty: '初級' | '中級' | 'チャレンジ';
  rigKind: ExternalRigKind;
  description: string;
  steps: string[];
  caution: string;
  /** ミッションで使用する外部パーツの端子一覧 */
  externalTerminals: TerminalNode[];
  /** お手本配線（ペアと推奨ケーブル色） */
  sampleWires: Array<{ from: string; to: string; color: string }>;
  /** 配線チェックロジック */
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
  slot: number; // 1..25 (left to right on front)
  name: string;
  isLargeRing: boolean;
  category: PinCategory;
  functions: string[];
  sharedWith?: string;
  note: string;
}
