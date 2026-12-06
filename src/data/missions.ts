import type {
  CircuitDiagnostic,
  MicrobitPinId,
  TerminalNode,
  WireConnection,
  WorkbenchMission,
} from '../types/microbit';
import { FRONT_Z, RING_PIN_X, RING_PIN_Y } from './parts';

/** micro:bit側の5つのワニ口クリップ端子 */
export const MICROBIT_TERMINALS: TerminalNode[] = [
  {
    id: 'mb-p0',
    label: 'micro:bit P0（信号・出力）',
    shortLabel: 'P0',
    owner: 'microbit',
    position: [RING_PIN_X.p0, RING_PIN_Y, FRONT_Z + 0.14],
    color: '#F5B700',
    polarity: 'signal',
  },
  {
    id: 'mb-p1',
    label: 'micro:bit P1（信号・PWM）',
    shortLabel: 'P1',
    owner: 'microbit',
    position: [RING_PIN_X.p1, RING_PIN_Y, FRONT_Z + 0.14],
    color: '#F5B700',
    polarity: 'signal',
  },
  {
    id: 'mb-p2',
    label: 'micro:bit P2（アナログ入力）',
    shortLabel: 'P2',
    owner: 'microbit',
    position: [RING_PIN_X.p2, RING_PIN_Y, FRONT_Z + 0.14],
    color: '#F5B700',
    polarity: 'signal',
  },
  {
    id: 'mb-3v',
    label: 'micro:bit 3V（プラス電源）',
    shortLabel: '3V',
    owner: 'microbit',
    position: [RING_PIN_X.v3, RING_PIN_Y, FRONT_Z + 0.14],
    color: '#EF4444',
    polarity: 'positive',
  },
  {
    id: 'mb-gnd',
    label: 'micro:bit GND（マイナス・0V）',
    shortLabel: 'GND',
    owner: 'microbit',
    position: [RING_PIN_X.gnd, RING_PIN_Y, FRONT_Z + 0.14],
    color: '#64748B',
    polarity: 'negative',
  },
];

export const MICROBIT_PIN_IDS: MicrobitPinId[] = [
  'mb-p0',
  'mb-p1',
  'mb-p2',
  'mb-3v',
  'mb-gnd',
];

function buildAdjacency(wires: WireConnection[]): Map<string, Set<string>> {
  const adj = new Map<string, Set<string>>();
  for (const w of wires) {
    if (!adj.has(w.from)) adj.set(w.from, new Set());
    if (!adj.has(w.to)) adj.set(w.to, new Set());
    adj.get(w.from)!.add(w.to);
    adj.get(w.to)!.add(w.from);
  }
  return adj;
}

function isDirectlyConnected(adj: Map<string, Set<string>>, a: string, b: string): boolean {
  if (a === b) return true;
  const visited = new Set<string>([a]);
  const queue = [a];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const nxt of adj.get(cur) ?? []) {
      if (nxt === b) return true;
      if (!visited.has(nxt)) {
        visited.add(nxt);
        queue.push(nxt);
      }
    }
  }
  return false;
}

function checkPowerShorts(adj: Map<string, Set<string>>): CircuitDiagnostic | null {
  if (isDirectlyConnected(adj, 'mb-3v', 'mb-gnd')) {
    return {
      severity: 'danger',
      title: '危険！ショート（短絡）しています',
      message: '3V（プラス）と GND（マイナス）が部品を通さず直接つながっています。',
      tip: '3VとGNDを直接つなぐと大電流が流れて発熱・故障します。配線を見直そう！',
      canRun: false,
      shortCircuit: true,
    };
  }
  for (const pin of ['mb-p0', 'mb-p1', 'mb-p2'] as const) {
    if (isDirectlyConnected(adj, pin, 'mb-gnd')) {
      const label = pin.replace('mb-', '').toUpperCase();
      return {
        severity: 'danger',
        title: `注意！${label} と GND が直接つながっています`,
        message: `${label} が出力ONになると GND へ直接電流が流れてショートします。`,
        tip: '必ずLED・抵抗・ブザーなどの部品を間にはさんで回路を作ろう！',
        canRun: false,
        shortCircuit: true,
      };
    }
    if (isDirectlyConnected(adj, pin, 'mb-3v')) {
      const label = pin.replace('mb-', '').toUpperCase();
      return {
        severity: 'danger',
        title: `注意！${label} と 3V が直接つながっています`,
        message: `${label} ピンが 3V に直結すると、出力切替時に破損する恐れがあります。`,
        tip: `${label} と 3V を直接結ぶケーブルを外そう！`,
        canRun: false,
        shortCircuit: true,
      };
    }
  }
  return null;
}

