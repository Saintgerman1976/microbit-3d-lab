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

/** 無向グラフの隣接リスト構築ヘルパー */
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

/** 2ノードが直接または導線のみで接続されているか（外部部品内部は跨がない） */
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

/** 共通ショート（短絡）チェック */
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
        tip: '必ずLEDや抵抗、ブザーなどの部品を間にはさんで回路を作ろう！',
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
  // ======================== MISSION 1: LED + 220Ω RESISTOR ========================
  {
    id: 'mission-led',
    number: 1,
    title: 'LEDを安全に光らせよう',
    goal: '抵抗をはさんで赤色LEDを点灯！',
    difficulty: '初級',
    rigKind: 'led-resistor',
    description:
      'P0ピンから電気を出し、220Ωの保護抵抗を通って赤色LEDを安全に光らせよう。LEDの長い足（＋）と短い足（−）の向きに注意！',
    steps: [
      'P0 → 抵抗（左）をつなぐ',
      '抵抗（右） → LED（＋ アノード）をつなぐ',
      'LED（− カソード） → GND をつないで「実行」！',
    ],
    caution: '保護抵抗（220Ω）を飛ばして直結すると、電流が流れすぎてLEDがこわれてしまいます。',
    externalTerminals: [
      {
        id: 'res-a',
        label: '220Ω抵抗（左端）',
        shortLabel: '抵抗A',
        owner: 'resistor',
        position: [-1.55, -3.25, 0.72],
        color: '#D97706',
        polarity: 'neutral',
      },
      {
        id: 'res-b',
        label: '220Ω抵抗（右端）',
        shortLabel: '抵抗B',
        owner: 'resistor',
        position: [-0.35, -3.25, 0.72],
        color: '#D97706',
        polarity: 'neutral',
      },
      {
        id: 'led-pos',
        label: '赤色LED（＋ 長い足）',
        shortLabel: 'LED(+)',
        owner: 'led',
        position: [0.95, -3.25, 0.72],
        color: '#EF4444',
        polarity: 'positive',
      },
      {
        id: 'led-neg',
        label: '赤色LED（− 短い足）',
        shortLabel: 'LED(-)',
        owner: 'led',
        position: [1.65, -3.25, 0.72],
        color: '#94A3B8',
        polarity: 'negative',
      },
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

      // 電源候補: P0 を期待（3V直接も検出して案内）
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

      if (wires.length === 0) {
        return {
          severity: 'incomplete',
          title: 'まだ配線がありません',
          message: 'micro:bit の P0 と GND、抵抗、LED をケーブルでつないでみよう！',
          tip: '端子の丸いコネクタをクリック → つなぎ先の端子をクリックで配線できます。',
          canRun: false,
        };
      }

      // 過電流チェック（抵抗なしでLED直結）
      if (sourcePin) {
        const directPos = isDirectlyConnected(adj, sourcePin, 'led-pos');
        const directNegToGnd = isDirectlyConnected(adj, 'led-neg', 'mb-gnd');
        if (directPos && directNegToGnd) {
          return {
            severity: 'danger',
            title: '過電流警告！保護抵抗が入っていません',
            message: 'LEDを直接つなぐと電流が流れすぎて、LEDが焼き切れてしまいます！',
            tip: '必ず途中に「220Ω抵抗」をはさんで直列（1本道）につなごう。',
            canRun: false,
            overcurrent: true,
          };
        }
      }

      // 抵抗は向きがないので2通りの直列順を許容：
      // (A) source -> res-a/b -> res-b/a -> led-pos && led-neg -> gnd
      // (B) source -> led-pos && led-neg -> res-a/b -> res-b/a -> gnd
      const checkSeriesForward = (src: string) => {
        const pathBefore =
          (isDirectlyConnected(adj, src, 'res-a') &&
            isDirectlyConnected(adj, 'res-b', 'led-pos') &&
            isDirectlyConnected(adj, 'led-neg', 'mb-gnd')) ||
          (isDirectlyConnected(adj, src, 'res-b') &&
            isDirectlyConnected(adj, 'res-a', 'led-pos') &&
            isDirectlyConnected(adj, 'led-neg', 'mb-gnd'));

        const pathAfter =
          (isDirectlyConnected(adj, src, 'led-pos') &&
            isDirectlyConnected(adj, 'led-neg', 'res-a') &&
            isDirectlyConnected(adj, 'res-b', 'mb-gnd')) ||
          (isDirectlyConnected(adj, src, 'led-pos') &&
            isDirectlyConnected(adj, 'led-neg', 'res-b') &&
            isDirectlyConnected(adj, 'res-a', 'mb-gnd'));

        return pathBefore || pathAfter;
      };

      const checkSeriesReverse = (src: string) => {
        const revBefore =
          (isDirectlyConnected(adj, src, 'res-a') &&
            isDirectlyConnected(adj, 'res-b', 'led-neg') &&
            isDirectlyConnected(adj, 'led-pos', 'mb-gnd')) ||
          (isDirectlyConnected(adj, src, 'res-b') &&
            isDirectlyConnected(adj, 'res-a', 'led-neg') &&
            isDirectlyConnected(adj, 'led-pos', 'mb-gnd'));

        const revAfter =
          (isDirectlyConnected(adj, src, 'led-neg') &&
            isDirectlyConnected(adj, 'led-pos', 'res-a') &&
            isDirectlyConnected(adj, 'res-b', 'mb-gnd')) ||
          (isDirectlyConnected(adj, src, 'led-neg') &&
            isDirectlyConnected(adj, 'led-pos', 'res-b') &&
            isDirectlyConnected(adj, 'res-a', 'mb-gnd'));

        const revDirect =
          isDirectlyConnected(adj, src, 'led-neg') && isDirectlyConnected(adj, 'led-pos', 'mb-gnd');

        return revBefore || revAfter || revDirect;
      };

      if (sourcePin && checkSeriesReverse(sourcePin)) {
        return {
          severity: 'warning',
          title: 'LEDの向き（極性）が逆です！',
          message: 'LEDは「＋（長い足）」から「−（短い足）」へしか電流が流れません。',
          tip: 'LED(+) を P0側、LED(-) を GND側 につなぎ直してみよう！',
          canRun: false,
          reversePolarity: true,
        };
      }

      if (checkSeriesForward('mb-p0')) {
        return {
          severity: 'ok',
          title: '完璧な安全回路です！',
          message: 'P0 → 220Ω抵抗 → LED(+) → LED(-) → GND の1本道がつながりました！',
          tip: '「実行（通電）」を押して赤色LEDを光らせてみよう！',
          canRun: true,
        };
      }

      if (checkSeriesForward('mb-3v')) {
        return {
          severity: 'warning',
          title: 'おしい！3Vではなく P0 につなごう',
          message: '3Vにつなぐと常時点灯になり、プログラムで点滅コントロールできません。',
          tip: '3Vのケーブルを外して「P0」につなぎ替えるとミッションクリア！',
          canRun: false,
        };
      }

      return {
        severity: 'incomplete',
        title: '回路がまだつながり切っていません',
        message: 'P0 から 抵抗 と LED を通って GND に戻る「1つの輪っか」を作ろう！',
        tip: '抵抗の左右両方の足と、LEDの(+)と(-)がそれぞれ1本道になっているか確認しよう。',
        canRun: false,
      };
    },
  },

  // ======================== MISSION 2: SERVO MOTOR ========================
  {
    id: 'mission-servo',
    number: 2,
    title: 'サーボモーターを動かそう',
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
    externalTerminals: [
      {
        id: 'servo-sig',
        label: 'サーボ 信号線（黄 SIG）',
        shortLabel: 'SIG(黄)',
        owner: 'servo',
        position: [-0.85, -3.25, 0.72],
        color: '#FACC15',
        polarity: 'signal',
      },
      {
        id: 'servo-vcc',
        label: 'サーボ 電源（赤 +3V）',
        shortLabel: 'VCC(赤)',
        owner: 'servo',
        position: [0.0, -3.25, 0.72],
        color: '#EF4444',
        polarity: 'positive',
      },
      {
        id: 'servo-gnd',
        label: 'サーボ GND（茶 −）',
        shortLabel: 'GND(茶)',
        owner: 'servo',
        position: [0.85, -3.25, 0.72],
        color: '#78350F',
        polarity: 'negative',
      },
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
        return {
          severity: 'incomplete',
          title: '3本のケーブルを配線しよう',
          message: 'サーボモーターには「信号・電源・GND」の3本が必要です。',
          tip: 'P1→黄(SIG)、3V→赤(VCC)、GND→茶(GND) をつなごう！',
          canRun: false,
        };
      }

      if (
        isDirectlyConnected(adj, 'mb-3v', 'servo-gnd') ||
        isDirectlyConnected(adj, 'mb-gnd', 'servo-vcc')
      ) {
        return {
          severity: 'danger',
          title: '危険！電源の＋と−が逆接続です',
          message: 'サーボの VCC(赤) と GND(茶) が逆につながっています！',
          tip: '赤のVCCは「3V」へ、茶色のGNDは「GND」へつなぎ直そう。',
          canRun: false,
          reversePolarity: true,
        };
      }

      const hasPower =
        isDirectlyConnected(adj, 'mb-3v', 'servo-vcc') &&
        isDirectlyConnected(adj, 'mb-gnd', 'servo-gnd');
      const hasSigP1 = isDirectlyConnected(adj, 'mb-p1', 'servo-sig');
      const hasSigOther =
        isDirectlyConnected(adj, 'mb-p0', 'servo-sig') ||
        isDirectlyConnected(adj, 'mb-p2', 'servo-sig');

      if (hasPower && hasSigP1) {
        return {
          severity: 'ok',
          title: 'サーボモーター配線完了！',
          message: 'PWM信号（P1）と3V電源・GNDが正しく接続されました！',
          tip: '「実行」を押すとアームが動き出し、スライダーで角度も変えられるよ！',
          canRun: true,
        };
      }

      if (hasPower && hasSigOther) {
        return {
          severity: 'warning',
          title: '信号ピンを P1 に変えよう',
          message: '今回のプログラムは「P1」からサーボ角度のPWM信号を出しています。',
          tip: '黄色の信号線（SIG）を P1 につなぎ替えよう！',
          canRun: false,
        };
      }

      return {
        severity: 'incomplete',
        title: 'まだつながっていない線があります',
        message: 'P1→SIG(黄)、3V→VCC(赤)、GND→GND(茶) の3本すべてをつなごう！',
        canRun: false,
      };
    },
  },

  // ======================== MISSION 3: LIGHT SENSOR + AUTO LED ========================
  {
    id: 'mission-light-led',
    number: 3,
    title: '暗くなったら自動ライト！',
    goal: '光センサーとLEDを両方つなごう',
    difficulty: '中級',
    rigKind: 'light-auto-led',
    description:
      '光センサーで部屋の明るさを読み取り（P2）、暗くなったら外部LEDモジュール（P0）を自動で点灯させるスマート街灯システムを作ろう！',
    steps: [
      '光センサー：P2→SIG、3V→VCC、GND→GND',
      '外部LEDモジュール：P0→LED(+)、GND→LED(-)',
      '「実行」して部屋の明るさスライダーを暗くしてみよう！',
    ],
    caution: '複数パーツを動かすとき、GNDはみんなで同じ micro:bit の GND 端子に共通接続（コモンGND）できます！',
    externalTerminals: [
      {
        id: 'ls-sig',
        label: '光センサー 信号（SIG）',
        shortLabel: '光SIG',
        owner: 'light-sensor',
        position: [-1.85, -3.25, 0.72],
        color: '#38BDF8',
        polarity: 'signal',
      },
      {
        id: 'ls-vcc',
        label: '光センサー 電源（VCC）',
        shortLabel: '光VCC',
        owner: 'light-sensor',
        position: [-1.15, -3.25, 0.72],
        color: '#EF4444',
        polarity: 'positive',
      },
      {
        id: 'ls-gnd',
        label: '光センサー GND',
        shortLabel: '光GND',
        owner: 'light-sensor',
        position: [-0.45, -3.25, 0.72],
        color: '#64748B',
        polarity: 'negative',
      },
      {
        id: 'mled-pos',
        label: 'LEDモジュール（＋・抵抗内蔵）',
        shortLabel: 'LED(+)',
        owner: 'led',
        position: [0.95, -3.25, 0.72],
        color: '#10B981',
        polarity: 'positive',
      },
      {
        id: 'mled-neg',
        label: 'LEDモジュール（− GND）',
        shortLabel: 'LED(-)',
        owner: 'led',
        position: [1.65, -3.25, 0.72],
        color: '#64748B',
        polarity: 'negative',
      },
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
        return {
          severity: 'incomplete',
          title: 'センサーとLEDの5本をつなごう',
          message: '左が光センサー（3本）、右が抵抗内蔵LEDモジュール（2本）です。',
          tip: 'GNDには複数のケーブルを重ねてつなぐことができます！',
          canRun: false,
        };
      }

      if (
        isDirectlyConnected(adj, 'mb-3v', 'ls-gnd') ||
        isDirectlyConnected(adj, 'mb-gnd', 'ls-vcc') ||
        (isDirectlyConnected(adj, 'mb-p0', 'mled-neg') &&
          isDirectlyConnected(adj, 'mb-gnd', 'mled-pos'))
      ) {
        return {
          severity: 'danger',
          title: 'プラスとマイナスが逆の部品があります',
          message: '光センサーのVCC/GND または LEDの(+)/(-) が逆につながっています。',
          tip: 'VCCは3V、LED(+)はP0、マイナス側（GND）はすべてGNDへつなごう！',
          canRun: false,
          reversePolarity: true,
        };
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
          message: '入力（光センサー P2）と出力（LED P0）が正しく連動します！',
          tip: '「実行」を押して、明るさスライダーを暗くしたり明るくしたりしてみよう！',
          canRun: true,
        };
      }

      if (sensorOk && !ledOk) {
        return {
          severity: 'incomplete',
          title: '光センサーOK！次は右のLEDをつなごう',
          message: 'P0 → LED(+)、GND → LED(-) をつなぐと完成だよ！',
          canRun: false,
        };
      }

      if (!sensorOk && ledOk) {
        return {
          severity: 'incomplete',
          title: 'LEDはOK！次は左の光センサーをつなごう',
          message: 'P2 → 光SIG、3V → 光VCC、GND → 光GND の3本をつなごう！',
          canRun: false,
        };
      }

      return {
        severity: 'incomplete',
        title: 'あともう少し！配線をチェックしよう',
        message: '光センサー（P2 / 3V / GND）と LED（P0 / GND）をつなごう。',
        canRun: false,
      };
    },
  },

  // ======================== MISSION 4: PIEZO BUZZER ========================
  {
    id: 'mission-buzzer',
    number: 4,
    title: '外部ブザーでメロディを鳴らそう',
    goal: 'P0の音波信号で圧電ブザーを鳴らす！',
    difficulty: 'チャレンジ',
    rigKind: 'buzzer',
    description:
      'micro:bitの「P0」はデフォルトの音声出力ピン！外部の圧電ブザーをつないで、電気の振動（周波数信号）でメロディを鳴らしてみよう。',
    steps: [
      'P0 → ブザー（＋）をつなぐ',
      'GND → ブザー（−）をつなぐ',
      '「実行」で音波リング＆メロディ再生を体験しよう！',
    ],
    caution: '3Vに直接つなぐと一定の電気（直流）しか流れず、パッシブブザーはメロディを鳴らせません。',
    externalTerminals: [
      {
        id: 'buz-pos',
        label: '圧電ブザー（＋）',
        shortLabel: 'ブザー(+)',
        owner: 'buzzer',
        position: [-0.55, -3.25, 0.72],
        color: '#F59E0B',
        polarity: 'positive',
      },
      {
        id: 'buz-neg',
        label: '圧電ブザー（−）',
        shortLabel: 'ブザー(-)',
        owner: 'buzzer',
        position: [0.55, -3.25, 0.72],
        color: '#64748B',
        polarity: 'negative',
      },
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
        return {
          severity: 'incomplete',
          title: '圧電ブザーをつなごう',
          message: '音声出力ピン P0 と GND にブザーをつないでみよう！',
          canRun: false,
        };
      }

      if (
        isDirectlyConnected(adj, 'mb-3v', 'buz-pos') &&
        isDirectlyConnected(adj, 'mb-gnd', 'buz-neg')
      ) {
        return {
          severity: 'warning',
          title: '3Vではメロディが鳴らせません',
          message: '3Vは一定の電圧なので、音の高さを変える信号が出せません。',
          tip: 'ブザー(+) を「P0」につなぎ替えるとメロディが鳴るよ！',
          canRun: false,
        };
      }

      if (
        isDirectlyConnected(adj, 'mb-p0', 'buz-neg') &&
        isDirectlyConnected(adj, 'mb-gnd', 'buz-pos')
      ) {
        return {
          severity: 'warning',
          title: 'ブザーの＋と−を合わせよう',
          message: '有極性のブザーは＋側を信号（P0）、−側をGNDに合わせるのが基本です。',
          tip: 'P0→ブザー(+)、GND→ブザー(-) に整えよう！',
          canRun: false,
          reversePolarity: true,
        };
      }

      if (
        isDirectlyConnected(adj, 'mb-p0', 'buz-pos') &&
        isDirectlyConnected(adj, 'mb-gnd', 'buz-neg')
      ) {
        return {
          severity: 'ok',
          title: 'サウンド回路バッチリ！',
          message: 'P0から発生する音の波形が圧電ブザーに届きます！',
          tip: '「実行」を押すとメロディと音波エフェクトが再生されるよ！',
          canRun: true,
        };
      }

      return {
        severity: 'incomplete',
        title: 'ブザーの2本をつなぎ切ろう',
        message: 'P0 → ブザー(+)、GND → ブザー(-) の2本をつなごう！',
        canRun: false,
      };
    },
  },
];