export const WORKBENCH_MISSIONS: WorkbenchMission[] = [
  // ======================== M1: LED + 220Ω RESISTOR ========================
  {
    id: 'mission-led',
    number: 1,
    title: 'LEDを安全に光らせよう',
    shortTitle: '赤色LED+抵抗',
    goal: '抵抗をはさんで赤色LEDを点灯！',
    difficulty: '初級',
    rigKind: 'led-resistor',
    description:
      'P0ピンから電気を出し、220Ωの保護抵抗を通って赤色LEDを安全に光らせよう。LEDの長い足（＋）と短い足（−）の向きに注意！',
    steps: [
      'P0 → 抵抗（左）をつなぐ',
      '抵抗（右） → LED（＋ 長い足）をつなぐ',
      'LED（− 短い足） → GND をつないで「実行」！',
    ],
    caution: '保護抵抗（220Ω）を飛ばして直結すると、電流が流れすぎてLEDがこわれてしまいます。',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: '5mm 赤色LED', qty: '1個', note: '長い足が＋（アノード）' },
      { name: 'カーボン抵抗 220Ω', qty: '1本', note: '色帯：赤・赤・茶・金（330ΩでもOK）' },
      { name: 'ワニ口クリップ（またはブレッドボード＋ジャンパー線）', qty: '3本' },
    ],
    realSteps: [
      '必ずUSBケーブルや電池を外した状態で配線しよう',
      '抵抗の片方をP0へ、もう片方をLEDの長い足（＋）につなごう',
      'LEDの短い足（−）をGNDにつなぎ、MakeCodeのプログラムを書き込んで完成！',
    ],
    makecodeBlocks: [
      'ずっと {',
      '  デジタルで出力する 端子 [P0] 値 [1]',
      '  一時停止（ミリ秒）[1000]',
      '  デジタルで出力する 端子 [P0] 値 [0]',
      '  一時停止（ミリ秒）[1000]',
      '}',
    ],
    externalTerminals: [
      { id: 'res-a', label: '220Ω抵抗（左端）', shortLabel: '抵抗A', owner: 'resistor', position: [-1.55, -3.25, 0.72], color: '#D97706', polarity: 'neutral' },
      { id: 'res-b', label: '220Ω抵抗（右端）', shortLabel: '抵抗B', owner: 'resistor', position: [-0.35, -3.25, 0.72], color: '#D97706', polarity: 'neutral' },
      { id: 'led-pos', label: '赤色LED（＋ 長い足）', shortLabel: 'LED(+)', owner: 'led', position: [0.95, -3.25, 0.72], color: '#EF4444', polarity: 'positive' },
      { id: 'led-neg', label: '赤色LED（− 短い足）', shortLabel: 'LED(-)', owner: 'led', position: [1.65, -3.25, 0.72], color: '#94A3B8', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p0', to: 'res-a', color: '#F59E0B' },
      { from: 'res-b', to: 'led-pos', color: '#EF4444' },
      { from: 'led-neg', to: 'mb-gnd', color: '#475569' },
    ],
    validate: (wires) => {
      const adj = buildAdjacency(wires);
      const shortErr = checkPowerShorts(adj);
      if (shortErr) return shortErr;
      if (wires.length === 0) {
        return {
          severity: 'incomplete',
          title: 'まだ配線がありません',
          message: 'micro:bit の P0 と GND、抵抗、LED をケーブルでつないでみよう！',
          tip: '丸い端子をクリック → つなぎ先の端子をクリックで配線できます。',
          canRun: false,
        };
      }
      const sourcePin =
        isDirectlyConnected(adj, 'mb-p0', 'res-a') ||
        isDirectlyConnected(adj, 'mb-p0', 'res-b') ||
        isDirectlyConnected(adj, 'mb-p0', 'led-pos') ||
        isDirectlyConnected(adj, 'mb-p0', 'led-neg')
          ? 'mb-p0'
          : isDirectlyConnected(adj, 'mb-3v', 'res-a') ||
              isDirectlyConnected(adj, 'mb-3v', 'res-b') ||
              isDirectlyConnected(adj, 'mb-3v', 'led-pos') ||
              isDirectlyConnected(adj, 'mb-3v', 'led-neg')
            ? 'mb-3v'
            : null;

      if (sourcePin && isDirectlyConnected(adj, sourcePin, 'led-pos') && isDirectlyConnected(adj, 'led-neg', 'mb-gnd')) {
        return {
          severity: 'danger',
          title: '過電流警告！保護抵抗が入っていません',
          message: 'LEDを直接つなぐと電流が流れすぎて、LEDが焼き切れてしまいます！',
          tip: '必ず途中に「220Ω抵抗」をはさんで直列（1本道）につなごう。',
          canRun: false,
          overcurrent: true,
        };
      }

      const checkSeries = (src: string, forward: boolean) => {
        const firstLed = forward ? 'led-pos' : 'led-neg';
        const secondLed = forward ? 'led-neg' : 'led-pos';
        const pathBefore =
          (isDirectlyConnected(adj, src, 'res-a') && isDirectlyConnected(adj, 'res-b', firstLed) && isDirectlyConnected(adj, secondLed, 'mb-gnd')) ||
          (isDirectlyConnected(adj, src, 'res-b') && isDirectlyConnected(adj, 'res-a', firstLed) && isDirectlyConnected(adj, secondLed, 'mb-gnd'));
        const pathAfter =
          (isDirectlyConnected(adj, src, firstLed) && isDirectlyConnected(adj, secondLed, 'res-a') && isDirectlyConnected(adj, 'res-b', 'mb-gnd')) ||
          (isDirectlyConnected(adj, src, firstLed) && isDirectlyConnected(adj, secondLed, 'res-b') && isDirectlyConnected(adj, 'res-a', 'mb-gnd'));
        return pathBefore || pathAfter;
      };

      if (sourcePin && (checkSeries(sourcePin, false) || (isDirectlyConnected(adj, sourcePin, 'led-neg') && isDirectlyConnected(adj, 'led-pos', 'mb-gnd')))) {
        return {
          severity: 'warning',
          title: 'LEDの向き（極性）が逆です！',
          message: 'LEDは「＋（長い足）」から「−（短い足）」へしか電流が流れません。',
          tip: 'LED(+) を P0側、LED(-) を GND側 につなぎ直してみよう！',
          canRun: false,
          reversePolarity: true,
        };
      }
      if (checkSeries('mb-p0', true)) {
        return {
          severity: 'ok',
          title: '完璧な安全回路です！',
          message: 'P0 → 220Ω抵抗 → LED(+) → LED(-) → GND の1本道がつながりました！',
          tip: '「実行」を押して赤色LEDを光らせてみよう！',
          canRun: true,
        };
      }
      if (checkSeries('mb-3v', true)) {
        return {
          severity: 'warning',
          title: 'おしい！3Vではなく P0 につなごう',
          message: '3Vにつなぐと常時点灯になり、プログラムで点滅コントロールできません。',
          tip: '3Vのケーブルを外して「P0」につなぎ替えよう！',
          canRun: false,
        };
      }
      return {
        severity: 'incomplete',
        title: '回路がまだつながり切っていません',
        message: 'P0 から 抵抗 と LED を通って GND に戻る「1つの輪っか」を作ろう！',
        canRun: false,
      };
    },
  },

  // ======================== M2: 3-COLOR TRAFFIC LIGHT ========================
  {
    id: 'mission-traffic',
    number: 2,
    title: '信号機（赤・黄・緑）を作ろう',
    shortTitle: '3色 信号機',
    goal: '3つのピンと共通GNDで信号機を制御！',
    difficulty: '初級',
    rigKind: 'traffic-light',
    description:
      'P0（赤）・P1（黄）・P2（緑）の3つの出力ピンを信号機モジュール（抵抗内蔵）につないで、本物の信号機みたいに順番に光らせよう！',
    steps: [
      'P0 → 赤LED（R）、P1 → 黄LED（Y）、P2 → 緑LED（G）をつなぐ',
      '信号機の共通 GND → micro:bit の GND をつなぐ',
      '「実行」で青→黄→赤の自動チェンジを体験しよう！',
    ],
    caution: '3つのLEDのマイナス側を1本にまとめた「コモンGND」は、電子工作でよく使う超重要テクニックです！',
    realParts: [
      { name: 'micro:bit V2 本体 + エッジコネクタ拡張ボード', qty: '1セット' },
      { name: 'LED（赤・黄・緑）各1個 ＋ 220Ω抵抗 ×3本', qty: '各3個', note: 'または信号機モジュール×1' },
      { name: 'ブレッドボード＆ジャンパー線', qty: '4本以上' },
    ],
    realSteps: [
      'ブレッドボードのマイナス（青ライン）に3つのLEDの短い足（−）をまとめてつなごう',
      '各LEDの長い足（＋）に220Ω抵抗をつなぎ、赤=P0・黄=P1・緑=P2 へ配線しよう',
      '青ライン（共通マイナス）を micro:bit の GND に1本つなげば完成！',
    ],
    makecodeBlocks: [
      'ずっと {',
      '  デジタル出力 P2=1, P1=0, P0=0  // 青（緑）点灯',
      '  一時停止 [3000]',
      '  デジタル出力 P2=0, P1=1, P0=0  // 黄点灯',
      '  一時停止 [1000]',
      '  デジタル出力 P2=0, P1=0, P0=1  // 赤点灯',
      '  一時停止 [3000]',
      '}',
    ],
    externalTerminals: [
      { id: 'tf-r', label: '信号機 赤LED (R)', shortLabel: '赤(R)', owner: 'traffic', position: [-1.35, -3.25, 0.72], color: '#EF4444', polarity: 'positive' },
      { id: 'tf-y', label: '信号機 黄LED (Y)', shortLabel: '黄(Y)', owner: 'traffic', position: [-0.45, -3.25, 0.72], color: '#FACC15', polarity: 'positive' },
      { id: 'tf-g', label: '信号機 緑LED (G)', shortLabel: '緑(G)', owner: 'traffic', position: [0.45, -3.25, 0.72], color: '#10B981', polarity: 'positive' },
      { id: 'tf-gnd', label: '信号機 共通GND', shortLabel: '共通GND', owner: 'traffic', position: [1.45, -3.25, 0.72], color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p0', to: 'tf-r', color: '#EF4444' },
      { from: 'mb-p1', to: 'tf-y', color: '#FACC15' },
      { from: 'mb-p2', to: 'tf-g', color: '#10B981' },
      { from: 'mb-gnd', to: 'tf-gnd', color: '#475569' },
    ],
    validate: (wires) => {
      const adj = buildAdjacency(wires);
      const shortErr = checkPowerShorts(adj);
      if (shortErr) return shortErr;
      if (wires.length === 0) {
        return {
          severity: 'incomplete',
          title: '3色LEDと共通GNDの4本をつなごう',
          message: 'P0→赤(R)、P1→黄(Y)、P2→緑(G)、GND→共通GND をつなごう！',
          canRun: false,
        };
      }
      if (isDirectlyConnected(adj, 'mb-3v', 'tf-gnd')) {
        return {
          severity: 'danger',
          title: '共通GNDが3Vにつながっています！',
          message: '共通GNDはマイナス極なので「GND」につなぐ必要があります。',
          canRun: false,
          reversePolarity: true,
        };
      }
      const rOk = isDirectlyConnected(adj, 'mb-p0', 'tf-r');
      const yOk = isDirectlyConnected(adj, 'mb-p1', 'tf-y');
      const gOk = isDirectlyConnected(adj, 'mb-p2', 'tf-g');
      const gndOk = isDirectlyConnected(adj, 'mb-gnd', 'tf-gnd');

      if (rOk && yOk && gOk && gndOk) {
        return {
          severity: 'ok',
          title: '3色信号機が完璧につながりました！',
          message: '3つの出力ピンと共通GNDの配線OK！',
          tip: '「実行」を押すと信号機が自動で切り替わり、手動ボタンでも試せるよ！',
          canRun: true,
        };
      }
      if (!gndOk && (rOk || yOk || gOk)) {
        return {
          severity: 'incomplete',
          title: 'あと共通GNDをつなごう！',
          message: '電気が戻る道がないとLEDは光りません。共通GND → micro:bit GND をつなごう！',
          canRun: false,
        };
      }
      return {
        severity: 'incomplete',
        title: '4本すべてをつなぎ切ろう',
        message: 'P0→赤(R)、P1→黄(Y)、P2→緑(G)、GND→共通GND をチェックしてね！',
        canRun: false,
      };
    },
  },

  // ======================== M3: EXTERNAL TACTILE BUTTON + LED ========================
  {
    id: 'mission-ext-button',
    number: 3,
    title: '外部ボタンでLEDをオン/オフ！',
    shortTitle: '外部スイッチ',
    goal: '手元スイッチ入力でLEDを光らせよう',
    difficulty: '初級',
    rigKind: 'ext-button-led',
    description:
      '外部の押しボタンスイッチ（P1入力）と外部LED（P0出力）をつなごう。ボタンを押すとP1とGNDがつながり、プログラムが反応してLEDが光るよ！',
    steps: [
      '外部スイッチの片方を P1、もう片方を GND につなぐ（向きなし！）',
      '外部LEDの LED(+) → P0、LED(-) → GND につなぐ',
      '「実行」して3Dスイッチ（またはパネルのボタン）を押してみよう！',
    ],
    caution: '押しボタンスイッチにはプラス・マイナスの向き（極性）がありません。内部プルアップ機能を使うと抵抗なしでも安全に読み取れます！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'タクトスイッチ（押しボタン）', qty: '1個', note: '向きはどちらでもOK' },
      { name: '抵抗内蔵LEDモジュール（またはLED＋220Ω抵抗）', qty: '1個' },
      { name: 'ワニ口クリップ / ジャンパー線', qty: '4本' },
    ],
    realSteps: [
      'MakeCodeの「最初だけ」で「端子P1のプルアップを設定する（up）」を入れておこう',
      'ボタンの2本の足をそれぞれ P1 と GND に接続しよう',
      'ボタンが押されると P1 の読み取り値が「0」になるので、そのとき P0 を「1」にしてLEDを点灯！',
    ],
    makecodeBlocks: [
      '最初だけ { 端子 [P1] のプル設定 [up] }',
      'ずっと {',
      '  もし (デジタルで読み取る 端子 [P1] = 0) なら {',
      '    デジタルで出力する 端子 [P0] 値 [1]',
      '  } でなければ {',
      '    デジタルで出力する 端子 [P0] 値 [0]',
      '  }',
      '}',
    ],
    externalTerminals: [
      { id: 'sw-a', label: '外部ボタン（左足）', shortLabel: 'SW左', owner: 'ext-button', position: [-1.55, -3.25, 0.72], color: '#38BDF8', polarity: 'neutral' },
      { id: 'sw-b', label: '外部ボタン（右足）', shortLabel: 'SW右', owner: 'ext-button', position: [-0.55, -3.25, 0.72], color: '#64748B', polarity: 'neutral' },
      { id: 'bled-pos', label: 'LEDモジュール（＋）', shortLabel: 'LED(+)', owner: 'led', position: [0.9, -3.25, 0.72], color: '#10B981', polarity: 'positive' },
      { id: 'bled-neg', label: 'LEDモジュール（−）', shortLabel: 'LED(-)', owner: 'led', position: [1.65, -3.25, 0.72], color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p1', to: 'sw-a', color: '#38BDF8' },
      { from: 'mb-gnd', to: 'sw-b', color: '#475569' },
      { from: 'mb-p0', to: 'bled-pos', color: '#10B981' },
      { from: 'mb-gnd', to: 'bled-neg', color: '#334155' },
    ],
    validate: (wires) => {
      const adj = buildAdjacency(wires);
      const shortErr = checkPowerShorts(adj);
      if (shortErr) return shortErr;
      if (wires.length === 0) {
        return {
          severity: 'incomplete',
          title: '外部ボタンとLEDをつなごう',
          message: '左のボタンを P1 と GND に、右のLEDを P0 と GND につなごう！',
          canRun: false,
        };
      }
      if (isDirectlyConnected(adj, 'mb-p0', 'bled-neg') && isDirectlyConnected(adj, 'mb-gnd', 'bled-pos')) {
        return {
          severity: 'warning',
          title: 'LEDの向きが逆です！',
          message: 'LED(+) を P0 に、LED(-) を GND につなぎ直そう！',
          canRun: false,
          reversePolarity: true,
        };
      }
      const swOk =
        (isDirectlyConnected(adj, 'mb-p1', 'sw-a') && isDirectlyConnected(adj, 'mb-gnd', 'sw-b')) ||
        (isDirectlyConnected(adj, 'mb-p1', 'sw-b') && isDirectlyConnected(adj, 'mb-gnd', 'sw-a'));
      const ledOk =
        isDirectlyConnected(adj, 'mb-p0', 'bled-pos') &&
        isDirectlyConnected(adj, 'mb-gnd', 'bled-neg');

      if (swOk && ledOk) {
        return {
          severity: 'ok',
          title: '入力スイッチ＆出力LED回路が完成！',
          message: '外部スイッチ（P1）を押すとLED（P0）が連動して光ります！',
          tip: '「実行」を押してから、パネルの「スイッチを押す」を試してみよう！',
          canRun: true,
        };
      }
      return {
        severity: 'incomplete',
        title: swOk ? 'スイッチOK！次は右のLEDをつなごう' : ledOk ? 'LED OK！次は左のスイッチをつなごう' : '4本の配線を完成させよう',
        message: 'スイッチ＝P1とGND（左右どちらでもOK）、LED＝P0(+)とGND(-) につなごう！',
        canRun: false,
      };
    },
  },

  // ======================== M4: PIEZO BUZZER ========================
  {
    id: 'mission-buzzer',
    number: 4,
    title: '外部ブザーでメロディを鳴らそう',
    shortTitle: '圧電ブザー',
    goal: 'P0の音波信号で圧電ブザーを鳴らす！',
    difficulty: '初級',
    rigKind: 'buzzer',
    description:
      'micro:bitの「P0」はデフォルトの音声出力ピン！外部の圧電ブザーをつないで、電気の振動（周波数信号）でメロディやドレミを鳴らしてみよう。',
    steps: [
      'P0 → ブザー（＋）をつなぐ',
      'GND → ブザー（−）をつなぐ',
      '「実行」で音波リング＆ドレミ演奏を体験しよう！',
    ],
    caution: '3Vに直接つなぐと一定の電気（直流）しか流れず、パッシブブザーはメロディを鳴らせません。',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'パッシブ圧電ブザー（またはイヤホン）', qty: '1個', note: '＋マーク側をP0へ' },
      { name: 'ワニ口クリップケーブル', qty: '2本' },
    ],
    realSteps: [
      'ブザーの上面にある「＋」マーク側の足を P0 につなごう',
      'もう一方の足（−）を GND につなごう',
      'MakeCodeの「音楽」ブロックで音を鳴らすとP0（と内蔵スピーカー）から鳴るよ！',
    ],
    makecodeBlocks: [
      'ボタンAが押されたとき {',
      '  メロディを開始する [ダダダム] くりかえし [1回]',
      '}',
      'ボタンBが押されたとき {',
      '  音を鳴らす [高いド] 長さ [1拍]',
      '}',
    ],
    externalTerminals: [
      { id: 'buz-pos', label: '圧電ブザー（＋）', shortLabel: 'ブザー(+)', owner: 'buzzer', position: [-0.55, -3.25, 0.72], color: '#F59E0B', polarity: 'positive' },
      { id: 'buz-neg', label: '圧電ブザー（−）', shortLabel: 'ブザー(-)', owner: 'buzzer', position: [0.55, -3.25, 0.72], color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p0', to: 'buz-pos', color: '#F59E0B' },
      { from: 'mb-gnd', to: 'buz-neg', color: '#475569' },
    ],
    validate: (wires) => {
      const adj = buildAdjacency(wires);
      const shortErr = checkPowerShorts(adj);
      if (shortErr) return shortErr;
      if (wires.length === 0) {
        return { severity: 'incomplete', title: '圧電ブザーをつなごう', message: '音声出力ピン P0 と GND にブザーをつないでみよう！', canRun: false };
      }
      if (isDirectlyConnected(adj, 'mb-3v', 'buz-pos') && isDirectlyConnected(adj, 'mb-gnd', 'buz-neg')) {
        return {
          severity: 'warning',
          title: '3Vではメロディが鳴らせません',
          message: '3Vは一定の電圧なので、音の高さを変える信号が出せません。',
          tip: 'ブザー(+) を「P0」につなぎ替えるとメロディが鳴るよ！',
          canRun: false,
        };
      }
      if (isDirectlyConnected(adj, 'mb-p0', 'buz-neg') && isDirectlyConnected(adj, 'mb-gnd', 'buz-pos')) {
        return {
          severity: 'warning',
          title: 'ブザーの＋と−を合わせよう',
          message: '有極性のブザーは＋側を信号（P0）、−側をGNDに合わせるのが基本です。',
          canRun: false,
          reversePolarity: true,
        };
      }
      if (isDirectlyConnected(adj, 'mb-p0', 'buz-pos') && isDirectlyConnected(adj, 'mb-gnd', 'buz-neg')) {
        return {
          severity: 'ok',
          title: 'サウンド回路バッチリ！',
          message: 'P0から発生する音の波形が圧電ブザーに届きます！',
          tip: '「実行」を押してメロディやドレミ鍵盤を鳴らしてみよう！',
          canRun: true,
        };
      }
      return { severity: 'incomplete', title: 'ブザーの2本をつなぎ切ろう', message: 'P0 → ブザー(+)、GND → ブザー(-) の2本をつなごう！', canRun: false };
    },
  },

  // ======================== M5: SERVO MOTOR ========================
  {
    id: 'mission-servo',
    number: 5,
    title: 'サーボモーターを動かそう',
    shortTitle: 'サーボモーター',
    goal: '3本の線をつないで角度を操作！',
    difficulty: '中級',
    rigKind: 'servo',
    description:
      '角度をピタッと動かせるマイクロサーボモーター（SG90型）を配線しよう。信号（黄）・電源（赤）・GND（茶）の3本を正しくつなぐのがポイント！',
    steps: [
      'P1 → サーボ信号（黄 SIG）をつなぐ',
      '3V → サーボ電源（赤 VCC）をつなぐ',
      'GND → サーボGND（茶 GND）をつないで「実行」！',
    ],
    caution: '赤（＋電源）と茶（GND）を逆につなぐと、モーター内部の制御基板がこわれてしまいます。',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'マイクロサーボモーター（SG90 3V動作対応）', qty: '1個', note: '黄/橙=信号, 赤=電源, 茶=GND' },
      { name: 'ワニ口クリップ＋オスピンジャンパー線', qty: '3本' },
    ],
    realSteps: [
      'サーボの3本コネクタの色を確認：橙/黄→P1、赤→3V、茶/黒→GND',
      '※モーターが重いときは外部電池ボックス（3V〜4.5V）を別電源にしてGNDだけ共通にしよう',
      'MakeCodeの「高度なブロック→入出力端子→サーボ出力」で角度0°〜180°を指定！',
    ],
    makecodeBlocks: [
      'ボタンAが押されたとき {',
      '  サーボ出力する 端子 [P1] 角度 [0]',
      '}',
      'ボタンBが押されたとき {',
      '  サーボ出力する 端子 [P1] 角度 [180]',
      '}',
    ],
    externalTerminals: [
      { id: 'servo-sig', label: 'サーボ 信号線（黄 SIG）', shortLabel: 'SIG(黄)', owner: 'servo', position: [-0.85, -3.25, 0.72], color: '#FACC15', polarity: 'signal' },
      { id: 'servo-vcc', label: 'サーボ 電源（赤 +3V）', shortLabel: 'VCC(赤)', owner: 'servo', position: [0.0, -3.25, 0.72], color: '#EF4444', polarity: 'positive' },
      { id: 'servo-gnd', label: 'サーボ GND（茶 −）', shortLabel: 'GND(茶)', owner: 'servo', position: [0.85, -3.25, 0.72], color: '#78350F', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p1', to: 'servo-sig', color: '#FACC15' },
      { from: 'mb-3v', to: 'servo-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'servo-gnd', color: '#475569' },
    ],
    validate: (wires) => {
      const adj = buildAdjacency(wires);
      const shortErr = checkPowerShorts(adj);
      if (shortErr) return shortErr;
      if (wires.length === 0) {
        return { severity: 'incomplete', title: '3本のケーブルを配線しよう', message: 'P1→黄(SIG)、3V→赤(VCC)、GND→茶(GND) をつなごう！', canRun: false };
      }
      if (isDirectlyConnected(adj, 'mb-3v', 'servo-gnd') || isDirectlyConnected(adj, 'mb-gnd', 'servo-vcc')) {
        return {
          severity: 'danger',
          title: '危険！電源の＋と−が逆接続です',
          message: 'サーボの VCC(赤) と GND(茶) が逆につながっています！',
          tip: '赤のVCCは「3V」へ、茶色のGNDは「GND」へつなぎ直そう。',
          canRun: false,
          reversePolarity: true,
        };
      }
      const hasPower = isDirectlyConnected(adj, 'mb-3v', 'servo-vcc') && isDirectlyConnected(adj, 'mb-gnd', 'servo-gnd');
      if (hasPower && isDirectlyConnected(adj, 'mb-p1', 'servo-sig')) {
        return {
          severity: 'ok',
          title: 'サーボモーター配線完了！',
          message: 'PWM信号（P1）と3V電源・GNDが正しく接続されました！',
          tip: '「実行」を押すとアームが動き出し、スライダーで角度も変えられるよ！',
          canRun: true,
        };
      }
      if (hasPower && (isDirectlyConnected(adj, 'mb-p0', 'servo-sig') || isDirectlyConnected(adj, 'mb-p2', 'servo-sig'))) {
        return {
          severity: 'warning',
          title: '信号ピンを P1 に変えよう',
          message: '今回のプログラムは「P1」からサーボ角度のPWM信号を出しています。',
          canRun: false,
        };
      }
      return { severity: 'incomplete', title: 'まだつながっていない線があります', message: 'P1→SIG(黄)、3V→VCC(赤)、GND→GND(茶) の3本すべてをつなごう！', canRun: false };
    },
  },

  // ======================== M6: LIGHT SENSOR + AUTO LED ========================
  {
    id: 'mission-light-led',
    number: 6,
    title: '暗くなったら自動ライト！',
    shortTitle: '光センサー街灯',
    goal: '光センサーとLEDを両方つなごう',
    difficulty: '中級',
    rigKind: 'light-auto-led',
    description:
      '光センサーで部屋の明るさを読み取り（P2）、暗くなったら外部LEDモジュール（P0）を自動で点灯させるスマート街灯を作ろう！',
    steps: [
      '光センサー：P2→光SIG、3V→光VCC、GND→光GND',
      '外部LEDモジュール：P0→LED(+)、GND→LED(-)',
      '「実行」して部屋の明るさスライダーを暗くしてみよう！',
    ],
    caution: '複数パーツを動かすとき、GNDはみんなで同じ micro:bit の GND 端子に共通接続（コモンGND）できます！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'アナログ光センサーモジュール（CdS / TEMT6000）', qty: '1個' },
      { name: '抵抗内蔵LEDモジュール（またはLED＋220Ω抵抗）', qty: '1個' },
      { name: 'ジャンパー線 / ワニ口クリップ', qty: '5本' },
    ],
    realSteps: [
      '光センサーのVCCを3V、GNDをGND、SIG（OUT）をP2につなごう',
      'LEDモジュールの＋をP0、−をGNDにつなごう（GNDは共有してOK）',
      '部屋の明るさに合わせて、しきい値（例：500）を調整すると完成！',
    ],
    makecodeBlocks: [
      'ずっと {',
      '  もし (アナログで読み取る 端子 [P2] < 500) なら {',
      '    デジタルで出力する 端子 [P0] 値 [1]  // 暗いので点灯',
      '  } でなければ {',
      '    デジタルで出力する 端子 [P0] 値 [0]  // 明るいので消灯',
      '  }',
      '}',
    ],
    externalTerminals: [
      { id: 'ls-sig', label: '光センサー 信号（SIG）', shortLabel: '光SIG', owner: 'light-sensor', position: [-1.85, -3.25, 0.72], color: '#38BDF8', polarity: 'signal' },
      { id: 'ls-vcc', label: '光センサー 電源（VCC）', shortLabel: '光VCC', owner: 'light-sensor', position: [-1.15, -3.25, 0.72], color: '#EF4444', polarity: 'positive' },
      { id: 'ls-gnd', label: '光センサー GND', shortLabel: '光GND', owner: 'light-sensor', position: [-0.45, -3.25, 0.72], color: '#64748B', polarity: 'negative' },
      { id: 'mled-pos', label: 'LEDモジュール（＋）', shortLabel: 'LED(+)', owner: 'led', position: [0.95, -3.25, 0.72], color: '#10B981', polarity: 'positive' },
      { id: 'mled-neg', label: 'LEDモジュール（−）', shortLabel: 'LED(-)', owner: 'led', position: [1.65, -3.25, 0.72], color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p2', to: 'ls-sig', color: '#38BDF8' },
      { from: 'mb-3v', to: 'ls-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'ls-gnd', color: '#475569' },
      { from: 'mb-p0', to: 'mled-pos', color: '#10B981' },
      { from: 'mb-gnd', to: 'mled-neg', color: '#334155' },
    ],
    validate: (wires) => {
      const adj = buildAdjacency(wires);
      const shortErr = checkPowerShorts(adj);
      if (shortErr) return shortErr;
      if (wires.length === 0) {
        return { severity: 'incomplete', title: 'センサーとLEDの5本をつなごう', message: '左が光センサー（3本）、右が抵抗内蔵LEDモジュール（2本）です。', canRun: false };
      }
      if (
        isDirectlyConnected(adj, 'mb-3v', 'ls-gnd') ||
        isDirectlyConnected(adj, 'mb-gnd', 'ls-vcc') ||
        (isDirectlyConnected(adj, 'mb-p0', 'mled-neg') && isDirectlyConnected(adj, 'mb-gnd', 'mled-pos'))
      ) {
        return { severity: 'danger', title: 'プラスとマイナスが逆の部品があります', message: 'VCCは3V、LED(+)はP0、GND系はすべてGNDへつなごう！', canRun: false, reversePolarity: true };
      }
      const sensorOk =
        isDirectlyConnected(adj, 'mb-p2', 'ls-sig') &&
        isDirectlyConnected(adj, 'mb-3v', 'ls-vcc') &&
        isDirectlyConnected(adj, 'mb-gnd', 'ls-gnd');
      const ledOk =
        isDirectlyConnected(adj, 'mb-p0', 'mled-pos') &&
        isDirectlyConnected(adj, 'mb-gnd', 'mled-neg');
      if (sensorOk && ledOk) {
        return {
          severity: 'ok',
          title: 'スマート自動ライト回路が完成！',
          message: '入力（光センサー P2）と出力（LED P0）が連動します！',
          tip: '「実行」を押して明るさスライダーを動かしてみよう！',
          canRun: true,
        };
      }
      return {
        severity: 'incomplete',
        title: sensorOk ? '光センサーOK！次は右のLEDをつなごう' : ledOk ? 'LEDはOK！次は左の光センサーをつなごう' : '5本の配線を完成させよう',
        message: '光センサー（P2/3V/GND）と LED（P0/GND）をつなごう。',
        canRun: false,
      };
    },
  },

  // ======================== M7: POTENTIOMETER PWM DIMMER ========================
  {
    id: 'mission-pot-dimmer',
    number: 7,
    title: 'つまみでLEDの明るさを調光！',
    shortTitle: 'ダイヤル調光',
    goal: '可変抵抗（ボリューム）でPWM調光！',
    difficulty: '中級',
    rigKind: 'pot-dimmer',
    description:
      'クルクル回す回転ボリューム（可変抵抗）の値を P2 でアナログ読み取りし、P0 から PWMアナログ出力で LED の明るさを無段階コントロールしよう！',
    steps: [
      'ボリューム：P2→つまみSIG、3V→VCC、GND→GND',
      '調光LED：P0→LED(+)、GND→LED(-)',
      '「実行」してダイヤルを回すと明るさが滑らかに変わるよ！',
    ],
    caution: '可変抵抗は両端に3VとGNDをつなぎ、真ん中の足（SIG）から 0V〜3V の変化する電圧を取り出します！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: '回転式可変抵抗（Bカーブ 10kΩ ポテンショメータ）', qty: '1個' },
      { name: '高輝度LEDモジュール（またはLED＋220Ω抵抗）', qty: '1個' },
      { name: 'ジャンパー線', qty: '5本' },
    ],
    realSteps: [
      '可変抵抗の3本足のうち、左右の端に 3V と GND、真ん中の足（ワイパー）を P2 につなごう',
      'LEDの＋側を P0、−側を GND につなごう',
      'MakeCodeで「アナログで読み取る P2」の値をそのまま「アナログで出力する P0」へ渡せば調光ライト完成！',
    ],
    makecodeBlocks: [
      'ずっと {',
      '  変数 [あかるさ] = アナログで読み取る 端子 [P2]',
      '  アナログで出力する 端子 [P0] 値 [あかるさ]',
      '}',
    ],
    externalTerminals: [
      { id: 'pot-vcc', label: '可変抵抗 電源（VCC）', shortLabel: 'つまみ3V', owner: 'pot', position: [-1.85, -3.25, 0.72], color: '#EF4444', polarity: 'positive' },
      { id: 'pot-sig', label: '可変抵抗 中央出力（SIG）', shortLabel: 'つまみSIG', owner: 'pot', position: [-1.15, -3.25, 0.72], color: '#FACC15', polarity: 'signal' },
      { id: 'pot-gnd', label: '可変抵抗 GND', shortLabel: 'つまみGND', owner: 'pot', position: [-0.45, -3.25, 0.72], color: '#64748B', polarity: 'negative' },
      { id: 'dled-pos', label: '調光LED（＋）', shortLabel: 'LED(+)', owner: 'led', position: [0.95, -3.25, 0.72], color: '#38BDF8', polarity: 'positive' },
      { id: 'dled-neg', label: '調光LED（−）', shortLabel: 'LED(-)', owner: 'led', position: [1.65, -3.25, 0.72], color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-3v', to: 'pot-vcc', color: '#EF4444' },
      { from: 'mb-p2', to: 'pot-sig', color: '#FACC15' },
      { from: 'mb-gnd', to: 'pot-gnd', color: '#475569' },
      { from: 'mb-p0', to: 'dled-pos', color: '#38BDF8' },
      { from: 'mb-gnd', to: 'dled-neg', color: '#334155' },
    ],
    validate: (wires) => {
      const adj = buildAdjacency(wires);
      const shortErr = checkPowerShorts(adj);
      if (shortErr) return shortErr;
      if (wires.length === 0) {
        return { severity: 'incomplete', title: '可変抵抗と調光LEDをつなごう', message: 'つまみ（3V / P2 / GND）と LED（P0 / GND）をつなごう！', canRun: false };
      }
      if (isDirectlyConnected(adj, 'mb-p0', 'dled-neg') && isDirectlyConnected(adj, 'mb-gnd', 'dled-pos')) {
        return { severity: 'warning', title: 'LEDの向きが逆です！', message: 'LED(+) を P0 に、LED(-) を GND につなぎ直そう！', canRun: false, reversePolarity: true };
      }
      // 可変抵抗の両端(VCC/GND)はどちらにつないでも電圧分圧として成立する（回転方向が逆になるだけ）！
      const potPowerOk =
        (isDirectlyConnected(adj, 'mb-3v', 'pot-vcc') && isDirectlyConnected(adj, 'mb-gnd', 'pot-gnd')) ||
        (isDirectlyConnected(adj, 'mb-3v', 'pot-gnd') && isDirectlyConnected(adj, 'mb-gnd', 'pot-vcc'));
      const potSigOk = isDirectlyConnected(adj, 'mb-p2', 'pot-sig');
      const ledOk = isDirectlyConnected(adj, 'mb-p0', 'dled-pos') && isDirectlyConnected(adj, 'mb-gnd', 'dled-neg');

      if (potPowerOk && potSigOk && ledOk) {
        return {
          severity: 'ok',
          title: 'PWM ダイヤル調光回路が完成！',
          message: 'つまみの角度（0〜1023）に合わせてLEDの明るさが滑らかに変わります！',
          tip: '「実行」を押して、ダイヤルスライダーを0%〜100%に回してみよう！',
          canRun: true,
        };
      }
      return {
        severity: 'incomplete',
        title: '5本の配線を完成させよう',
        message: '可変抵抗＝3V・P2(SIG)・GND、調光LED＝P0(+)・GND(-) を確認してね！',
        canRun: false,
      };
    },
  },

  // ======================== M8: FULL-COLOR RGB LED ========================
  {
    id: 'mission-rgb',
    number: 8,
    title: 'フルカラーRGB LEDを混色しよう',
    shortTitle: 'フルカラーRGB',
    goal: '光の三原色（R/G/B）を混ぜて発色！',
    difficulty: '中級',
    rigKind: 'rgb-led',
    description:
      '1つのLEDの中に赤(R)・緑(G)・青(B)の3色が入ったフルカラーRGB LEDモジュールを配線しよう。3色を混ぜると黄色・水色・ピンク・白色まで作れるよ！',
    steps: [
      'P0 → 赤(R)、P1 → 緑(G)、P2 → 青(B) をつなぐ',
      'RGB LEDの GND → micro:bit の GND をつなぐ',
      '「実行」してR・G・Bのスイッチで7色ミックスを試そう！',
    ],
    caution: '絵の具とちがい、光は赤＋緑＋青の3色を全部混ぜると「まっ白」になります（光の三原色）！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'カソードコモン RGB LEDモジュール（抵抗内蔵）', qty: '1個', note: '単体RGB LEDの場合は220Ω抵抗×3本必要' },
      { name: 'ジャンパー線 / ワニ口クリップ', qty: '4本' },
    ],
    realSteps: [
      '4本足RGB LEDの場合、いちばん長い足（共通マイナス）を GND につなごう',
      'R→P0、G→P1、B→P2 にそれぞれ220Ω抵抗をはさんで接続しよう',
      'MakeCodeでP0/P1/P2のON/OFFを組み合わせると、いろんな色のイルミネーションが作れるよ！',
    ],
    makecodeBlocks: [
      '// 例：赤＋緑＝きいろ に光らせる',
      'デジタルで出力する 端子 [P0] 値 [1]  // 赤 ON',
      'デジタルで出力する 端子 [P1] 値 [1]  // 緑 ON',
      'デジタルで出力する 端子 [P2] 値 [0]  // 青 OFF',
    ],
    externalTerminals: [
      { id: 'rgb-r', label: 'RGB LED 赤(R)', shortLabel: 'R(赤)', owner: 'rgb', position: [-1.35, -3.25, 0.72], color: '#EF4444', polarity: 'positive' },
      { id: 'rgb-g', label: 'RGB LED 緑(G)', shortLabel: 'G(緑)', owner: 'rgb', position: [-0.45, -3.25, 0.72], color: '#10B981', polarity: 'positive' },
      { id: 'rgb-b', label: 'RGB LED 青(B)', shortLabel: 'B(青)', owner: 'rgb', position: [0.45, -3.25, 0.72], color: '#3B82F6', polarity: 'positive' },
      { id: 'rgb-gnd', label: 'RGB LED 共通GND', shortLabel: 'GND', owner: 'rgb', position: [1.45, -3.25, 0.72], color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p0', to: 'rgb-r', color: '#EF4444' },
      { from: 'mb-p1', to: 'rgb-g', color: '#10B981' },
      { from: 'mb-p2', to: 'rgb-b', color: '#3B82F6' },
      { from: 'mb-gnd', to: 'rgb-gnd', color: '#475569' },
    ],
    validate: (wires) => {
      const adj = buildAdjacency(wires);
      const shortErr = checkPowerShorts(adj);
      if (shortErr) return shortErr;
      if (wires.length === 0) {
        return { severity: 'incomplete', title: 'RGB 4本の線をつなごう', message: 'P0→R(赤)、P1→G(緑)、P2→B(青)、GND→GND をつなごう！', canRun: false };
      }
      if (isDirectlyConnected(adj, 'mb-3v', 'rgb-gnd')) {
        return { severity: 'danger', title: 'GND端子が3Vにつながっています！', message: 'カソードコモン型のGNDは「GND」につなごう！', canRun: false, reversePolarity: true };
      }
      const ok =
        isDirectlyConnected(adj, 'mb-p0', 'rgb-r') &&
        isDirectlyConnected(adj, 'mb-p1', 'rgb-g') &&
        isDirectlyConnected(adj, 'mb-p2', 'rgb-b') &&
        isDirectlyConnected(adj, 'mb-gnd', 'rgb-gnd');
      if (ok) {
        return {
          severity: 'ok',
          title: 'フルカラーRGB回路が完成！',
          message: '赤・緑・青の3チャンネルすべてが独立制御できるようになりました！',
          tip: '「実行」を押して、R/G/Bボタンで光の混色を実験してみよう！',
          canRun: true,
        };
      }
      return { severity: 'incomplete', title: '4本すべてをつなぎ切ろう', message: 'P0→R(赤)、P1→G(緑)、P2→B(青)、GND→GND をチェックしてね！', canRun: false };
    },
  },

  // ======================== M9: ULTRASONIC DISTANCE SENSOR ========================
  {
    id: 'mission-ultrasonic',
    number: 9,
    title: '超音波センサーで近づいたら警告！',
    shortTitle: '超音波距離計',
    goal: 'TrigとEchoの2本信号で距離を測る！',
    difficulty: 'チャレンジ',
    rigKind: 'ultrasonic',
    description:
      'コウモリみたいに超音波を出して跳ね返る時間から距離を測るセンサー（HC-SR04P 3.3V対応）を配線しよう。20cm以内に近づくと警告が鳴るよ！',
    steps: [
      '3V → センサー VCC、GND → センサー GND をつなぐ',
      'P1 → TRIG（超音波を出す線）、P2 → ECHO（跳ね返りを受ける線）',
      '「実行」して障害物スライダーをセンサーに近づけてみよう！',
    ],
    caution: '実物では必ず「3.3V動作対応の HC-SR04P / RCWL-1601」を使おう（5V専用品は3Vでは動きません）！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: '3.3V対応 超音波距離センサー（HC-SR04P）', qty: '1個', note: '5V専用HC-SR04ではなく3.3V対応版' },
      { name: 'メス-ワニ口 ジャンパー線（または拡張ボード）', qty: '4本' },
    ],
    realSteps: [
      'MakeCodeの「拡張機能」から「sonar」を追加しておこう',
      'VCC→3V、TRIG→P1、ECHO→P2、GND→GND の4本を配線しよう',
      '「ping trig P1 echo P2 unit cm」ブロックで距離(cm)が測れ、20cm以下で内蔵スピーカーから警告音を鳴らせるよ！',
    ],
    makecodeBlocks: [
      'ずっと {',
      '  変数 [きょり] = sonar ping trig [P1] echo [P2] 単位 [cm]',
      '  もし (きょり < 20) なら {',
      '    アイコンを表示 [！] / 警告音を鳴らす',
      '  } でなければ {',
      '    数を表示 [きょり]',
      '  }',
      '}',
    ],
    externalTerminals: [
      { id: 'us-vcc', label: '超音波 VCC (+3V)', shortLabel: 'VCC', owner: 'ultrasonic', position: [-1.35, -3.25, 0.72], color: '#EF4444', polarity: 'positive' },
      { id: 'us-trig', label: '超音波 TRIG（送信）', shortLabel: 'TRIG', owner: 'ultrasonic', position: [-0.45, -3.25, 0.72], color: '#FACC15', polarity: 'signal' },
      { id: 'us-echo', label: '超音波 ECHO（受信）', shortLabel: 'ECHO', owner: 'ultrasonic', position: [0.45, -3.25, 0.72], color: '#38BDF8', polarity: 'signal' },
      { id: 'us-gnd', label: '超音波 GND', shortLabel: 'GND', owner: 'ultrasonic', position: [1.35, -3.25, 0.72], color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-3v', to: 'us-vcc', color: '#EF4444' },
      { from: 'mb-p1', to: 'us-trig', color: '#FACC15' },
      { from: 'mb-p2', to: 'us-echo', color: '#38BDF8' },
      { from: 'mb-gnd', to: 'us-gnd', color: '#475569' },
    ],
    validate: (wires) => {
      const adj = buildAdjacency(wires);
      const shortErr = checkPowerShorts(adj);
      if (shortErr) return shortErr;
      if (wires.length === 0) {
        return { severity: 'incomplete', title: '超音波センサーの4本をつなごう', message: '3V→VCC、P1→TRIG、P2→ECHO、GND→GND をつなごう！', canRun: false };
      }
      if (isDirectlyConnected(adj, 'mb-3v', 'us-gnd') || isDirectlyConnected(adj, 'mb-gnd', 'us-vcc')) {
        return { severity: 'danger', title: '危険！電源のVCCとGNDが逆です', message: 'VCCは「3V」へ、GNDは「GND」へつなぎ直そう！', canRun: false, reversePolarity: true };
      }
      const pwrOk = isDirectlyConnected(adj, 'mb-3v', 'us-vcc') && isDirectlyConnected(adj, 'mb-gnd', 'us-gnd');
      if (pwrOk && isDirectlyConnected(adj, 'mb-p1', 'us-echo') && isDirectlyConnected(adj, 'mb-p2', 'us-trig')) {
        return {
          severity: 'warning',
          title: 'TRIG と ECHO が入れ替わっています！',
          message: '送信（TRIG）が P1、受信（ECHO）が P2 になるよう入れ替えよう！',
          canRun: false,
        };
      }
      if (pwrOk && isDirectlyConnected(adj, 'mb-p1', 'us-trig') && isDirectlyConnected(adj, 'mb-p2', 'us-echo')) {
        return {
          severity: 'ok',
          title: '超音波距離センサー配線完了！',
          message: '送信(P1→TRIG)と受信(P2→ECHO)＋電源がバッチリつながりました！',
          tip: '「実行」を押して障害物スライダーを20cm以下に近づけてみよう！',
          canRun: true,
        };
      }
      return { severity: 'incomplete', title: '4本すべてをつなぎ切ろう', message: '3V→VCC、P1→TRIG、P2→ECHO、GND→GND を確認してね！', canRun: false };
    },
  },

  // ======================== M10: SOIL MOISTURE AUTO-WATERING PUMP ========================
  {
    id: 'mission-soil-pump',
    number: 10,
    title: '土が乾いたら自動水やりシステム！',
    shortTitle: '自動水やり機',
    goal: '土壌センサー×ポンプのスマート農業！',
    difficulty: 'チャレンジ',
    rigKind: 'soil-pump',
    description:
      '鉢植えの土のしめり具合を土壌水分センサー（P2）で測り、土が乾いたら水やりポンプ（P0駆動リレーモジュール）を自動回転させる自由研究の人気システムを作ろう！',
    steps: [
      '土壌センサー：P2→土SIG、3V→土VCC、GND→土GND',
      '水やりポンプモジュール：P0→ポンプ(+)、GND→ポンプ(-)',
      '「実行」して土のしめり具合スライダーを乾かしてみよう！',
    ],
    caution: '実物でモーターやポンプを動かすときは、micro:bitのピンから直接大電流を取らず、トランジスタやリレー付きポンプモジュール経由で安全に動かします！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: '静電容量式または抵抗式 土壌水分センサー（3.3V）', qty: '1個' },
      { name: 'リレーモジュール ＋ ミニ水中ポンプ（＋別電源電池）', qty: '1セット', note: 'micro:bit保護のためリレー経由で駆動' },
      { name: 'ジャンパー線', qty: '5本' },
    ],
    realSteps: [
      '土壌センサーを3V・GND・P2につなぎ、乾いた土と湿った土の数値（0〜1023）を測ってみよう',
      'リレーモジュールの信号線をP0、GNDをGNDにつなごう',
      'センサー値がしきい値（例：350）を下回ったらP0をONにして5秒間だけ水をあげよう！',
    ],
    makecodeBlocks: [
      'ずっと {',
      '  もし (アナログで読み取る 端子 [P2] < 350) なら {',
      '    デジタルで出力する 端子 [P0] 値 [1]  // 水やり開始！',
      '    一時停止 [3000]',
      '    デジタルで出力する 端子 [P0] 値 [0]',
      '  }',
      '  一時停止 [10000]',
      '}',
    ],
    externalTerminals: [
      { id: 'soil-sig', label: '土壌センサー 信号（SIG）', shortLabel: '土SIG', owner: 'soil', position: [-1.85, -3.25, 0.72], color: '#F59E0B', polarity: 'signal' },
      { id: 'soil-vcc', label: '土壌センサー 電源（VCC）', shortLabel: '土VCC', owner: 'soil', position: [-1.15, -3.25, 0.72], color: '#EF4444', polarity: 'positive' },
      { id: 'soil-gnd', label: '土壌センサー GND', shortLabel: '土GND', owner: 'soil', position: [-0.45, -3.25, 0.72], color: '#64748B', polarity: 'negative' },
      { id: 'pump-pos', label: 'ポンプ制御 信号（＋）', shortLabel: 'ポンプ(+)', owner: 'pump', position: [0.95, -3.25, 0.72], color: '#38BDF8', polarity: 'positive' },
      { id: 'pump-neg', label: 'ポンプ制御 GND（−）', shortLabel: 'ポンプ(-)', owner: 'pump', position: [1.65, -3.25, 0.72], color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p2', to: 'soil-sig', color: '#F59E0B' },
      { from: 'mb-3v', to: 'soil-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'soil-gnd', color: '#475569' },
      { from: 'mb-p0', to: 'pump-pos', color: '#38BDF8' },
      { from: 'mb-gnd', to: 'pump-neg', color: '#334155' },
    ],
    validate: (wires) => {
      const adj = buildAdjacency(wires);
      const shortErr = checkPowerShorts(adj);
      if (shortErr) return shortErr;
      if (wires.length === 0) {
        return { severity: 'incomplete', title: '土壌センサーと水やりポンプをつなごう', message: '土壌センサー（P2/3V/GND）とポンプ制御（P0/GND）の5本をつなごう！', canRun: false };
      }
      if (
        isDirectlyConnected(adj, 'mb-3v', 'soil-gnd') ||
        isDirectlyConnected(adj, 'mb-gnd', 'soil-vcc') ||
        (isDirectlyConnected(adj, 'mb-p0', 'pump-neg') && isDirectlyConnected(adj, 'mb-gnd', 'pump-pos'))
      ) {
        return { severity: 'danger', title: 'プラスとマイナスが逆の配線があります', message: '土VCCは3V、ポンプ(+)はP0、GND系はすべてGNDへつなごう！', canRun: false, reversePolarity: true };
      }
      const soilOk =
        isDirectlyConnected(adj, 'mb-p2', 'soil-sig') &&
        isDirectlyConnected(adj, 'mb-3v', 'soil-vcc') &&
        isDirectlyConnected(adj, 'mb-gnd', 'soil-gnd');
      const pumpOk =
        isDirectlyConnected(adj, 'mb-p0', 'pump-pos') &&
        isDirectlyConnected(adj, 'mb-gnd', 'pump-neg');

      if (soilOk && pumpOk) {
        return {
          severity: 'ok',
          title: '自動水やりスマート農業回路が完成！',
          message: '土の水分量（P2）に応じて水やりポンプ（P0）が自動で作動します！',
          tip: '「実行」を押して、土のしめりスライダーを35%以下（乾燥）にしてみよう！',
          canRun: true,
        };
      }
      return {
        severity: 'incomplete',
        title: soilOk ? '土壌センサーOK！次はポンプをつなごう' : pumpOk ? 'ポンプOK！次は土壌センサーをつなごう' : '5本の配線を完成させよう',
        message: '土壌センサー（P2/3V/GND）と ポンプ制御（P0/GND）を確認してね！',
        canRun: false,
      };
    },
  },
];
