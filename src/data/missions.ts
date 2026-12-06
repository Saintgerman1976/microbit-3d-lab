import type {
  CircuitDiagnostic,
  MicrobitPinId,
  MissionTheme,
  TerminalNode,
  WireConnection,
  WorkbenchMission,
} from '../types/microbit';
import { bbPin, mbWorkbenchPin } from '../three/workbenchLayout';

export const MISSION_THEME_META: Record<
  MissionTheme,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  led: { label: 'LED・光の基本', shortLabel: 'LED・光', badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/35' },
  'sound-display': { label: '音・カラフル表示', shortLabel: '音・表示', badgeClass: 'bg-amber-400/15 text-amber-300 border-amber-400/35' },
  motor: { label: 'モーター・動き', shortLabel: 'モーター', badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/35' },
  analog: { label: 'アナログ計測', shortLabel: 'アナログ', badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/35' },
  detect: { label: '検知センサー', shortLabel: '検知', badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' },
  iot: { label: 'スマートIoT応用', shortLabel: 'IoT応用', badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/35' },
};

/** micro:bit側の5つのワニ口クリップ端子 */
export const MICROBIT_TERMINALS: TerminalNode[] = [
  { id: 'mb-p0', label: 'micro:bit P0（信号・出力）', shortLabel: 'P0', owner: 'microbit', position: mbWorkbenchPin('p0'), color: '#F5B700', polarity: 'signal' },
  { id: 'mb-p1', label: 'micro:bit P1（信号・PWM）', shortLabel: 'P1', owner: 'microbit', position: mbWorkbenchPin('p1'), color: '#F5B700', polarity: 'signal' },
  { id: 'mb-p2', label: 'micro:bit P2（アナログ入力）', shortLabel: 'P2', owner: 'microbit', position: mbWorkbenchPin('p2'), color: '#F5B700', polarity: 'signal' },
  { id: 'mb-3v', label: 'micro:bit 3V（プラス電源）', shortLabel: '3V', owner: 'microbit', position: mbWorkbenchPin('v3'), color: '#EF4444', polarity: 'positive' },
  { id: 'mb-gnd', label: 'micro:bit GND（マイナス・0V）', shortLabel: 'GND', owner: 'microbit', position: mbWorkbenchPin('gnd'), color: '#64748B', polarity: 'negative' },
];

export const MICROBIT_PIN_IDS: MicrobitPinId[] = ['mb-p0', 'mb-p1', 'mb-p2', 'mb-3v', 'mb-gnd'];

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

function isConn(adj: Map<string, Set<string>>, a: string, b: string): boolean {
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
  if (isConn(adj, 'mb-3v', 'mb-gnd')) {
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
    if (isConn(adj, pin, 'mb-gnd')) {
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
    if (isConn(adj, pin, 'mb-3v')) {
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

/** 汎用3本線モジュールバリデータ (SIG + VCC + GND) */
function make3PinValidator(opts: {
  sigId: string;
  vccId: string;
  gndId: string;
  expectedPin: MicrobitPinId;
  name: string;
  okTitle: string;
  okMsg: string;
  okTip: string;
}): (wires: WireConnection[]) => CircuitDiagnostic {
  const pinLabel = opts.expectedPin.replace('mb-', '').toUpperCase();
  return (wires) => {
    const adj = buildAdjacency(wires);
    const shortErr = checkPowerShorts(adj);
    if (shortErr) return shortErr;
    if (wires.length === 0) {
      return {
        severity: 'incomplete',
        title: `${opts.name}の3本を配線しよう`,
        message: `${pinLabel}→信号、3V→VCC、GND→GND の3本をつなごう！`,
        canRun: false,
      };
    }
    if (isConn(adj, 'mb-3v', opts.gndId) || isConn(adj, 'mb-gnd', opts.vccId)) {
      return {
        severity: 'danger',
        title: '危険！電源の＋（VCC）と−（GND）が逆です',
        message: `${opts.name}の電源を逆につなぐと内部回路が故障します！`,
        tip: 'VCCは「3V」へ、GNDは「GND」へつなぎ直そう。',
        canRun: false,
        reversePolarity: true,
      };
    }
    const pwrOk = isConn(adj, 'mb-3v', opts.vccId) && isConn(adj, 'mb-gnd', opts.gndId);
    const sigOk = isConn(adj, opts.expectedPin, opts.sigId);
    if (pwrOk && sigOk) {
      return { severity: 'ok', title: opts.okTitle, message: opts.okMsg, tip: opts.okTip, canRun: true };
    }
    const otherPins = (['mb-p0', 'mb-p1', 'mb-p2'] as const).filter((p) => p !== opts.expectedPin);
    if (pwrOk && otherPins.some((p) => isConn(adj, p, opts.sigId))) {
      return {
        severity: 'warning',
        title: `信号ピンを ${pinLabel} に合わせよう`,
        message: `今回のプログラムは「${pinLabel}」で${opts.name}を制御しています。`,
        tip: `信号ケーブルを ${pinLabel} につなぎ替えよう！`,
        canRun: false,
      };
    }
    return {
      severity: 'incomplete',
      title: '3本すべてをつなぎ切ろう',
      message: `${pinLabel}→信号、3V→VCC、GND→GND の3本を確認してね！`,
      canRun: false,
    };
  };
}

/** 汎用「3本線センサー＋2本線出力モジュール」バリデータ */
function makeSensorActuatorValidator(opts: {
  sensorName: string;
  actuatorName: string;
  sSig: string;
  sVcc: string;
  sGnd: string;
  sPin: MicrobitPinId;
  aPos: string;
  aNeg: string;
  aPin: MicrobitPinId;
  okTitle: string;
  okMsg: string;
  okTip: string;
  reversibleSensorPower?: boolean;
}): (wires: WireConnection[]) => CircuitDiagnostic {
  const sLabel = opts.sPin.replace('mb-', '').toUpperCase();
  const aLabel = opts.aPin.replace('mb-', '').toUpperCase();
  return (wires) => {
    const adj = buildAdjacency(wires);
    const shortErr = checkPowerShorts(adj);
    if (shortErr) return shortErr;
    if (wires.length === 0) {
      return {
        severity: 'incomplete',
        title: `${opts.sensorName}と${opts.actuatorName}の5本をつなごう`,
        message: `${opts.sensorName}（${sLabel}/3V/GND）と ${opts.actuatorName}（${aLabel}/GND）をつなごう！`,
        canRun: false,
      };
    }
    const sensorReversed =
      !opts.reversibleSensorPower &&
      (isConn(adj, 'mb-3v', opts.sGnd) || isConn(adj, 'mb-gnd', opts.sVcc));
    const actuatorReversed =
      isConn(adj, opts.aPin, opts.aNeg) && isConn(adj, 'mb-gnd', opts.aPos);
    if (sensorReversed || actuatorReversed) {
      return {
        severity: 'danger',
        title: 'プラスとマイナスが逆の部品があります',
        message: `${opts.sensorName}のVCC/GND または ${opts.actuatorName}の(+)/(-) が逆接続です。`,
        tip: `VCCは3V、${opts.actuatorName}(+)は${aLabel}、GND系はすべてGNDへ！`,
        canRun: false,
        reversePolarity: true,
      };
    }
    const sPowerOk = opts.reversibleSensorPower
      ? (isConn(adj, 'mb-3v', opts.sVcc) && isConn(adj, 'mb-gnd', opts.sGnd)) ||
        (isConn(adj, 'mb-3v', opts.sGnd) && isConn(adj, 'mb-gnd', opts.sVcc))
      : isConn(adj, 'mb-3v', opts.sVcc) && isConn(adj, 'mb-gnd', opts.sGnd);
    const sensorOk = sPowerOk && isConn(adj, opts.sPin, opts.sSig);
    const actOk = isConn(adj, opts.aPin, opts.aPos) && isConn(adj, 'mb-gnd', opts.aNeg);
    if (sensorOk && actOk) {
      return { severity: 'ok', title: opts.okTitle, message: opts.okMsg, tip: opts.okTip, canRun: true };
    }
    return {
      severity: 'incomplete',
      title: sensorOk
        ? `${opts.sensorName}OK！次は${opts.actuatorName}をつなごう`
        : actOk
          ? `${opts.actuatorName}OK！次は${opts.sensorName}をつなごう`
          : '5本の配線を完成させよう',
      message: `${opts.sensorName}（${sLabel}/3V/GND）と ${opts.actuatorName}（${aLabel}/GND）を確認してね！`,
      canRun: false,
    };
  };
}

/** 汎用「無極性2本スイッチ＋有極性2本出力」バリデータ */
function makeSwitchOutputValidator(opts: {
  swName: string;
  outName: string;
  swA: string;
  swB: string;
  swPin: MicrobitPinId;
  outPos: string;
  outNeg: string;
  outPin: MicrobitPinId;
  okTitle: string;
  okMsg: string;
  okTip: string;
}): (wires: WireConnection[]) => CircuitDiagnostic {
  const swLabel = opts.swPin.replace('mb-', '').toUpperCase();
  const outLabel = opts.outPin.replace('mb-', '').toUpperCase();
  return (wires) => {
    const adj = buildAdjacency(wires);
    const shortErr = checkPowerShorts(adj);
    if (shortErr) return shortErr;
    if (wires.length === 0) {
      return {
        severity: 'incomplete',
        title: `${opts.swName}と${opts.outName}の4本をつなごう`,
        message: `${opts.swName}（${swLabel}とGND・向きなし）と ${opts.outName}（${outLabel}とGND）をつなごう！`,
        canRun: false,
      };
    }
    if (isConn(adj, opts.outPin, opts.outNeg) && isConn(adj, 'mb-gnd', opts.outPos)) {
      return {
        severity: 'warning',
        title: `${opts.outName}の向き（＋/−）が逆です`,
        message: `${opts.outName}(+) を ${outLabel} に、(-) を GND につなぎ直そう！`,
        canRun: false,
        reversePolarity: true,
      };
    }
    const swOk =
      (isConn(adj, opts.swPin, opts.swA) && isConn(adj, 'mb-gnd', opts.swB)) ||
      (isConn(adj, opts.swPin, opts.swB) && isConn(adj, 'mb-gnd', opts.swA));
    const outOk = isConn(adj, opts.outPin, opts.outPos) && isConn(adj, 'mb-gnd', opts.outNeg);
    if (swOk && outOk) {
      return { severity: 'ok', title: opts.okTitle, message: opts.okMsg, tip: opts.okTip, canRun: true };
    }
    return {
      severity: 'incomplete',
      title: swOk ? `${opts.swName}OK！次は${opts.outName}をつなごう` : outOk ? `${opts.outName}OK！次は${opts.swName}をつなごう` : '4本の配線を完成させよう',
      message: `${opts.swName}＝${swLabel}とGND、${opts.outName}＝${outLabel}(+)とGND(-) を確認してね！`,
      canRun: false,
    };
  };
}

/** 汎用「3本線センサー＋3本線サーボ」バリデータ */
function makeSensorServoValidator(opts: {
  sensorName: string;
  sSig: string;
  sVcc: string;
  sGnd: string;
  sPin: MicrobitPinId;
  svSig: string;
  svVcc: string;
  svGnd: string;
  svPin: MicrobitPinId;
  okTitle: string;
  okMsg: string;
  okTip: string;
  reversibleSensorPower?: boolean;
}): (wires: WireConnection[]) => CircuitDiagnostic {
  const sLabel = opts.sPin.replace('mb-', '').toUpperCase();
  const svLabel = opts.svPin.replace('mb-', '').toUpperCase();
  return (wires) => {
    const adj = buildAdjacency(wires);
    const shortErr = checkPowerShorts(adj);
    if (shortErr) return shortErr;
    if (wires.length === 0) {
      return {
        severity: 'incomplete',
        title: `${opts.sensorName}とサーボの6本をつなごう`,
        message: `3VとGNDは両方の部品で共有（分岐接続）できます！`,
        canRun: false,
      };
    }
    const rev =
      (!opts.reversibleSensorPower && (isConn(adj, 'mb-3v', opts.sGnd) || isConn(adj, 'mb-gnd', opts.sVcc))) ||
      isConn(adj, 'mb-3v', opts.svGnd) ||
      isConn(adj, 'mb-gnd', opts.svVcc);
    if (rev) {
      return {
        severity: 'danger',
        title: '危険！電源のVCCとGNDが逆です',
        message: '両方のVCCを「3V」へ、両方のGNDを「GND」へつなぎ直そう！',
        canRun: false,
        reversePolarity: true,
      };
    }
    const sPwr = opts.reversibleSensorPower
      ? (isConn(adj, 'mb-3v', opts.sVcc) && isConn(adj, 'mb-gnd', opts.sGnd)) ||
        (isConn(adj, 'mb-3v', opts.sGnd) && isConn(adj, 'mb-gnd', opts.sVcc))
      : isConn(adj, 'mb-3v', opts.sVcc) && isConn(adj, 'mb-gnd', opts.sGnd);
    const sOk = sPwr && isConn(adj, opts.sPin, opts.sSig);
    const svOk = isConn(adj, 'mb-3v', opts.svVcc) && isConn(adj, 'mb-gnd', opts.svGnd) && isConn(adj, opts.svPin, opts.svSig);
    if (sOk && svOk) {
      return { severity: 'ok', title: opts.okTitle, message: opts.okMsg, tip: opts.okTip, canRun: true };
    }
    return {
      severity: 'incomplete',
      title: sOk ? `${opts.sensorName}OK！次はサーボをつなごう` : svOk ? `サーボOK！次は${opts.sensorName}をつなごう` : '6本の配線を完成させよう',
      message: `${opts.sensorName}（${sLabel}/3V/GND）＋ サーボ（${svLabel}/3V/GND）をつなごう！`,
      canRun: false,
    };
  };
}

export const WORKBENCH_MISSIONS: WorkbenchMission[] = [
  // =========================================================================
  // テーマA：LED・光の基本（M1〜M5）
  // =========================================================================
  {
    id: 'mission-led',
    number: 1,
    theme: 'led',
    title: 'LEDを安全に光らせよう',
    shortTitle: '赤色LED+抵抗',
    goal: '抵抗をはさんで赤色LEDを点灯！',
    difficulty: '初級',
    rigKind: 'led-resistor',
    description:
      'P0ピンから電気を出し、220Ωの保護抵抗を通って赤色LEDを安全に光らせよう。LEDの長い足（＋）と短い足（−）の向きに注意！',
    steps: ['P0 → 抵抗（左）をつなぐ', '抵抗（右） → LED（＋ 長い足）をつなぐ', 'LED（− 短い足） → GND をつないで「実行」！'],
    caution: '保護抵抗（220Ω）を飛ばして直結すると、電流が流れすぎてLEDがこわれてしまいます。',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: '5mm 赤色LED（OptoSupply OSR5JA5E34B 等・φ5×8.6mm）', qty: '1個', note: '長い足が＋（アノード）' },
      { name: '1/4W カーボン抵抗 220Ω（秋月電子 RD25S・φ2.3×6.5mm）', qty: '1本', note: '色帯：赤・赤・茶・金' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '3本' },
    ],
    realSteps: [
      '必ずUSB・電池を外した状態で配線しよう',
      'P0 → 220Ω抵抗 → LEDの長い足（＋）の順に直列でつなごう',
      'LEDの短い足（−）をGNDにつなぎ、MakeCodeを書き込んで点灯！',
    ],
    makecodeBlocks: [
      'ずっと {',
      '  デジタルで出力する 端子 [P0] 値 [1]',
      '  一時停止 [1000]',
      '  デジタルで出力する 端子 [P0] 値 [0]',
      '  一時停止 [1000]',
      '}',
    ],
    externalTerminals: [
      { id: 'res-a', label: '220Ω抵抗（左端）', shortLabel: '抵抗A', owner: 'resistor', position: bbPin(-2.4, 1.95), color: '#D97706', polarity: 'neutral' },
      { id: 'res-b', label: '220Ω抵抗（右端）', shortLabel: '抵抗B', owner: 'resistor', position: bbPin(-0.54, 1.95), color: '#D97706', polarity: 'neutral' },
      { id: 'led-pos', label: '赤色LED（＋ 長い足）', shortLabel: 'LED(+)', owner: 'led', position: bbPin(1.47, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'led-neg', label: '赤色LED（− 短い足）', shortLabel: 'LED(-)', owner: 'led', position: bbPin(2.56, 1.95), color: '#94A3B8', polarity: 'negative' },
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
        return { severity: 'incomplete', title: 'まだ配線がありません', message: 'P0・抵抗・LED・GNDを1本道でつないでみよう！', canRun: false };
      }
      const src =
        isConn(adj, 'mb-p0', 'res-a') || isConn(adj, 'mb-p0', 'res-b') || isConn(adj, 'mb-p0', 'led-pos') || isConn(adj, 'mb-p0', 'led-neg')
          ? 'mb-p0'
          : isConn(adj, 'mb-3v', 'res-a') || isConn(adj, 'mb-3v', 'res-b') || isConn(adj, 'mb-3v', 'led-pos') || isConn(adj, 'mb-3v', 'led-neg')
            ? 'mb-3v'
            : null;
      if (src && isConn(adj, src, 'led-pos') && isConn(adj, 'led-neg', 'mb-gnd')) {
        return { severity: 'danger', title: '過電流警告！保護抵抗が入っていません', message: 'LEDを直接つなぐと焼き切れてしまいます！', tip: '途中に「220Ω抵抗」をはさもう。', canRun: false, overcurrent: true };
      }
      const checkSeries = (s: string, fwd: boolean) => {
        const a = fwd ? 'led-pos' : 'led-neg';
        const b = fwd ? 'led-neg' : 'led-pos';
        return (
          (isConn(adj, s, 'res-a') && isConn(adj, 'res-b', a) && isConn(adj, b, 'mb-gnd')) ||
          (isConn(adj, s, 'res-b') && isConn(adj, 'res-a', a) && isConn(adj, b, 'mb-gnd')) ||
          (isConn(adj, s, a) && isConn(adj, b, 'res-a') && isConn(adj, 'res-b', 'mb-gnd')) ||
          (isConn(adj, s, a) && isConn(adj, b, 'res-b') && isConn(adj, 'res-a', 'mb-gnd'))
        );
      };
      if (src && (checkSeries(src, false) || (isConn(adj, src, 'led-neg') && isConn(adj, 'led-pos', 'mb-gnd')))) {
        return { severity: 'warning', title: 'LEDの向き（極性）が逆です！', message: 'LED(+)をP0側、LED(-)をGND側につなぎ直そう。', canRun: false, reversePolarity: true };
      }
      if (checkSeries('mb-p0', true)) {
        return { severity: 'ok', title: '完璧な安全回路です！', message: 'P0 → 220Ω抵抗 → LED → GND の直列回路が完成！', tip: '「実行」を押して赤色LEDを光らせよう！', canRun: true };
      }
      if (checkSeries('mb-3v', true)) {
        return { severity: 'warning', title: 'おしい！3Vではなく P0 につなごう', message: 'プログラムで点滅させるためP0につなぎ替えよう！', canRun: false };
      }
      return { severity: 'incomplete', title: '回路がまだつながり切っていません', message: 'P0 → 抵抗 → LED(+) → LED(-) → GND の1本道を作ろう！', canRun: false };
    },
  },

  {
    id: 'mission-traffic',
    number: 2,
    theme: 'led',
    title: '信号機（赤・黄・緑）を作ろう',
    shortTitle: '3色 信号機',
    goal: '3つのピンと共通GNDで信号機を制御！',
    difficulty: '初級',
    rigKind: 'traffic-light',
    description: 'P0（赤）・P1（黄）・P2（緑）の3ピンと共通GNDをつないで、日本の信号機のように順番に点灯させよう！',
    steps: ['P0→赤(R)、P1→黄(Y)、P2→緑(G) をつなぐ', '信号機の共通GND → micro:bit GND をつなぐ', '「実行」で青→黄→赤の自動サイクルを確認！'],
    caution: '3つのLEDのマイナス極を1本にまとめる「コモンGND」は電子工作の基本ワザです！',
    realParts: [
      { name: 'micro:bit V2 + 拡張ボード', qty: '1セット' },
      { name: 'Keyestudio KS0310 信号機LEDモジュール（56×21mm・Amazon/秋月）', qty: '1セット' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '4本' },
    ],
    realSteps: ['3つのLEDの短い足（−）をブレッドボードの青ラインにまとめよう', '赤→P0、黄→P1、緑→P2 へ220Ω抵抗経由で接続しよう', '青ラインを micro:bit GND につなげば完成！'],
    makecodeBlocks: ['ずっと {', '  出力 P2=1, P1=0, P0=0; 一時停止 [3000] // 青', '  出力 P2=0, P1=1, P0=0; 一時停止 [1000] // 黄', '  出力 P2=0, P1=0, P0=1; 一時停止 [3000] // 赤', '}'],
    externalTerminals: [
      { id: 'tf-r', label: '信号機 赤(R)', shortLabel: '赤(R)', owner: 'traffic', position: bbPin(-2.09, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'tf-y', label: '信号機 黄(Y)', shortLabel: '黄(Y)', owner: 'traffic', position: bbPin(-0.7, 1.95), color: '#FACC15', polarity: 'positive' },
      { id: 'tf-g', label: '信号機 緑(G)', shortLabel: '緑(G)', owner: 'traffic', position: bbPin(0.7, 1.95), color: '#10B981', polarity: 'positive' },
      { id: 'tf-gnd', label: '信号機 共通GND', shortLabel: '共通GND', owner: 'traffic', position: bbPin(2.25, 1.95), color: '#64748B', polarity: 'negative' },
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
      if (isConn(adj, 'mb-3v', 'tf-gnd')) return { severity: 'danger', title: '共通GNDが3Vにつながっています！', message: '共通GNDはGNDにつなごう。', canRun: false, reversePolarity: true };
      const ok = isConn(adj, 'mb-p0', 'tf-r') && isConn(adj, 'mb-p1', 'tf-y') && isConn(adj, 'mb-p2', 'tf-g') && isConn(adj, 'mb-gnd', 'tf-gnd');
      if (ok) return { severity: 'ok', title: '3色信号機が完璧につながりました！', message: '3つの出力ピンと共通GNDの配線OK！', tip: '「実行」で青→黄→赤の切り替えを試そう！', canRun: true };
      return { severity: 'incomplete', title: '4本すべてをつなぎ切ろう', message: 'P0→赤(R)、P1→黄(Y)、P2→緑(G)、GND→共通GND を確認してね！', canRun: false };
    },
  },

  {
    id: 'mission-ext-button',
    number: 3,
    theme: 'led',
    title: '外部ボタンでLEDをオン/オフ！',
    shortTitle: '外部スイッチ',
    goal: '手元スイッチ入力でLEDを光らせよう',
    difficulty: '初級',
    rigKind: 'ext-button-led',
    description: '外部タクトスイッチ（P1入力）と外部LED（P0出力）をつなごう。ボタンを押すとLEDが連動して光るよ！',
    steps: ['外部スイッチの両足を P1 と GND につなぐ（向きなし）', 'LED(+)→P0、LED(-)→GND につなぐ', '「実行」して3Dボタン（またはパネル）を押してみよう！'],
    caution: '押しボタンスイッチには極性（＋/−）がなく、どちら向きにつないでも動きます！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'オムロン B3F-4055 12mm大型タクトスイッチ（12×12mm・秋月電子）', qty: '1個' },
      { name: '5mm LEDモジュール（Keyestudio / 5mm LED＋220Ω抵抗）', qty: '1個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '4本' },
    ],
    realSteps: ['最初だけ「端子P1のプルアップ設定(up)」を入れよう', 'ボタンをP1とGNDへ、LEDをP0(+)とGND(-)へ接続しよう', 'ボタンを押すとP1が「0」になるのでP0を「1」にして点灯！'],
    makecodeBlocks: ['最初だけ { 端子 [P1] のプル設定 [up] }', 'ずっと {', '  もし (デジタル読取 [P1] = 0) なら { デジタル出力 [P0]=1 }', '  でなければ { デジタル出力 [P0]=0 }', '}'],
    externalTerminals: [
      { id: 'sw-a', label: '外部ボタン（左足）', shortLabel: 'SW左', owner: 'ext-button', position: bbPin(-2.4, 1.95), color: '#38BDF8', polarity: 'neutral' },
      { id: 'sw-b', label: '外部ボタン（右足）', shortLabel: 'SW右', owner: 'ext-button', position: bbPin(-0.85, 1.95), color: '#64748B', polarity: 'neutral' },
      { id: 'bled-pos', label: 'LEDモジュール（＋）', shortLabel: 'LED(+)', owner: 'led', position: bbPin(1.4, 1.95), color: '#10B981', polarity: 'positive' },
      { id: 'bled-neg', label: 'LEDモジュール（−）', shortLabel: 'LED(-)', owner: 'led', position: bbPin(2.56, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p1', to: 'sw-a', color: '#38BDF8' },
      { from: 'mb-gnd', to: 'sw-b', color: '#475569' },
      { from: 'mb-p0', to: 'bled-pos', color: '#10B981' },
      { from: 'mb-gnd', to: 'bled-neg', color: '#334155' },
    ],
    validate: makeSwitchOutputValidator({
      swName: '外部スイッチ',
      outName: 'LED',
      swA: 'sw-a',
      swB: 'sw-b',
      swPin: 'mb-p1',
      outPos: 'bled-pos',
      outNeg: 'bled-neg',
      outPin: 'mb-p0',
      okTitle: '入力スイッチ＆出力LED回路が完成！',
      okMsg: '外部ボタン（P1）を押すとLED（P0）が連動して光ります！',
      okTip: '「実行」を押してからスイッチを押してみよう！',
    }),
  },

  {
    id: 'mission-parallel-leds',
    number: 4,
    theme: 'led',
    title: 'LEDを2個「並列」で明るく光らせよう',
    shortTitle: '並列 2個LED',
    goal: '1つのP0ピンから2個のLEDへ分岐！',
    difficulty: '初級',
    rigKind: 'parallel-leds',
    description: '抵抗内蔵の赤LEDと青LEDを、どちらも同じ「P0」と「GND」に並列接続しよう。1つのピンで2つのライトを同時に明るく点けられるよ！',
    steps: ['P0 → 左LED(+) と 右LED(+) の両方をつなぐ', 'GND → 左LED(-) と 右LED(-) の両方をつなぐ', '「実行」して2つのLEDが同時に明るく光るのを見よう！'],
    caution: '並列つなぎでは同じ電圧（約3V）が両方のLEDにかかるため、それぞれに保護抵抗を入れておくと両方とも均等に明るく光ります！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: '5mm 赤・青LED（OptoSupply）＋ 220Ω抵抗 ×2 ＋ 400穴ブレッドボード（BB-801 82×55mm）', qty: '各2個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '4本' },
    ],
    realSteps: ['2つのLEDそれぞれに220Ω抵抗を1本ずつ直列につけよう', '2組の＋側をまとめて P0 へ、−側をまとめて GND へ並列接続しよう', 'P0を「1」にすると2個同時点灯！（直列だと3Vでは電圧が足りず暗くなります）'],
    makecodeBlocks: ['ずっと {', '  デジタルで出力する 端子 [P0] 値 [1]  // 2個同時に明るく点灯！', '  一時停止 [1000]', '  デジタルで出力する 端子 [P0] 値 [0]', '  一時停止 [500]', '}'],
    externalTerminals: [
      { id: 'pl1-pos', label: '左・赤LED（＋）', shortLabel: '赤(+)', owner: 'led', position: bbPin(-2.48, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'pl1-neg', label: '左・赤LED（−）', shortLabel: '赤(-)', owner: 'led', position: bbPin(-1.32, 1.95), color: '#64748B', polarity: 'negative' },
      { id: 'pl2-pos', label: '右・青LED（＋）', shortLabel: '青(+)', owner: 'led', position: bbPin(1.32, 1.95), color: '#38BDF8', polarity: 'positive' },
      { id: 'pl2-neg', label: '右・青LED（−）', shortLabel: '青(-)', owner: 'led', position: bbPin(2.48, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p0', to: 'pl1-pos', color: '#EF4444' },
      { from: 'mb-gnd', to: 'pl1-neg', color: '#475569' },
      { from: 'mb-p0', to: 'pl2-pos', color: '#38BDF8' },
      { from: 'mb-gnd', to: 'pl2-neg', color: '#334155' },
    ],
    validate: (wires) => {
      const adj = buildAdjacency(wires);
      const shortErr = checkPowerShorts(adj);
      if (shortErr) return shortErr;
      if (
        (isConn(adj, 'mb-p0', 'pl1-neg') && isConn(adj, 'mb-gnd', 'pl1-pos')) ||
        (isConn(adj, 'mb-p0', 'pl2-neg') && isConn(adj, 'mb-gnd', 'pl2-pos'))
      ) {
        return { severity: 'warning', title: 'どちらかのLEDが逆向きです！', message: '赤(+)と青(+)をP0、赤(-)と青(-)をGNDにつなごう。', canRun: false, reversePolarity: true };
      }
      const l1 = isConn(adj, 'mb-p0', 'pl1-pos') && isConn(adj, 'mb-gnd', 'pl1-neg');
      const l2 = isConn(adj, 'mb-p0', 'pl2-pos') && isConn(adj, 'mb-gnd', 'pl2-neg');
      if (l1 && l2) {
        return { severity: 'ok', title: '2個の並列LED回路が完成！', message: '1つのP0ピンから2つのLEDへ均等に電気が流れます！', tip: '「実行」を押して両方同時に光らせよう！', canRun: true };
      }
      return { severity: 'incomplete', title: l1 ? '赤LED OK！青LEDも並列につなごう' : l2 ? '青LED OK！赤LEDも並列につなごう' : '2つのLEDをP0とGNDへ並列につなごう', message: 'P0→赤(+)＆青(+)、GND→赤(-)＆青(-) をつないでね！', canRun: false };
    },
  },

  {
    id: 'mission-police-leds',
    number: 5,
    theme: 'led',
    title: '交互点滅！パトカー（赤・青）LED',
    shortTitle: 'パトカー点滅',
    goal: 'P0とP1で赤・青を交互にフラッシュ！',
    difficulty: '初級',
    rigKind: 'police-leds',
    description: '赤LEDをP0、青LEDをP1の別々のピンにつないで、パトカーのサイレンみたいに赤と青を高速で交互に光らせよう！',
    steps: ['P0 → 赤LED(+)、P1 → 青LED(+) をつなぐ', '赤LED(-) と 青LED(-) をどちらも GND につなぐ', '「実行」で赤・青交互フラッシュを体感しよう！'],
    caution: '2つのLEDを別々のタイミングで光らせたいときは、P0とP1のように別々の出力ピンにつなぎます！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: '5mm 赤・青LED（OptoSupply）＋ 220Ω抵抗 ×2 ＋ 400穴ブレッドボード（82×55mm）', qty: '各2個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '4本' },
    ],
    realSteps: ['赤LED(+)を抵抗経由でP0へ、青LED(+)を抵抗経由でP1へ接続しよう', '両方の短い足（−）をGNDにつなごう', 'MakeCodeでP0とP1を0.25秒ごとに交互にON/OFFしよう！'],
    makecodeBlocks: ['ずっと {', '  デジタル出力 [P0]=1, [P1]=0; 一時停止 [250]', '  デジタル出力 [P0]=0, [P1]=1; 一時停止 [250]', '}'],
    externalTerminals: [
      { id: 'pol-r-pos', label: '赤パトランプ（＋）', shortLabel: '赤(+)', owner: 'led', position: bbPin(-2.48, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'pol-r-neg', label: '赤パトランプ（−）', shortLabel: '赤(-)', owner: 'led', position: bbPin(-1.32, 1.95), color: '#64748B', polarity: 'negative' },
      { id: 'pol-b-pos', label: '青パトランプ（＋）', shortLabel: '青(+)', owner: 'led', position: bbPin(1.32, 1.95), color: '#3B82F6', polarity: 'positive' },
      { id: 'pol-b-neg', label: '青パトランプ（−）', shortLabel: '青(-)', owner: 'led', position: bbPin(2.48, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p0', to: 'pol-r-pos', color: '#EF4444' },
      { from: 'mb-gnd', to: 'pol-r-neg', color: '#475569' },
      { from: 'mb-p1', to: 'pol-b-pos', color: '#3B82F6' },
      { from: 'mb-gnd', to: 'pol-b-neg', color: '#334155' },
    ],
    validate: (wires) => {
      const adj = buildAdjacency(wires);
      const shortErr = checkPowerShorts(adj);
      if (shortErr) return shortErr;
      if (
        (isConn(adj, 'mb-p0', 'pol-r-neg') && isConn(adj, 'mb-gnd', 'pol-r-pos')) ||
        (isConn(adj, 'mb-p1', 'pol-b-neg') && isConn(adj, 'mb-gnd', 'pol-b-pos'))
      ) {
        return { severity: 'warning', title: 'LEDの極性が逆です', message: '赤(+)→P0、青(+)→P1、マイナスはGNDへつなごう。', canRun: false, reversePolarity: true };
      }
      const rOk = isConn(adj, 'mb-p0', 'pol-r-pos') && isConn(adj, 'mb-gnd', 'pol-r-neg');
      const bOk = isConn(adj, 'mb-p1', 'pol-b-pos') && isConn(adj, 'mb-gnd', 'pol-b-neg');
      if (rOk && bOk) return { severity: 'ok', title: 'パトカー交互フラッシュ回路完成！', message: 'P0（赤）とP1（青）が独立して点滅します！', tip: '「実行」でスピード切替も試そう！', canRun: true };
      return { severity: 'incomplete', title: '赤(P0)と青(P1)を別ピンにつなごう', message: 'P0→赤(+)、P1→青(+)、GND→赤(-)＆青(-) を確認してね！', canRun: false };
    },
  },

  // =========================================================================
  // テーマB：音・カラフル表示（M6〜M10）
  // =========================================================================
  {
    id: 'mission-buzzer',
    number: 6,
    theme: 'sound-display',
    title: '外部ブザーでメロディ＆ドレミ演奏',
    shortTitle: '圧電ブザー',
    goal: 'P0の音波信号で圧電ブザーを鳴らす！',
    difficulty: '初級',
    rigKind: 'buzzer',
    description: 'micro:bitの「P0」は標準の音声出力ピン！外部パッシブ圧電ブザーをつないでメロディやドレミ鍵盤を演奏しよう。',
    steps: ['P0 → ブザー(+) をつなぐ', 'GND → ブザー(-) をつなぐ', '「実行」でメロディやドレミ鍵盤を鳴らそう！'],
    caution: '3Vに直接つなぐと一定の電気（直流）しか流れず、メロディは鳴りません。',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: '村田製作所 PKM13EPYH4000 / 23mm 圧電スピーカー（秋月電子・φ23×10mm）', qty: '1個', note: '＋側をP0へ' },
      { name: 'ワニ口クリップ', qty: '2本' },
    ],
    realSteps: ['ブザーの「＋」マーク側をP0へ、反対側をGNDへ接続しよう', 'MakeCodeの「音楽」ブロックで音を鳴らそう！'],
    makecodeBlocks: ['ボタンAが押されたとき {', '  メロディを開始する [ダダダム]', '}'],
    externalTerminals: [
      { id: 'buz-pos', label: '圧電ブザー（＋）', shortLabel: 'ブザー(+)', owner: 'buzzer', position: bbPin(-0.85, 1.95), color: '#F59E0B', polarity: 'positive' },
      { id: 'buz-neg', label: '圧電ブザー（−）', shortLabel: 'ブザー(-)', owner: 'buzzer', position: bbPin(0.85, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p0', to: 'buz-pos', color: '#F59E0B' },
      { from: 'mb-gnd', to: 'buz-neg', color: '#475569' },
    ],
    validate: (wires) => {
      const adj = buildAdjacency(wires);
      const shortErr = checkPowerShorts(adj);
      if (shortErr) return shortErr;
      if (isConn(adj, 'mb-3v', 'buz-pos') && isConn(adj, 'mb-gnd', 'buz-neg')) {
        return { severity: 'warning', title: '3Vではメロディが鳴らせません', message: 'ブザー(+)をP0につなぎ替えよう！', canRun: false };
      }
      if (isConn(adj, 'mb-p0', 'buz-neg') && isConn(adj, 'mb-gnd', 'buz-pos')) {
        return { severity: 'warning', title: 'ブザーの＋と−を合わせよう', message: 'P0→ブザー(+)、GND→ブザー(-) に整えよう！', canRun: false, reversePolarity: true };
      }
      if (isConn(adj, 'mb-p0', 'buz-pos') && isConn(adj, 'mb-gnd', 'buz-neg')) {
        return { severity: 'ok', title: 'サウンド回路バッチリ！', message: 'P0の音波信号が圧電ブザーへ届きます！', tip: '「実行」でドレミ鍵盤を弾いてみよう！', canRun: true };
      }
      return { severity: 'incomplete', title: 'ブザーの2本をつなごう', message: 'P0→ブザー(+)、GND→ブザー(-) の2本をつなごう！', canRun: false };
    },
  },

  {
    id: 'mission-doorbell',
    number: 7,
    theme: 'sound-display',
    title: '玄関「ピンポーン♪」呼び出しチャイム',
    shortTitle: '玄関チャイム',
    goal: '外部ボタン入力でチャイム音を鳴らす！',
    difficulty: '初級',
    rigKind: 'doorbell-buzzer',
    description: '外部の呼び出しボタン（P1）と外部圧電ブザー（P0）を組み合わせて、ボタンを押すと「ピンポーン♪」と鳴る玄関チャイムを作ろう！',
    steps: ['呼び出しボタンの両足を P1 と GND につなぐ', 'ブザー(+)→P0、ブザー(-)→GND につなぐ', '「実行」して呼び出しボタンを押してみよう！'],
    caution: 'ボタン入力(P1)と音声出力(P0)を組み合わせると、自分だけのインターホンや早押しクイズ機が作れます！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'オムロン B3F-4055 12mmタクトスイッチ（12×12mm・秋月電子）', qty: '1個' },
      { name: '村田製作所 PKM13EPYH4000 / 23mm 圧電スピーカー（秋月電子・φ23×10mm）', qty: '1個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '4本' },
    ],
    realSteps: ['最初だけ「端子P1のプル設定(up)」を入れよう', 'ボタンをP1・GNDへ、ブザーをP0(+)・GND(-)へ配線しよう', 'P1が「0」になったら「ミ（659Hz）→ド（523Hz）」のチャイムを鳴らそう！'],
    makecodeBlocks: ['最初だけ { 端子 [P1] のプル設定 [up] }', 'ずっと {', '  もし (デジタル読取 [P1] = 0) なら {', '    音を鳴らす [高いミ] 1/2拍', '    音を鳴らす [高いド] 1拍', '  }', '}'],
    externalTerminals: [
      { id: 'db-sw-a', label: '呼び出しボタン（左）', shortLabel: 'SW左', owner: 'ext-button', position: bbPin(-2.4, 1.95), color: '#38BDF8', polarity: 'neutral' },
      { id: 'db-sw-b', label: '呼び出しボタン（右）', shortLabel: 'SW右', owner: 'ext-button', position: bbPin(-0.85, 1.95), color: '#64748B', polarity: 'neutral' },
      { id: 'db-bz-pos', label: 'チャイムブザー（＋）', shortLabel: 'ブザー(+)', owner: 'buzzer', position: bbPin(1.32, 1.95), color: '#F59E0B', polarity: 'positive' },
      { id: 'db-bz-neg', label: 'チャイムブザー（−）', shortLabel: 'ブザー(-)', owner: 'buzzer', position: bbPin(2.56, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p1', to: 'db-sw-a', color: '#38BDF8' },
      { from: 'mb-gnd', to: 'db-sw-b', color: '#475569' },
      { from: 'mb-p0', to: 'db-bz-pos', color: '#F59E0B' },
      { from: 'mb-gnd', to: 'db-bz-neg', color: '#334155' },
    ],
    validate: makeSwitchOutputValidator({
      swName: '呼び出しボタン',
      outName: 'ブザー',
      swA: 'db-sw-a',
      swB: 'db-sw-b',
      swPin: 'mb-p1',
      outPos: 'db-bz-pos',
      outNeg: 'db-bz-neg',
      outPin: 'mb-p0',
      okTitle: '玄関チャイム回路が完成！',
      okMsg: 'ボタンを押すとP0のブザーから「ピンポーン♪」と鳴ります！',
      okTip: '「実行」を押してから呼び出しボタンを押してみよう！',
    }),
  },

  {
    id: 'mission-rgb',
    number: 8,
    theme: 'sound-display',
    title: 'フルカラーRGB LEDで光の三原色ミックス',
    shortTitle: 'フルカラーRGB',
    goal: 'R・G・Bの3色を混ぜて7色発光！',
    difficulty: '中級',
    rigKind: 'rgb-led',
    description: '赤(R)・緑(G)・青(B)の3色が入ったRGB LEDをP0/P1/P2へ配線し、光の三原色の混色をリアルタイム実験しよう！',
    steps: ['P0→R(赤)、P1→G(緑)、P2→B(青) をつなぐ', 'RGB LEDのGND → micro:bit GND をつなぐ', '「実行」してR・G・Bスイッチで色を作ろう！'],
    caution: '光は赤＋緑＋青を全部混ぜると「まっ白」になります（絵の具の混色と逆の加法混色）！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: '5mm フルカラーRGB LED（OptoSupply OSTA5131A・φ5×8.6mm）＋ 220Ω抵抗×3', qty: '1個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '4本' },
    ],
    realSteps: ['一番長い足（共通マイナス）をGNDへつなごう', 'R→P0、G→P1、B→P2 へ抵抗経由で接続しよう', '3つのON/OFFを組み合わせて7色イルミネーションを作ろう！'],
    makecodeBlocks: ['// 例：赤＋緑＝きいろ', 'デジタル出力 [P0]=1; デジタル出力 [P1]=1; デジタル出力 [P2]=0'],
    externalTerminals: [
      { id: 'rgb-r', label: 'RGB 赤(R)', shortLabel: 'R(赤)', owner: 'rgb', position: bbPin(-2.09, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'rgb-g', label: 'RGB 緑(G)', shortLabel: 'G(緑)', owner: 'rgb', position: bbPin(-0.7, 1.95), color: '#10B981', polarity: 'positive' },
      { id: 'rgb-b', label: 'RGB 青(B)', shortLabel: 'B(青)', owner: 'rgb', position: bbPin(0.7, 1.95), color: '#3B82F6', polarity: 'positive' },
      { id: 'rgb-gnd', label: 'RGB 共通GND', shortLabel: 'GND', owner: 'rgb', position: bbPin(2.25, 1.95), color: '#64748B', polarity: 'negative' },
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
      if (isConn(adj, 'mb-3v', 'rgb-gnd')) return { severity: 'danger', title: 'GNDが3Vにつながっています！', message: 'GND端子へつなぎ直そう。', canRun: false, reversePolarity: true };
      const ok = isConn(adj, 'mb-p0', 'rgb-r') && isConn(adj, 'mb-p1', 'rgb-g') && isConn(adj, 'mb-p2', 'rgb-b') && isConn(adj, 'mb-gnd', 'rgb-gnd');
      if (ok) return { severity: 'ok', title: 'フルカラーRGB回路が完成！', message: '3チャンネル独立制御の準備OK！', tip: '「実行」でR/G/B混色を試そう！', canRun: true };
      return { severity: 'incomplete', title: '4本すべてをつなぎ切ろう', message: 'P0→R、P1→G、P2→B、GND→GND を確認してね！', canRun: false };
    },
  },

  {
    id: 'mission-neopixel',
    number: 9,
    theme: 'sound-display',
    title: 'フルカラーLEDテープ（NeoPixel 5連）',
    shortTitle: 'NeoPixel 5連',
    goal: 'たった1本の信号線で5個を虹色制御！',
    difficulty: '中級',
    rigKind: 'neopixel-strip',
    description: 'アドレサブルLED（NeoPixel / WS2812B）は、信号線たった1本（P0）で何個ものLEDを別々のフルカラーに光らせられる魔法のテープLEDだよ！',
    steps: ['P0 → テープ信号入力（DIN）をつなぐ', '3V → 電源（VCC）、GND → GND をつなぐ', '「実行」で虹色ウェーブやナイトライダー点灯を楽しもう！'],
    caution: '実物でLEDの個数が多いとき（8個以上）は、明るさを低め（明るさ20〜40）に設定するとmicro:bitの3V電源でも安全に動きます！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'WS2812B 8連 NeoPixel RGB LEDスティック（CJMCU-2812-8・51×10mm）', qty: '1本', note: '矢印の向き（DIN側）に注意！' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '3本' },
    ],
    realSteps: ['MakeCodeの「拡張機能」から「neopixel」を追加しよう', 'LED基板の矢印の根元側（DIN）をP0、5V/VCCを3V、GNDをGNDにつなごう', '明るさを30くらいに下げて「レインボーを表示」ブロックを動かそう！'],
    makecodeBlocks: ['最初だけ {', '  strip = NeoPixel 端子 [P0] LED数 [5] (RGB)', '  strip の明るさを [30] にする', '  strip を虹色にする (1〜360)', '}', 'ずっと { strip を1つずらす; strip を表示; 一時停止 [120] }'],
    externalTerminals: [
      { id: 'np-din', label: 'NeoPixel 信号入力（DIN）', shortLabel: 'DIN', owner: 'neopixel', position: bbPin(-1.71, 1.95), color: '#10B981', polarity: 'signal' },
      { id: 'np-vcc', label: 'NeoPixel 電源（VCC）', shortLabel: 'VCC', owner: 'neopixel', position: bbPin(0, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'np-gnd', label: 'NeoPixel GND', shortLabel: 'GND', owner: 'neopixel', position: bbPin(1.71, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p0', to: 'np-din', color: '#10B981' },
      { from: 'mb-3v', to: 'np-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'np-gnd', color: '#475569' },
    ],
    validate: make3PinValidator({
      sigId: 'np-din',
      vccId: 'np-vcc',
      gndId: 'np-gnd',
      expectedPin: 'mb-p0',
      name: 'NeoPixelテープLED',
      okTitle: 'NeoPixel 5連LED配線完了！',
      okMsg: '信号1本（P0）で5個のフルカラーLEDを自在に操れます！',
      okTip: '「実行」を押して虹色パターンを切り替えてみよう！',
    }),
  },

  {
    id: 'mission-led-bar',
    number: 10,
    theme: 'sound-display',
    title: '3段階LEDレベルメーター（残量計）',
    shortTitle: 'LEDレベル計',
    goal: '数値の大きさを3段階の光で可視化！',
    difficulty: '中級',
    rigKind: 'led-bar-meter',
    description: 'P0（Lv1 緑）・P1（Lv2 黄）・P2（Lv3 赤）と共通GNDをつなぎ、音量や電池残量を段階的に光らせるレベルメーターを作ろう！',
    steps: ['P0→Lv1(緑)、P1→Lv2(黄)、P2→Lv3(赤) をつなぐ', 'バーモジュールのGND → micro:bit GND をつなぐ', '「実行」してレベルスライダーを上げ下げしよう！'],
    caution: '数字だけでなく「光の高さ」で示すと、遠くからでも一目で大きさや危険度が伝わります！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: '5mm 緑・黄・赤LED（OptoSupply）＋ 220Ω抵抗×3 ＋ 400穴ブレッドボード（82×55mm）', qty: '1セット' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '4本' },
    ],
    realSteps: ['緑・黄・赤の3つのLEDを縦1列に並べて配置しよう', 'それぞれの長い足を抵抗経由で P0(緑)・P1(黄)・P2(赤) へ接続しよう', '短い足3本をまとめてGNDへつなげば3段階メーター完成！'],
    makecodeBlocks: ['ずっと {', '  デジタル出力 [P0] = (レベル >= 1 ? 1 : 0)', '  デジタル出力 [P1] = (レベル >= 2 ? 1 : 0)', '  デジタル出力 [P2] = (レベル >= 3 ? 1 : 0)', '}'],
    externalTerminals: [
      { id: 'bar-1', label: 'Lv1 緑LED', shortLabel: 'Lv1緑', owner: 'led', position: bbPin(-2.09, 1.95), color: '#10B981', polarity: 'positive' },
      { id: 'bar-2', label: 'Lv2 黄LED', shortLabel: 'Lv2黄', owner: 'led', position: bbPin(-0.7, 1.95), color: '#FACC15', polarity: 'positive' },
      { id: 'bar-3', label: 'Lv3 赤LED', shortLabel: 'Lv3赤', owner: 'led', position: bbPin(0.7, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'bar-gnd', label: 'メーター共通GND', shortLabel: '共通GND', owner: 'led', position: bbPin(2.25, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p0', to: 'bar-1', color: '#10B981' },
      { from: 'mb-p1', to: 'bar-2', color: '#FACC15' },
      { from: 'mb-p2', to: 'bar-3', color: '#EF4444' },
      { from: 'mb-gnd', to: 'bar-gnd', color: '#475569' },
    ],
    validate: (wires) => {
      const adj = buildAdjacency(wires);
      const shortErr = checkPowerShorts(adj);
      if (shortErr) return shortErr;
      if (isConn(adj, 'mb-3v', 'bar-gnd')) return { severity: 'danger', title: '共通GNDが3Vにつながっています！', message: 'GNDにつなぎ直そう。', canRun: false, reversePolarity: true };
      const ok = isConn(adj, 'mb-p0', 'bar-1') && isConn(adj, 'mb-p1', 'bar-2') && isConn(adj, 'mb-p2', 'bar-3') && isConn(adj, 'mb-gnd', 'bar-gnd');
      if (ok) return { severity: 'ok', title: '3段階LEDレベルメーター完成！', message: '値の大きさに応じて下から順番にLEDが点灯します！', tip: '「実行」を押してレベルを0〜100%で動かしてみよう！', canRun: true };
      return { severity: 'incomplete', title: '4本すべてをつなごう', message: 'P0→Lv1緑、P1→Lv2黄、P2→Lv3赤、GND→共通GND を確認してね！', canRun: false };
    },
  },

  // =========================================================================
  // テーマC：モーター・動き（M11〜M15）
  // =========================================================================
  {
    id: 'mission-servo',
    number: 11,
    theme: 'motor',
    title: 'マイクロサーボモーターを動かそう',
    shortTitle: 'サーボモーター',
    goal: '3本の線をつないで角度0°〜180°を操作！',
    difficulty: '中級',
    rigKind: 'servo',
    description: '角度をピタッと動かせるマイクロサーボモーター（SG90型）を配線しよう。信号（黄）・電源（赤）・GND（茶）の3本を正しくつなぐのがポイント！',
    steps: ['P1 → サーボ信号（黄 SIG）をつなぐ', '3V → サーボ電源（赤 VCC）をつなぐ', 'GND → サーボGND（茶 GND）をつないで「実行」！'],
    caution: '赤（＋電源）と茶（GND）を逆につなぐと、モーター内部の制御基板がこわれてしまいます。',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'TowerPro SG90 マイクロサーボモーター（22.5×11.8×22.7mm・秋月/Amazon）', qty: '1個' },
      { name: 'ワニ口クリップ＋オスピンジャンパー線', qty: '3本' },
    ],
    realSteps: ['橙/黄→P1、赤→3V、茶/黒→GND を色を見ながら確認してつなごう', 'MakeCode「入出力端子→サーボ出力 P1 角度」で0°〜180°を動かそう！'],
    makecodeBlocks: ['ボタンAが押されたとき { サーボ出力 [P1] 角度 [0] }', 'ボタンBが押されたとき { サーボ出力 [P1] 角度 [180] }'],
    externalTerminals: [
      { id: 'servo-sig', label: 'サーボ 信号（黄 SIG）', shortLabel: 'SIG(黄)', owner: 'servo', position: bbPin(-1.32, 1.95), color: '#FACC15', polarity: 'signal' },
      { id: 'servo-vcc', label: 'サーボ 電源（赤 +3V）', shortLabel: 'VCC(赤)', owner: 'servo', position: bbPin(0, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'servo-gnd', label: 'サーボ GND（茶 −）', shortLabel: 'GND(茶)', owner: 'servo', position: bbPin(1.32, 1.95), color: '#78350F', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p1', to: 'servo-sig', color: '#FACC15' },
      { from: 'mb-3v', to: 'servo-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'servo-gnd', color: '#475569' },
    ],
    validate: make3PinValidator({
      sigId: 'servo-sig',
      vccId: 'servo-vcc',
      gndId: 'servo-gnd',
      expectedPin: 'mb-p1',
      name: 'サーボモーター',
      okTitle: 'サーボモーター配線完了！',
      okMsg: 'PWM信号（P1）と3V電源・GNDが正しく接続されました！',
      okTip: '「実行」でスイングや角度スライダーを試そう！',
    }),
  },

  {
    id: 'mission-servo-gate',
    number: 12,
    theme: 'motor',
    title: '自動踏切！遮断機サーボ＋警報LED',
    shortTitle: '踏切・遮断機',
    goal: 'サーボと赤警報ランプを連動制御！',
    difficulty: 'チャレンジ',
    rigKind: 'servo-gate',
    description: 'しましま遮断機を付けたサーボモーター（P1）と赤色の踏切警報LED（P0）を同時に配線し、列車接近時に遮断機を下げてランプを点滅させよう！',
    steps: ['サーボ：P1→SIG、3V→VCC、GND→GND', '警報LED：P0→警報(+)、GND→警報(-)', '「実行」して「遮断機を下ろす／上げる」を切り替えてみよう！'],
    caution: 'モーターとLEDを同時駆動するときも、GNDは同じ端子に共通接続（コモンGND）できます！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'TowerPro SG90 サーボ（22.5×11.8×22.7mm）＋ ストライプ遮断機バー', qty: '1セット' },
      { name: '赤色LED ＋ 220Ω抵抗', qty: '1セット' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '5本' },
    ],
    realSteps: ['サーボホーンに黄黒の紙ストローをテープで貼ると本格踏切になるよ！', 'サーボ(P1/3V/GND)と赤LED(P0/GND)を配線しよう', 'ボタンAで「警報ON＆0°（閉）」、ボタンBで「警報OFF＆90°（開）」にしよう！'],
    makecodeBlocks: ['ボタンAが押されたとき {', '  サーボ出力 [P1] 角度 [0]   // 遮断機を下ろす', '  デジタル出力 [P0] 値 [1]   // 赤警報ランプON', '}', 'ボタンBが押されたとき {', '  サーボ出力 [P1] 角度 [90]  // 遮断機を上げる', '  デジタル出力 [P0] 値 [0]   // 警報OFF', '}'],
    externalTerminals: [
      { id: 'sg-sig', label: '遮断機サーボ SIG', shortLabel: 'サーボSIG', owner: 'servo', position: bbPin(-2.87, 1.95), color: '#FACC15', polarity: 'signal' },
      { id: 'sg-vcc', label: '遮断機サーボ VCC', shortLabel: 'サーボ3V', owner: 'servo', position: bbPin(-1.78, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'sg-gnd', label: '遮断機サーボ GND', shortLabel: 'サーボGND', owner: 'servo', position: bbPin(-0.7, 1.95), color: '#64748B', polarity: 'negative' },
      { id: 'sg-led-pos', label: '踏切警報LED（＋）', shortLabel: '警報(+)', owner: 'led', position: bbPin(1.47, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'sg-led-neg', label: '踏切警報LED（−）', shortLabel: '警報(-)', owner: 'led', position: bbPin(2.56, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p1', to: 'sg-sig', color: '#FACC15' },
      { from: 'mb-3v', to: 'sg-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'sg-gnd', color: '#475569' },
      { from: 'mb-p0', to: 'sg-led-pos', color: '#EF4444' },
      { from: 'mb-gnd', to: 'sg-led-neg', color: '#334155' },
    ],
    validate: makeSensorActuatorValidator({
      sensorName: '遮断機サーボ',
      actuatorName: '警報LED',
      sSig: 'sg-sig',
      sVcc: 'sg-vcc',
      sGnd: 'sg-gnd',
      sPin: 'mb-p1',
      aPos: 'sg-led-pos',
      aNeg: 'sg-led-neg',
      aPin: 'mb-p0',
      okTitle: '自動踏切システムが完成！',
      okMsg: '遮断機サーボ（P1）と赤警報LED（P0）が連動します！',
      okTip: '「実行」を押して遮断機の開閉を切り替えてみよう！',
    }),
  },

  {
    id: 'mission-dc-fan',
    number: 13,
    theme: 'motor',
    title: 'ミニ扇風機（DCファン速度制御）',
    shortTitle: 'ミニ扇風機',
    goal: 'PWM信号でプロペラの風量を変えよう！',
    difficulty: '中級',
    rigKind: 'dc-fan',
    description: 'トランジスタ駆動回路を内蔵したミニDCファンモジュールを配線しよう。P0のアナログ出力（PWM）で羽根の回転スピードを弱・中・強に変えられるよ！',
    steps: ['P0 → ファン制御信号（SIG）をつなぐ', '3V → 電源（VCC）、GND → GND をつなぐ', '「実行」して風量スライダーで回転速度を変えてみよう！'],
    caution: 'DCモーター単体をP0に直結すると過電流で壊れます。必ずトランジスタ／ドライバ内蔵のファンモジュールを使おう！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'マブチ FA-130RA DCモーター（25×20×15mm）＋ φ55mmプロペラ ＋ L9110Sドライバ', qty: '1個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '3本' },
    ],
    realSteps: ['ファンモジュールのSIG→P0、VCC→3V、GND→GND へ接続しよう', 'MakeCode「アナログで出力する P0 値(0〜1023)」で風量を調整しよう！'],
    makecodeBlocks: ['ボタンAが押されたとき { アナログ出力 [P0] 値 [400]  // 弱風 }', 'ボタンBが押されたとき { アナログ出力 [P0] 値 [1023] // 強風 }'],
    externalTerminals: [
      { id: 'fan-sig', label: 'ファン 制御信号（SIG）', shortLabel: 'SIG', owner: 'fan', position: bbPin(-1.55, 1.95), color: '#38BDF8', polarity: 'signal' },
      { id: 'fan-vcc', label: 'ファン 電源（VCC）', shortLabel: 'VCC', owner: 'fan', position: bbPin(0, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'fan-gnd', label: 'ファン GND', shortLabel: 'GND', owner: 'fan', position: bbPin(1.55, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p0', to: 'fan-sig', color: '#38BDF8' },
      { from: 'mb-3v', to: 'fan-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'fan-gnd', color: '#475569' },
    ],
    validate: make3PinValidator({
      sigId: 'fan-sig',
      vccId: 'fan-vcc',
      gndId: 'fan-gnd',
      expectedPin: 'mb-p0',
      name: 'DCファンモジュール',
      okTitle: 'ミニ扇風機回路が完成！',
      okMsg: 'P0のPWM信号でプロペラ速度を滑らかに調整できます！',
      okTip: '「実行」を押して風量スライダーを上げてみよう！',
    }),
  },

  {
    id: 'mission-vibration',
    number: 14,
    theme: 'motor',
    title: 'ブルブル振動！バイブレーション通知機',
    shortTitle: '振動モーター',
    goal: 'スマホのような無音バイブ通知を作る！',
    difficulty: '中級',
    rigKind: 'vibration-motor',
    description: 'スマホの中に入っているのと同じ「コイン型振動モーターモジュール」を配線しよう。音を出さずに手元へ合図を伝えられるよ！',
    steps: ['P0 → バイブ信号（SIG）をつなぐ', '3V → VCC、GND → GND をつなぐ', '「実行」してバイブON/OFFテストをしてみよう！'],
    caution: '耳の不自由な人や静かな図書館でも使える「ユニバーサルデザイン教材」に大活躍するパーツです！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: '1027 コイン型振動モーター（φ10×2.7mm・秋月電子）＋ 3.3V駆動モジュール', qty: '1個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '3本' },
    ],
    realSteps: ['SIG→P0、VCC→3V、GND→GND の3本をつなごう', 'タイマー終了時や無線メッセージ受信時にP0を0.5秒ONにしてブルッと通知しよう！'],
    makecodeBlocks: ['ボタンAが押されたとき {', '  デジタル出力 [P0] 値 [1] // ブルブルON', '  一時停止 [400]', '  デジタル出力 [P0] 値 [0]', '}'],
    externalTerminals: [
      { id: 'vib-sig', label: 'バイブ 制御信号（SIG）', shortLabel: 'SIG', owner: 'vib', position: bbPin(-1.55, 1.95), color: '#F59E0B', polarity: 'signal' },
      { id: 'vib-vcc', label: 'バイブ 電源（VCC）', shortLabel: 'VCC', owner: 'vib', position: bbPin(0, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'vib-gnd', label: 'バイブ GND', shortLabel: 'GND', owner: 'vib', position: bbPin(1.55, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p0', to: 'vib-sig', color: '#F59E0B' },
      { from: 'mb-3v', to: 'vib-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'vib-gnd', color: '#475569' },
    ],
    validate: make3PinValidator({
      sigId: 'vib-sig',
      vccId: 'vib-vcc',
      gndId: 'vib-gnd',
      expectedPin: 'mb-p0',
      name: '振動モーターモジュール',
      okTitle: 'バイブレーション通知回路が完成！',
      okMsg: 'P0がONになるとコイン型モーターがブルブル振動します！',
      okTip: '「実行」を押して振動テストスイッチを切り替えよう！',
    }),
  },

  {
    id: 'mission-dual-servo',
    number: 15,
    theme: 'motor',
    title: '2軸首ふりロボット（パン＆チルト）',
    shortTitle: '2軸サーボロボ',
    goal: '2台のサーボで左右・上下に首をふる！',
    difficulty: 'チャレンジ',
    rigKind: 'dual-servo',
    description: '左右の首ふり（パン＝P1）と上下のうなずき（チルト＝P2）の2台のサーボを共通電源（3V/GND）でつなぎ、2軸ロボットヘッドを操縦しよう！',
    steps: ['P1 → 左右サーボ(PAN)、P2 → 上下サーボ(TILT)', '3V → 共通VCC、GND → 共通GND をつなぐ', '「実行」して2本のスライダーで上下左右に動かそう！'],
    caution: '実物でサーボを2台以上同時に動かすときは、micro:bit本体ではなくサーボ拡張ボード（外部電池）から電源を取ると安定します！',
    realParts: [
      { name: 'micro:bit V2 + サーボ対応拡張ボード', qty: '1セット' },
      { name: 'TowerPro SG90 マイクロサーボモーター（22.5×11.8×22.7mm）', qty: '2個' },
      { name: 'パン・チルト用ブラケット（または厚紙工作）', qty: '1組' },
    ],
    realSteps: ['下のサーボ（左右）をP1、上のサーボ（上下）をP2に接続しよう', '電源3V〜5VとGNDを2台で共有しよう', '傾きセンサー（加速度X/Y）と連動させると手首の動きでロボットが首をふるよ！'],
    makecodeBlocks: ['ずっと {', '  サーボ出力 [P1] 角度 [左右かくど]', '  サーボ出力 [P2] 角度 [上下かくど]', '}'],
    externalTerminals: [
      { id: 'ds-pan', label: '左右サーボ信号（PAN）', shortLabel: '左右P1', owner: 'servo', position: bbPin(-2.17, 1.95), color: '#FACC15', polarity: 'signal' },
      { id: 'ds-tilt', label: '上下サーボ信号（TILT）', shortLabel: '上下P2', owner: 'servo', position: bbPin(-0.7, 1.95), color: '#38BDF8', polarity: 'signal' },
      { id: 'ds-vcc', label: '2軸共通 電源（VCC）', shortLabel: '共通3V', owner: 'servo', position: bbPin(0.85, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'ds-gnd', label: '2軸共通 GND', shortLabel: '共通GND', owner: 'servo', position: bbPin(2.25, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p1', to: 'ds-pan', color: '#FACC15' },
      { from: 'mb-p2', to: 'ds-tilt', color: '#38BDF8' },
      { from: 'mb-3v', to: 'ds-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'ds-gnd', color: '#475569' },
    ],
    validate: (wires) => {
      const adj = buildAdjacency(wires);
      const shortErr = checkPowerShorts(adj);
      if (shortErr) return shortErr;
      if (isConn(adj, 'mb-3v', 'ds-gnd') || isConn(adj, 'mb-gnd', 'ds-vcc')) {
        return { severity: 'danger', title: '共通電源の＋と−が逆です！', message: '共通3Vは3Vへ、共通GNDはGNDへつなぎ直そう。', canRun: false, reversePolarity: true };
      }
      const ok = isConn(adj, 'mb-p1', 'ds-pan') && isConn(adj, 'mb-p2', 'ds-tilt') && isConn(adj, 'mb-3v', 'ds-vcc') && isConn(adj, 'mb-gnd', 'ds-gnd');
      if (ok) return { severity: 'ok', title: '2軸ロボットヘッド配線完了！', message: '左右（P1）と上下（P2）を独立して動かせます！', tip: '「実行」で2つの角度スライダーを操作しよう！', canRun: true };
      return { severity: 'incomplete', title: '4本すべてをつなぎ切ろう', message: 'P1→左右、P2→上下、3V→共通3V、GND→共通GND を確認してね！', canRun: false };
    },
  },

  // =========================================================================
  // テーマD：アナログ計測センサー（M16〜M20）
  // =========================================================================
  {
    id: 'mission-light-led',
    number: 16,
    theme: 'analog',
    title: '暗くなったら自動ライト（光センサー）',
    shortTitle: '光センサー街灯',
    goal: '光センサーとLEDを両方つなごう',
    difficulty: '中級',
    rigKind: 'light-auto-led',
    description: '光センサー（P2）で部屋の明るさを読み取り、暗くなったら外部LED（P0）を自動点灯させるスマート街灯を作ろう！',
    steps: ['光センサー：P2→光SIG、3V→光VCC、GND→光GND', 'LEDモジュール：P0→LED(+)、GND→LED(-)', '「実行」して明るさスライダーを暗くしてみよう！'],
    caution: '複数パーツを動かすとき、GNDは同じ端子に共通接続（コモンGND）できます！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'KY-018 GL5528 CdS光センサーモジュール（18×15mm・Amazon/秋月）', qty: '1個' },
      { name: '5mm LEDモジュール（Keyestudio / 5mm LED＋220Ω抵抗）', qty: '1個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '5本' },
    ],
    realSteps: ['光センサーをP2/3V/GND、LEDをP0/GNDへ接続しよう', 'しきい値（例：500）未満のときにP0をONにすれば完成！'],
    makecodeBlocks: ['ずっと {', '  もし (アナログ読取 [P2] < 500) なら { デジタル出力 [P0]=1 }', '  でなければ { デジタル出力 [P0]=0 }', '}'],
    externalTerminals: [
      { id: 'ls-sig', label: '光センサー 信号（SIG）', shortLabel: '光SIG', owner: 'light-sensor', position: bbPin(-2.87, 1.95), color: '#38BDF8', polarity: 'signal' },
      { id: 'ls-vcc', label: '光センサー 電源（VCC）', shortLabel: '光VCC', owner: 'light-sensor', position: bbPin(-1.78, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'ls-gnd', label: '光センサー GND', shortLabel: '光GND', owner: 'light-sensor', position: bbPin(-0.7, 1.95), color: '#64748B', polarity: 'negative' },
      { id: 'mled-pos', label: 'LEDモジュール（＋）', shortLabel: 'LED(+)', owner: 'led', position: bbPin(1.47, 1.95), color: '#10B981', polarity: 'positive' },
      { id: 'mled-neg', label: 'LEDモジュール（−）', shortLabel: 'LED(-)', owner: 'led', position: bbPin(2.56, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p2', to: 'ls-sig', color: '#38BDF8' },
      { from: 'mb-3v', to: 'ls-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'ls-gnd', color: '#475569' },
      { from: 'mb-p0', to: 'mled-pos', color: '#10B981' },
      { from: 'mb-gnd', to: 'mled-neg', color: '#334155' },
    ],
    validate: makeSensorActuatorValidator({
      sensorName: '光センサー',
      actuatorName: 'LED',
      sSig: 'ls-sig',
      sVcc: 'ls-vcc',
      sGnd: 'ls-gnd',
      sPin: 'mb-p2',
      aPos: 'mled-pos',
      aNeg: 'mled-neg',
      aPin: 'mb-p0',
      okTitle: 'スマート自動ライト回路が完成！',
      okMsg: '光センサー（P2）とLED（P0）が連動します！',
      okTip: '「実行」で部屋の明るさスライダーを動かそう！',
    }),
  },

  {
    id: 'mission-pot-dimmer',
    number: 17,
    theme: 'analog',
    title: 'つまみ（可変抵抗）でLEDを無段階調光！',
    shortTitle: 'ダイヤル調光',
    goal: '回転ボリュームでPWM調光を体験！',
    difficulty: '中級',
    rigKind: 'pot-dimmer',
    description: '回転可変抵抗（P2）の値を読み取り、P0からのPWMアナログ出力でLEDの明るさを0%〜100%滑らかに調整しよう！',
    steps: ['ボリューム：3V→つまみ3V、P2→つまみSIG、GND→つまみGND', '調光LED：P0→LED(+)、GND→LED(-)', '「実行」してダイヤルスライダーを回してみよう！'],
    caution: '可変抵抗の両端に3VとGNDをつなぐと、真ん中の足（SIG）から 0V〜3V の変化する電圧が取り出せます！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: '秋月電子 RK09K / WH148 ロータリーボリューム 10kΩ Bカーブ（φ17mm）', qty: '1個' },
      { name: 'LEDモジュール（またはLED＋220Ω抵抗）', qty: '1個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '5本' },
    ],
    realSteps: ['可変抵抗の左右を3VとGND、中央の足をP2へつなごう', 'LEDをP0(+)とGND(-)につなぎ、P2のアナログ読取値をP0へそのままアナログ出力しよう！'],
    makecodeBlocks: ['ずっと {', '  アナログ出力 [P0] 値 (アナログ読取 [P2])', '}'],
    externalTerminals: [
      { id: 'pot-vcc', label: '可変抵抗 3V', shortLabel: 'つまみ3V', owner: 'pot', position: bbPin(-2.87, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'pot-sig', label: '可変抵抗 中央SIG', shortLabel: 'つまみSIG', owner: 'pot', position: bbPin(-1.78, 1.95), color: '#FACC15', polarity: 'signal' },
      { id: 'pot-gnd', label: '可変抵抗 GND', shortLabel: 'つまみGND', owner: 'pot', position: bbPin(-0.7, 1.95), color: '#64748B', polarity: 'negative' },
      { id: 'dled-pos', label: '調光LED（＋）', shortLabel: 'LED(+)', owner: 'led', position: bbPin(1.47, 1.95), color: '#38BDF8', polarity: 'positive' },
      { id: 'dled-neg', label: '調光LED（−）', shortLabel: 'LED(-)', owner: 'led', position: bbPin(2.56, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-3v', to: 'pot-vcc', color: '#EF4444' },
      { from: 'mb-p2', to: 'pot-sig', color: '#FACC15' },
      { from: 'mb-gnd', to: 'pot-gnd', color: '#475569' },
      { from: 'mb-p0', to: 'dled-pos', color: '#38BDF8' },
      { from: 'mb-gnd', to: 'dled-neg', color: '#334155' },
    ],
    validate: makeSensorActuatorValidator({
      sensorName: '可変抵抗',
      actuatorName: '調光LED',
      sSig: 'pot-sig',
      sVcc: 'pot-vcc',
      sGnd: 'pot-gnd',
      sPin: 'mb-p2',
      aPos: 'dled-pos',
      aNeg: 'dled-neg',
      aPin: 'mb-p0',
      okTitle: 'PWMダイヤル調光回路が完成！',
      okMsg: 'つまみの角度に合わせてLEDの明るさが無段階に変わります！',
      okTip: '「実行」でダイヤルスライダーを回してみよう！',
      reversibleSensorPower: true,
    }),
  },

  {
    id: 'mission-pot-servo',
    number: 18,
    theme: 'analog',
    title: 'ダイヤルつまみでサーボを直接操縦！',
    shortTitle: 'つまみ操縦ロボ',
    goal: '可変抵抗の角度をサーボへリアルタイム連動！',
    difficulty: 'チャレンジ',
    rigKind: 'pot-servo',
    description: '可変抵抗（P2）の回転角を0°〜180°に変換し、SG90サーボモーター（P1）へそのまま伝える「ロボットアーム操縦コントローラー」を作ろう！',
    steps: ['可変抵抗：3V→つまみ3V、P2→つまみSIG、GND→つまみGND', 'サーボ：P1→サーボSIG、3V→サーボ3V、GND→サーボGND', '「実行」してつまみを回すとサーボがぴったり追従するよ！'],
    caution: '0〜1023のアナログ値を「範囲を変換（map）」ブロックで0°〜180°に写すのはロボット制御の王道テクニックです！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: '秋月電子 RK09K / WH148 ロータリーボリューム 10kΩ Bカーブ（φ17mm）', qty: '1個' },
      { name: 'TowerPro SG90 マイクロサーボモーター（22.5×11.8×22.7mm）', qty: '1個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '6本' },
    ],
    realSteps: ['可変抵抗とサーボの3V同士・GND同士をそれぞれmicro:bitの3VとGNDへ共有接続しよう', '可変抵抗の中央→P2、サーボ信号→P1 につなごう', 'MakeCodeの「計算→範囲変換」で0〜1023を0〜180へ変換してサーボへ出力！'],
    makecodeBlocks: ['ずっと {', '  角度 = 範囲変換(アナログ読取[P2], 0〜1023 → 0〜180)', '  サーボ出力 [P1] 角度 [角度]', '}'],
    externalTerminals: [
      { id: 'ps-pvcc', label: 'つまみ 3V', shortLabel: 'つまみ3V', owner: 'pot', position: bbPin(-3.18, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'ps-psig', label: 'つまみ SIG', shortLabel: 'つまみSIG', owner: 'pot', position: bbPin(-2.09, 1.95), color: '#FACC15', polarity: 'signal' },
      { id: 'ps-pgnd', label: 'つまみ GND', shortLabel: 'つまみGND', owner: 'pot', position: bbPin(-1.01, 1.95), color: '#64748B', polarity: 'negative' },
      { id: 'ps-ssig', label: 'サーボ SIG', shortLabel: 'サーボSIG', owner: 'servo', position: bbPin(1.01, 1.95), color: '#38BDF8', polarity: 'signal' },
      { id: 'ps-svcc', label: 'サーボ 3V', shortLabel: 'サーボ3V', owner: 'servo', position: bbPin(2.09, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'ps-sgnd', label: 'サーボ GND', shortLabel: 'サーボGND', owner: 'servo', position: bbPin(3.18, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-3v', to: 'ps-pvcc', color: '#EF4444' },
      { from: 'mb-p2', to: 'ps-psig', color: '#FACC15' },
      { from: 'mb-gnd', to: 'ps-pgnd', color: '#475569' },
      { from: 'mb-p1', to: 'ps-ssig', color: '#38BDF8' },
      { from: 'mb-3v', to: 'ps-svcc', color: '#F87171' },
      { from: 'mb-gnd', to: 'ps-sgnd', color: '#334155' },
    ],
    validate: makeSensorServoValidator({
      sensorName: '可変抵抗',
      sSig: 'ps-psig',
      sVcc: 'ps-pvcc',
      sGnd: 'ps-pgnd',
      sPin: 'mb-p2',
      svSig: 'ps-ssig',
      svVcc: 'ps-svcc',
      svGnd: 'ps-sgnd',
      svPin: 'mb-p1',
      okTitle: 'ロボットアーム操縦回路が完成！',
      okMsg: 'つまみ（P2）とサーボ（P1）がリアルタイム連動します！',
      okTip: '「実行」でつまみスライダーを動かしてみよう！',
      reversibleSensorPower: true,
    }),
  },

  {
    id: 'mission-temp-alarm',
    number: 19,
    theme: 'analog',
    title: '外部温度センサー（TMP36）熱中症アラーム',
    shortTitle: '温度アラーム',
    goal: '30℃以上で警告ランプが光る温度計！',
    difficulty: '中級',
    rigKind: 'temp-alarm',
    description: 'micro:bit内蔵CPUより外気温を正確に測れるアナログ温度センサー「TMP36」（P2）と警告LED（P0）をつなぎ、30℃以上で熱中症警告を出そう！',
    steps: ['TMP36：3V→温度VCC、P2→温度OUT、GND→温度GND', '警告LED：P0→警告(+)、GND→警告(-)', '「実行」して気温スライダーを30℃以上に上げてみよう！'],
    caution: 'TMP36は平らな面を正面に見たとき「左=VCC、中=OUT、右=GND」です。逆につなぐと非常に熱くなるので要注意！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'Analog Devices TMP36GT9Z アナログ温度センサー（TO-92 4.6×4.6mm・秋月電子）', qty: '1個', note: '平らな面を手前に見て 左3V・中OUT・右GND' },
      { name: '赤色警告LEDモジュール', qty: '1個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '5本' },
    ],
    realSteps: ['TMP36の向きを確認して 左=3V、中=P2、右=GND に接続しよう', '計算式「温度(℃) = (アナログ値×3300÷1023 - 500) ÷ 10」で正確な気温になるよ！', '30℃以上のときP0をONにして赤ランプで注意喚起しよう！'],
    makecodeBlocks: ['ずっと {', '  ミリボルト = アナログ読取[P2] * 3300 / 1023', '  気温 = (ミリボルト - 500) / 10', '  もし (気温 >= 30) なら { デジタル出力 [P0]=1 }', '  でなければ { デジタル出力 [P0]=0 }', '}'],
    externalTerminals: [
      { id: 'tmp-vcc', label: 'TMP36 電源（左 +3V）', shortLabel: '温度3V', owner: 'temp', position: bbPin(-2.87, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'tmp-out', label: 'TMP36 出力（中 OUT）', shortLabel: '温度OUT', owner: 'temp', position: bbPin(-1.78, 1.95), color: '#F59E0B', polarity: 'signal' },
      { id: 'tmp-gnd', label: 'TMP36 GND（右）', shortLabel: '温度GND', owner: 'temp', position: bbPin(-0.7, 1.95), color: '#64748B', polarity: 'negative' },
      { id: 'tled-pos', label: '警告LED（＋）', shortLabel: '警告(+)', owner: 'led', position: bbPin(1.47, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'tled-neg', label: '警告LED（−）', shortLabel: '警告(-)', owner: 'led', position: bbPin(2.56, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-3v', to: 'tmp-vcc', color: '#EF4444' },
      { from: 'mb-p2', to: 'tmp-out', color: '#F59E0B' },
      { from: 'mb-gnd', to: 'tmp-gnd', color: '#475569' },
      { from: 'mb-p0', to: 'tled-pos', color: '#EF4444' },
      { from: 'mb-gnd', to: 'tled-neg', color: '#334155' },
    ],
    validate: makeSensorActuatorValidator({
      sensorName: '温度センサー(TMP36)',
      actuatorName: '警告LED',
      sSig: 'tmp-out',
      sVcc: 'tmp-vcc',
      sGnd: 'tmp-gnd',
      sPin: 'mb-p2',
      aPos: 'tled-pos',
      aNeg: 'tled-neg',
      aPin: 'mb-p0',
      okTitle: '熱中症アラーム温度計が完成！',
      okMsg: 'TMP36（P2）が30℃以上を検知すると警告LED（P0）が光ります！',
      okTip: '「実行」で気温スライダーを30℃以上に上げてみよう！',
    }),
  },

  {
    id: 'mission-sound-sensor',
    number: 20,
    theme: 'analog',
    title: '外部音センサーで拍手スイッチライト！',
    shortTitle: '音センサーLED',
    goal: '大きな音や拍手に反応してライト点灯！',
    difficulty: '中級',
    rigKind: 'sound-sensor-led',
    description: '外部の高感度マイクモジュール（P2）とLED（P0）を配線しよう。離れた場所の拍手や声を検知してライトをパッと点けられるよ！',
    steps: ['音センサー：P2→音SIG、3V→音VCC、GND→音GND', 'LEDモジュール：P0→LED(+)、GND→LED(-)', '「実行」して音量スライダーを60%以上にしてみよう！'],
    caution: '外部音センサーは基板上の青いネジ（感度ボリューム）を回して、反応する音の大きさを微調整できます！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'KY-037 / MAX4466 マイクアンプモジュール（36×15mm・Amazon/秋月）', qty: '1個' },
      { name: '5mm LEDモジュール（Keyestudio / 5mm LED＋220Ω抵抗）', qty: '1個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '5本' },
    ],
    realSteps: ['音センサーのAO（アナログ出力）→P2、VCC→3V、GND→GND へ接続しよう', 'LEDをP0(+)とGND(-)につなぎ、しきい値（例：600）超えでLEDを点灯！'],
    makecodeBlocks: ['ずっと {', '  もし (アナログ読取 [P2] > 600) なら { デジタル出力 [P0]=1 }', '  でなければ { デジタル出力 [P0]=0 }', '}'],
    externalTerminals: [
      { id: 'snd-sig', label: '音センサー 信号（SIG）', shortLabel: '音SIG', owner: 'sound', position: bbPin(-2.87, 1.95), color: '#F59E0B', polarity: 'signal' },
      { id: 'snd-vcc', label: '音センサー 電源（VCC）', shortLabel: '音VCC', owner: 'sound', position: bbPin(-1.78, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'snd-gnd', label: '音センサー GND', shortLabel: '音GND', owner: 'sound', position: bbPin(-0.7, 1.95), color: '#64748B', polarity: 'negative' },
      { id: 'sled-pos', label: 'LEDモジュール（＋）', shortLabel: 'LED(+)', owner: 'led', position: bbPin(1.47, 1.95), color: '#10B981', polarity: 'positive' },
      { id: 'sled-neg', label: 'LEDモジュール（−）', shortLabel: 'LED(-)', owner: 'led', position: bbPin(2.56, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p2', to: 'snd-sig', color: '#F59E0B' },
      { from: 'mb-3v', to: 'snd-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'snd-gnd', color: '#475569' },
      { from: 'mb-p0', to: 'sled-pos', color: '#10B981' },
      { from: 'mb-gnd', to: 'sled-neg', color: '#334155' },
    ],
    validate: makeSensorActuatorValidator({
      sensorName: '音センサー',
      actuatorName: 'LED',
      sSig: 'snd-sig',
      sVcc: 'snd-vcc',
      sGnd: 'snd-gnd',
      sPin: 'mb-p2',
      aPos: 'sled-pos',
      aNeg: 'sled-neg',
      aPin: 'mb-p0',
      okTitle: '拍手スイッチライト回路が完成！',
      okMsg: '音センサー（P2）が大きな音を拾うとLED（P0）が光ります！',
      okTip: '「実行」で音量スライダーを60%以上に上げてみよう！',
    }),
  },

  // =========================================================================
  // テーマE：検知センサー（M21〜M25）
  // =========================================================================
  {
    id: 'mission-ultrasonic',
    number: 21,
    theme: 'detect',
    title: '超音波センサーで近づいたら警告！',
    shortTitle: '超音波距離計',
    goal: 'TrigとEchoの2本信号で距離を測る！',
    difficulty: 'チャレンジ',
    rigKind: 'ultrasonic',
    description: '超音波を出して跳ね返る時間から距離を測るHC-SR04Pを配線しよう。20cm以内に障害物が近づくと警告が鳴るよ！',
    steps: ['3V→VCC、GND→GND をつなぐ', 'P1→TRIG（送信）、P2→ECHO（受信）をつなぐ', '「実行」して障害物スライダーを20cm以下に近づけよう！'],
    caution: '実物では必ず「3.3V動作対応の HC-SR04P / RCWL-1601」を使おう！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'HC-SR04P 超音波距離センサー 3.3V対応（45×20×15mm・秋月電子/Amazon）', qty: '1個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '4本' },
    ],
    realSteps: ['MakeCode拡張機能「sonar」を追加しよう', 'VCC→3V、TRIG→P1、ECHO→P2、GND→GND を接続しよう', '距離が20cm未満のとき警告アイコン＆アラームを鳴らそう！'],
    makecodeBlocks: ['ずっと {', '  距離 = sonar ping trig[P1] echo[P2] 単位[cm]', '  もし (距離 < 20) なら { アイコン[！]; 警告音 }', '}'],
    externalTerminals: [
      { id: 'us-vcc', label: '超音波 VCC (+3V)', shortLabel: 'VCC', owner: 'ultrasonic', position: bbPin(-2.09, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'us-trig', label: '超音波 TRIG（送信）', shortLabel: 'TRIG', owner: 'ultrasonic', position: bbPin(-0.7, 1.95), color: '#FACC15', polarity: 'signal' },
      { id: 'us-echo', label: '超音波 ECHO（受信）', shortLabel: 'ECHO', owner: 'ultrasonic', position: bbPin(0.7, 1.95), color: '#38BDF8', polarity: 'signal' },
      { id: 'us-gnd', label: '超音波 GND', shortLabel: 'GND', owner: 'ultrasonic', position: bbPin(2.09, 1.95), color: '#64748B', polarity: 'negative' },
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
      if (isConn(adj, 'mb-3v', 'us-gnd') || isConn(adj, 'mb-gnd', 'us-vcc')) {
        return { severity: 'danger', title: '危険！電源VCCとGNDが逆です', message: 'VCC→3V、GND→GND に直そう！', canRun: false, reversePolarity: true };
      }
      const pwrOk = isConn(adj, 'mb-3v', 'us-vcc') && isConn(adj, 'mb-gnd', 'us-gnd');
      if (pwrOk && isConn(adj, 'mb-p1', 'us-echo') && isConn(adj, 'mb-p2', 'us-trig')) {
        return { severity: 'warning', title: 'TRIG と ECHO が逆です！', message: 'P1→TRIG、P2→ECHO に入れ替えよう！', canRun: false };
      }
      if (pwrOk && isConn(adj, 'mb-p1', 'us-trig') && isConn(adj, 'mb-p2', 'us-echo')) {
        return { severity: 'ok', title: '超音波距離センサー配線完了！', message: '送信(P1)と受信(P2)が正しく接続されました！', tip: '「実行」で障害物を20cm以下に近づけてみよう！', canRun: true };
      }
      return { severity: 'incomplete', title: '4本すべてをつなぎ切ろう', message: '3V→VCC、P1→TRIG、P2→ECHO、GND→GND を確認してね！', canRun: false };
    },
  },

  {
    id: 'mission-pir-light',
    number: 22,
    theme: 'detect',
    title: '人感センサー（PIR）で自動玄関ライト！',
    shortTitle: 'PIR人感ライト',
    goal: '人の動き（赤外線）を検知して自動点灯！',
    difficulty: '初級',
    rigKind: 'pir-light',
    description: '家の玄関ライトと同じ「PIR人感センサー」（P1）とLED（P0）をつなごう。白いドームの前を人が通るとパッと明かりが点くよ！',
    steps: ['PIRセンサー：P1→人感OUT、3V→VCC、GND→GND', '玄関LED：P0→LED(+)、GND→LED(-)', '「実行」して「人が通る」スイッチを切り替えてみよう！'],
    caution: 'PIRセンサーの白い多面体ドーム（フレネルレンズ）は、広い範囲から人の体温の赤外線を集めるレンズの役割をしています！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'HC-SR501 / AM312 PIR人感センサーモジュール（32×24mm・φ23mmレンズ）', qty: '1個' },
      { name: 'LEDモジュール', qty: '1個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '5本' },
    ],
    realSteps: ['PIRのVCC→3V、OUT→P1、GND→GND に接続しよう', 'LEDをP0(+)とGND(-)につなごう', 'P1が「1」になったらP0をONにして自動玄関ライト完成！'],
    makecodeBlocks: ['ずっと {', '  もし (デジタル読取 [P1] = 1) なら { デジタル出力 [P0]=1 }', '  でなければ { デジタル出力 [P0]=0 }', '}'],
    externalTerminals: [
      { id: 'pir-out', label: 'PIR 出力（OUT）', shortLabel: '人感OUT', owner: 'pir', position: bbPin(-2.87, 1.95), color: '#38BDF8', polarity: 'signal' },
      { id: 'pir-vcc', label: 'PIR 電源（VCC）', shortLabel: '人感3V', owner: 'pir', position: bbPin(-1.78, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'pir-gnd', label: 'PIR GND', shortLabel: '人感GND', owner: 'pir', position: bbPin(-0.7, 1.95), color: '#64748B', polarity: 'negative' },
      { id: 'pled-pos', label: '玄関LED（＋）', shortLabel: 'LED(+)', owner: 'led', position: bbPin(1.47, 1.95), color: '#FACC15', polarity: 'positive' },
      { id: 'pled-neg', label: '玄関LED（−）', shortLabel: 'LED(-)', owner: 'led', position: bbPin(2.56, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p1', to: 'pir-out', color: '#38BDF8' },
      { from: 'mb-3v', to: 'pir-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'pir-gnd', color: '#475569' },
      { from: 'mb-p0', to: 'pled-pos', color: '#FACC15' },
      { from: 'mb-gnd', to: 'pled-neg', color: '#334155' },
    ],
    validate: makeSensorActuatorValidator({
      sensorName: 'PIR人感センサー',
      actuatorName: '玄関LED',
      sSig: 'pir-out',
      sVcc: 'pir-vcc',
      sGnd: 'pir-gnd',
      sPin: 'mb-p1',
      aPos: 'pled-pos',
      aNeg: 'pled-neg',
      aPin: 'mb-p0',
      okTitle: '人感自動ライト回路が完成！',
      okMsg: 'PIRセンサー（P1）が人の動きを検知すると玄関LED（P0）が光ります！',
      okTip: '「実行」を押して「人が通る」トグルを試そう！',
    }),
  },

  {
    id: 'mission-reed-door',
    number: 23,
    theme: 'detect',
    title: '磁石でドア開閉！防犯リードスイッチ',
    shortTitle: '磁石ドア防犯',
    goal: '磁石が離れると防犯ブザーが鳴る！',
    difficulty: '初級',
    rigKind: 'reed-door',
    description: '磁石が近づくと中の金属片がくっつく「磁気リードスイッチ」（P1）と防犯ブザー（P0）を配線し、ドアが開いて磁石が離れたら警報を鳴らそう！',
    steps: ['リードスイッチの両足を P1 と GND につなぐ（向きなし）', '防犯ブザー(+)→P0、(-)→GND につなぐ', '「実行」して磁石スライダーを離してみよう！'],
    caution: '防犯用の窓・ドア開閉センサーの多くはこのシンプルなリードスイッチと磁石のペアでできています！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'MC-38 磁気ドアリードスイッチ（27×14×8mm・Amazon/秋月）＋ 磁石', qty: '1組' },
      { name: '圧電ブザー', qty: '1個' },
      { name: 'ワニ口クリップ', qty: '4本' },
    ],
    realSteps: ['最初だけ「端子P1のプル設定(up)」を入れよう', 'リードスイッチをドア枠に、磁石をドア本体に貼り付けよう', 'ドアが開く（磁石が離れる）とP1が「1」になるので防犯ブザーを鳴らそう！'],
    makecodeBlocks: ['最初だけ { 端子 [P1] のプル設定 [up] }', 'ずっと {', '  もし (デジタル読取 [P1] = 1) なら { 警告音を鳴らす } // ドア開放！', '}'],
    externalTerminals: [
      { id: 'rd-a', label: 'リードスイッチ（左）', shortLabel: '磁気左', owner: 'reed', position: bbPin(-2.4, 1.95), color: '#38BDF8', polarity: 'neutral' },
      { id: 'rd-b', label: 'リードスイッチ（右）', shortLabel: '磁気右', owner: 'reed', position: bbPin(-0.85, 1.95), color: '#64748B', polarity: 'neutral' },
      { id: 'rd-bz-pos', label: '防犯ブザー（＋）', shortLabel: 'ブザー(+)', owner: 'buzzer', position: bbPin(1.32, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'rd-bz-neg', label: '防犯ブザー（−）', shortLabel: 'ブザー(-)', owner: 'buzzer', position: bbPin(2.56, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p1', to: 'rd-a', color: '#38BDF8' },
      { from: 'mb-gnd', to: 'rd-b', color: '#475569' },
      { from: 'mb-p0', to: 'rd-bz-pos', color: '#EF4444' },
      { from: 'mb-gnd', to: 'rd-bz-neg', color: '#334155' },
    ],
    validate: makeSwitchOutputValidator({
      swName: 'リードスイッチ',
      outName: '防犯ブザー',
      swA: 'rd-a',
      swB: 'rd-b',
      swPin: 'mb-p1',
      outPos: 'rd-bz-pos',
      outNeg: 'rd-bz-neg',
      outPin: 'mb-p0',
      okTitle: '磁石ドア防犯センサー完成！',
      okMsg: 'ドアが開いて磁石が離れると防犯ブザーが反応します！',
      okTip: '「実行」で磁石スライダーを離して開閉テストしよう！',
    }),
  },

  {
    id: 'mission-touch-lamp',
    number: 24,
    theme: 'detect',
    title: '外部タッチセンサーでスマートランプ！',
    shortTitle: 'タッチランプ',
    goal: '指でそっと触れると光る卓上ランプ！',
    difficulty: '初級',
    rigKind: 'touch-lamp',
    description: '静電容量式の外部タッチセンサー（TTP223・P1）とウォームLEDランプ（P0）をつなぎ、おしゃれなタッチ式デスクランプを作ろう！',
    steps: ['タッチセンサー：P1→SIG、3V→VCC、GND→GND', 'ランプLED：P0→ランプ(+)、GND→ランプ(-)', '「実行」してタッチパッドをポンッと触ってみよう！'],
    caution: 'TTP223タッチセンサーは紙や薄いプラスチックの板の裏側に貼っても指に反応するので、工作ケースの中に隠せます！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'TTP223 静電容量タッチセンサーモジュール（15×11mm 赤基板・Amazon）', qty: '1個' },
      { name: '高輝度ウォームLEDモジュール', qty: '1個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '5本' },
    ],
    realSteps: ['タッチセンサーのI/O→P1、VCC→3V、GND→GND へ接続しよう', 'LEDをP0(+)とGND(-)につなぎ、タッチされるたびにON/OFFを反転させよう！'],
    makecodeBlocks: ['ずっと {', '  もし (デジタル読取 [P1] = 1) なら {', '    ランプ状態 = (ランプ状態 でない)', '    デジタル出力 [P0] = ランプ状態; 一時停止 [300]', '  }', '}'],
    externalTerminals: [
      { id: 'tc-sig', label: 'タッチ 信号（SIG）', shortLabel: 'ﾀｯﾁSIG', owner: 'touch', position: bbPin(-2.87, 1.95), color: '#38BDF8', polarity: 'signal' },
      { id: 'tc-vcc', label: 'タッチ 電源（VCC）', shortLabel: 'ﾀｯﾁ3V', owner: 'touch', position: bbPin(-1.78, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'tc-gnd', label: 'タッチ GND', shortLabel: 'ﾀｯﾁGND', owner: 'touch', position: bbPin(-0.7, 1.95), color: '#64748B', polarity: 'negative' },
      { id: 'tl-pos', label: 'ランプLED（＋）', shortLabel: 'ﾗﾝﾌﾟ(+)', owner: 'led', position: bbPin(1.47, 1.95), color: '#FACC15', polarity: 'positive' },
      { id: 'tl-neg', label: 'ランプLED（−）', shortLabel: 'ﾗﾝﾌﾟ(-)', owner: 'led', position: bbPin(2.56, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p1', to: 'tc-sig', color: '#38BDF8' },
      { from: 'mb-3v', to: 'tc-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'tc-gnd', color: '#475569' },
      { from: 'mb-p0', to: 'tl-pos', color: '#FACC15' },
      { from: 'mb-gnd', to: 'tl-neg', color: '#334155' },
    ],
    validate: makeSensorActuatorValidator({
      sensorName: 'タッチセンサー',
      actuatorName: 'ランプLED',
      sSig: 'tc-sig',
      sVcc: 'tc-vcc',
      sGnd: 'tc-gnd',
      sPin: 'mb-p1',
      aPos: 'tl-pos',
      aNeg: 'tl-neg',
      aPin: 'mb-p0',
      okTitle: 'スマートタッチランプ回路が完成！',
      okMsg: 'タッチセンサー（P1）を触るとランプ（P0）が切り替わります！',
      okTip: '「実行」を押して3Dパッドまたはボタンをタッチしよう！',
    }),
  },

  {
    id: 'mission-ir-line',
    number: 25,
    theme: 'detect',
    title: '赤外線ラインセンサー（ロボットカーの目）',
    shortTitle: 'ライントレース',
    goal: '白い床と黒いテープを見分けよう！',
    difficulty: 'チャレンジ',
    rigKind: 'ir-line',
    description: 'ライントレースロボットに欠かせない赤外線反射センサー（TCRT5000・P2）と確認LED（P0）をつなぎ、黒い線を検知するしくみを体験しよう！',
    steps: ['赤外線センサー：P2→IR-SIG、3V→VCC、GND→GND', '確認LED：P0→LED(+)、GND→LED(-)', '「実行」して床の位置スライダーで黒い線の上を通ってみよう！'],
    caution: '白い紙は赤外線をよく跳ね返し、黒いビニールテープは赤外線を吸収する性質を利用して線を見分けています！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'TCRT5000 赤外線ライントレースセンサー（KY-033・32×14mm 青基板）', qty: '1個' },
      { name: 'LEDモジュール ＋ 黒ビニールテープ', qty: '1セット' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '5本' },
    ],
    realSteps: ['センサーのOUT→P2、VCC→3V、GND→GND を接続しよう', 'センサーを床から5〜10mm離して白い紙と黒テープの上で値の違いを確認しよう', '黒線を検知したらLED点灯（ロボットカーでは左右モーター制御へ応用！）'],
    makecodeBlocks: ['ずっと {', '  もし (アナログ読取 [P2] > 600) なら {', '    デジタル出力 [P0]=1 // 黒い線の上を検知！', '  } でなければ { デジタル出力 [P0]=0 }', '}'],
    externalTerminals: [
      { id: 'ir-sig', label: '赤外線 信号（SIG）', shortLabel: 'IR-SIG', owner: 'ir', position: bbPin(-2.87, 1.95), color: '#38BDF8', polarity: 'signal' },
      { id: 'ir-vcc', label: '赤外線 電源（VCC）', shortLabel: 'IR-3V', owner: 'ir', position: bbPin(-1.78, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'ir-gnd', label: '赤外線 GND', shortLabel: 'IR-GND', owner: 'ir', position: bbPin(-0.7, 1.95), color: '#64748B', polarity: 'negative' },
      { id: 'ir-led-pos', label: '検知LED（＋）', shortLabel: 'LED(+)', owner: 'led', position: bbPin(1.47, 1.95), color: '#10B981', polarity: 'positive' },
      { id: 'ir-led-neg', label: '検知LED（−）', shortLabel: 'LED(-)', owner: 'led', position: bbPin(2.56, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p2', to: 'ir-sig', color: '#38BDF8' },
      { from: 'mb-3v', to: 'ir-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'ir-gnd', color: '#475569' },
      { from: 'mb-p0', to: 'ir-led-pos', color: '#10B981' },
      { from: 'mb-gnd', to: 'ir-led-neg', color: '#334155' },
    ],
    validate: makeSensorActuatorValidator({
      sensorName: '赤外線ラインセンサー',
      actuatorName: '検知LED',
      sSig: 'ir-sig',
      sVcc: 'ir-vcc',
      sGnd: 'ir-gnd',
      sPin: 'mb-p2',
      aPos: 'ir-led-pos',
      aNeg: 'ir-led-neg',
      aPin: 'mb-p0',
      okTitle: 'ライントレース検知回路が完成！',
      okMsg: 'センサーが中央の黒線の上に来ると検知LEDが光ります！',
      okTip: '「実行」でセンサー位置スライダーを中央(35〜65%)へ動かそう！',
    }),
  },

  // =========================================================================
  // テーマF：スマートIoT応用（M26〜M30）
  // =========================================================================
  {
    id: 'mission-soil-pump',
    number: 26,
    theme: 'iot',
    title: '土が乾いたら自動水やりシステム！',
    shortTitle: '自動水やり機',
    goal: '土壌センサー×ポンプのスマート農業！',
    difficulty: 'チャレンジ',
    rigKind: 'soil-pump',
    description: '鉢植えの土の水分を土壌センサー（P2）で測り、乾いたら水やりポンプ（P0リレー駆動）を自動回転させる自由研究の人気システムを作ろう！',
    steps: ['土壌センサー：P2→土SIG、3V→土VCC、GND→土GND', '水やりポンプ：P0→ポンプ(+)、GND→ポンプ(-)', '「実行」して土の水分スライダーを35%以下にしてみよう！'],
    caution: '実物の水中ポンプは必ずリレー／トランジスタ経由＋別電源で動かそう！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: '静電容量式 土壌水分センサー v1.2（3.3V対応・98×23mm・Amazon）', qty: '1個' },
      { name: 'JT-100 3V〜5V ミニ水中ポンプ（φ24×45mm）＋ 3.3Vリレー基板', qty: '1セット' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '5本' },
    ],
    realSteps: ['土壌センサーをP2/3V/GND、リレー制御をP0/GNDへつなごう', '乾いた土の数値（例：350未満）を下回ったら3秒だけ水やりしよう！'],
    makecodeBlocks: ['ずっと {', '  もし (アナログ読取 [P2] < 350) なら {', '    デジタル出力 [P0]=1; 一時停止 [3000]; デジタル出力 [P0]=0', '  }', '}'],
    externalTerminals: [
      { id: 'soil-sig', label: '土壌 信号（SIG）', shortLabel: '土SIG', owner: 'soil', position: bbPin(-2.87, 1.95), color: '#F59E0B', polarity: 'signal' },
      { id: 'soil-vcc', label: '土壌 電源（VCC）', shortLabel: '土VCC', owner: 'soil', position: bbPin(-1.78, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'soil-gnd', label: '土壌 GND', shortLabel: '土GND', owner: 'soil', position: bbPin(-0.7, 1.95), color: '#64748B', polarity: 'negative' },
      { id: 'pump-pos', label: 'ポンプ制御（＋）', shortLabel: 'ポンプ(+)', owner: 'pump', position: bbPin(1.47, 1.95), color: '#38BDF8', polarity: 'positive' },
      { id: 'pump-neg', label: 'ポンプ制御（−）', shortLabel: 'ポンプ(-)', owner: 'pump', position: bbPin(2.56, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p2', to: 'soil-sig', color: '#F59E0B' },
      { from: 'mb-3v', to: 'soil-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'soil-gnd', color: '#475569' },
      { from: 'mb-p0', to: 'pump-pos', color: '#38BDF8' },
      { from: 'mb-gnd', to: 'pump-neg', color: '#334155' },
    ],
    validate: makeSensorActuatorValidator({
      sensorName: '土壌センサー',
      actuatorName: '水やりポンプ',
      sSig: 'soil-sig',
      sVcc: 'soil-vcc',
      sGnd: 'soil-gnd',
      sPin: 'mb-p2',
      aPos: 'pump-pos',
      aNeg: 'pump-neg',
      aPin: 'mb-p0',
      okTitle: '自動水やりスマート農業回路が完成！',
      okMsg: '土が乾くと自動でポンプが回転します！',
      okTip: '「実行」で土のしめりスライダーを35%以下にしてみよう！',
    }),
  },

  {
    id: 'mission-rain-servo',
    number: 27,
    theme: 'iot',
    title: '雨滴センサーで洗濯物の屋根を自動クローズ！',
    shortTitle: '雨検知 自動屋根',
    goal: '雨を検知するとサーボ屋根が自動で閉まる！',
    difficulty: 'チャレンジ',
    rigKind: 'rain-servo',
    description: '金メッキのくし形プレートに雨粒が当たると反応する雨滴センサー（P2）と屋根開閉サーボ（P1）をつなぎ、雨が降ったら自動で洗濯物を守る屋根を閉じよう！',
    steps: ['雨滴センサー：P2→雨SIG、3V→雨3V、GND→雨GND', '屋根サーボ：P1→屋根SIG、3V→屋根3V、GND→屋根GND', '「実行」して雨量スライダーを50%以上に上げてみよう！'],
    caution: '雨滴センサーのプレートに水滴が乗ると電気の通りやすさが変わり、P2の電圧が変化して雨を検知できます！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'MH-RD 雨滴センサーモジュール（受感板 54×40mm・Amazon）', qty: '1個' },
      { name: 'SG90 サーボモーター ＋ プラ板屋根', qty: '1セット' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '6本' },
    ],
    realSteps: ['雨滴センサー(P2/3V/GND)と屋根サーボ(P1/3V/GND)を配線しよう', '3VとGNDは2つで共有しよう', '雨を検知したら屋根サーボを0°（閉）、晴れたら90°（開）に動かそう！'],
    makecodeBlocks: ['ずっと {', '  もし (アナログ読取 [P2] > 500) なら {', '    サーボ出力 [P1] 角度 [0]   // 雨検知：屋根クローズ！', '  } でなければ { サーボ出力 [P1] 角度 [90] }', '}'],
    externalTerminals: [
      { id: 'rn-sig', label: '雨滴 SIG', shortLabel: '雨SIG', owner: 'rain', position: bbPin(-3.18, 1.95), color: '#38BDF8', polarity: 'signal' },
      { id: 'rn-vcc', label: '雨滴 3V', shortLabel: '雨3V', owner: 'rain', position: bbPin(-2.09, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'rn-gnd', label: '雨滴 GND', shortLabel: '雨GND', owner: 'rain', position: bbPin(-1.01, 1.95), color: '#64748B', polarity: 'negative' },
      { id: 'rn-ssig', label: '屋根サーボ SIG', shortLabel: '屋根SIG', owner: 'servo', position: bbPin(1.01, 1.95), color: '#FACC15', polarity: 'signal' },
      { id: 'rn-svcc', label: '屋根サーボ 3V', shortLabel: '屋根3V', owner: 'servo', position: bbPin(2.09, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'rn-sgnd', label: '屋根サーボ GND', shortLabel: '屋根GND', owner: 'servo', position: bbPin(3.18, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p2', to: 'rn-sig', color: '#38BDF8' },
      { from: 'mb-3v', to: 'rn-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'rn-gnd', color: '#475569' },
      { from: 'mb-p1', to: 'rn-ssig', color: '#FACC15' },
      { from: 'mb-3v', to: 'rn-svcc', color: '#F87171' },
      { from: 'mb-gnd', to: 'rn-sgnd', color: '#334155' },
    ],
    validate: makeSensorServoValidator({
      sensorName: '雨滴センサー',
      sSig: 'rn-sig',
      sVcc: 'rn-vcc',
      sGnd: 'rn-gnd',
      sPin: 'mb-p2',
      svSig: 'rn-ssig',
      svVcc: 'rn-svcc',
      svGnd: 'rn-sgnd',
      svPin: 'mb-p1',
      okTitle: '雨検知・自動屋根システム完成！',
      okMsg: '雨が降るとサーボ屋根が自動で閉じます！',
      okTip: '「実行」で雨量スライダーを50%以上にしてみよう！',
    }),
  },

  {
    id: 'mission-tilt-alarm',
    number: 28,
    theme: 'iot',
    title: '転倒アラーム（傾斜スイッチ＋ブザー＋LED）',
    shortTitle: '転倒アラーム',
    goal: '傾きを検知して音と光で同時に警告！',
    difficulty: 'チャレンジ',
    rigKind: 'tilt-alarm',
    description: '中に金属ボールが入った傾斜（チルト）スイッチ（P1）と、警報ブザー（P0）・赤LED（P2）の3部品をつなぎ、荷物が傾いたら音と光で知らせよう！',
    steps: ['傾斜スイッチの両足を P1 と GND につなぐ（向きなし）', '警報ブザー(+)→P0、赤LED(+)→P2 をつなぐ', 'ブザー(-) と 赤LED(-) も GND につないで「実行」！'],
    caution: '3つの部品すべてのマイナスをGNDへまとめる「スター型コモンGND」の良い練習になります！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'SW-520D ボール型傾斜スイッチモジュール（φ5.2×12mm・秋月/Amazon）', qty: '1個' },
      { name: '圧電ブザー ＋ 赤色LEDモジュール', qty: '各1個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '6本' },
    ],
    realSteps: ['最初だけ「端子P1のプル設定(up)」を入れよう', '傾斜スイッチ(P1/GND)・ブザー(P0/GND)・赤LED(P2/GND)を配線しよう', '傾きを検知したらブザーと赤LEDを同時にON！'],
    makecodeBlocks: ['最初だけ { 端子 [P1] のプル設定 [up] }', 'ずっと {', '  もし (デジタル読取 [P1] = 0) なら {', '    デジタル出力 [P2]=1; 警告音 [P0] // 転倒警告！', '  } でなければ { デジタル出力 [P2]=0 }', '}'],
    externalTerminals: [
      { id: 'tl-sw-a', label: '傾斜スイッチ（左）', shortLabel: '傾き左', owner: 'tilt', position: bbPin(-3.18, 1.95), color: '#38BDF8', polarity: 'neutral' },
      { id: 'tl-sw-b', label: '傾斜スイッチ（右）', shortLabel: '傾き右', owner: 'tilt', position: bbPin(-2.09, 1.95), color: '#64748B', polarity: 'neutral' },
      { id: 'tl-bz-pos', label: '警報ブザー（＋）', shortLabel: 'ブザー(+)', owner: 'buzzer', position: bbPin(-0.54, 1.95), color: '#F59E0B', polarity: 'positive' },
      { id: 'tl-bz-neg', label: '警報ブザー（−）', shortLabel: 'ブザー(-)', owner: 'buzzer', position: bbPin(0.54, 1.95), color: '#64748B', polarity: 'negative' },
      { id: 'tl-ld-pos', label: '赤警告LED（＋）', shortLabel: '赤LED(+)', owner: 'led', position: bbPin(2.09, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'tl-ld-neg', label: '赤警告LED（−）', shortLabel: '赤LED(-)', owner: 'led', position: bbPin(3.18, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p1', to: 'tl-sw-a', color: '#38BDF8' },
      { from: 'mb-gnd', to: 'tl-sw-b', color: '#475569' },
      { from: 'mb-p0', to: 'tl-bz-pos', color: '#F59E0B' },
      { from: 'mb-gnd', to: 'tl-bz-neg', color: '#334155' },
      { from: 'mb-p2', to: 'tl-ld-pos', color: '#EF4444' },
      { from: 'mb-gnd', to: 'tl-ld-neg', color: '#475569' },
    ],
    validate: (wires) => {
      const adj = buildAdjacency(wires);
      const shortErr = checkPowerShorts(adj);
      if (shortErr) return shortErr;
      if (
        (isConn(adj, 'mb-p0', 'tl-bz-neg') && isConn(adj, 'mb-gnd', 'tl-bz-pos')) ||
        (isConn(adj, 'mb-p2', 'tl-ld-neg') && isConn(adj, 'mb-gnd', 'tl-ld-pos'))
      ) {
        return { severity: 'warning', title: 'ブザーまたはLEDが逆向きです', message: 'ブザー(+)→P0、赤LED(+)→P2、(-)はすべてGNDへ！', canRun: false, reversePolarity: true };
      }
      const swOk = (isConn(adj, 'mb-p1', 'tl-sw-a') && isConn(adj, 'mb-gnd', 'tl-sw-b')) || (isConn(adj, 'mb-p1', 'tl-sw-b') && isConn(adj, 'mb-gnd', 'tl-sw-a'));
      const bzOk = isConn(adj, 'mb-p0', 'tl-bz-pos') && isConn(adj, 'mb-gnd', 'tl-bz-neg');
      const ldOk = isConn(adj, 'mb-p2', 'tl-ld-pos') && isConn(adj, 'mb-gnd', 'tl-ld-neg');
      if (swOk && bzOk && ldOk) {
        return { severity: 'ok', title: '音＆光の転倒アラームが完成！', message: '傾斜スイッチ(P1)・ブザー(P0)・赤LED(P2)すべてOK！', tip: '「実行」で傾きスライダーを45°以上傾けてみよう！', canRun: true };
      }
      return { severity: 'incomplete', title: '3部品（計6本）をつなぎ切ろう', message: '傾き(P1/GND)、ブザー(P0/GND)、赤LED(P2/GND) を確認してね！', canRun: false };
    },
  },

  {
    id: 'mission-fire-fan',
    number: 29,
    theme: 'iot',
    title: '炎・煙警戒モニター＆自動換気ファン！',
    shortTitle: '炎検知・換気扇',
    goal: '危険検知で換気ファン回転＆警報発動！',
    difficulty: 'チャレンジ',
    rigKind: 'fire-fan',
    description: '炎や煙を検知するセンサー（P2）と、自動換気DCファン（P0）・警報ブザー（P1）を連携させた防災スマートシステムを配線しよう！',
    steps: ['炎センサー：P2→炎SIG、3V→炎3V、GND→炎GND', '換気ファン：P0→ファンSIG、3V→ファン3V、GND→ファンGND', '「実行」して炎レベルを50%以上に上げてみよう！'],
    caution: '実物の防災装置と同じく「検知（入力）→ 自動対応（ファン＋警報）」を1枚のマイコンで組めるのが電子工作の醍醐味です！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'KY-026 赤外線炎センサーモジュール（32×14mm・Amazon）', qty: '1個' },
      { name: 'DCファンモーターモジュール（ドライバ内蔵）', qty: '1個' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '6本' },
    ],
    realSteps: ['炎センサー(P2/3V/GND)とDCファン(P0/3V/GND)を配線しよう', '炎を検知したら換気ファン（P0）を最大出力＋micro:bit内蔵スピーカーから警告音を鳴らそう！'],
    makecodeBlocks: ['ずっと {', '  もし (アナログ読取 [P2] > 500) なら {', '    アナログ出力 [P0] 値 [1023] // 換気ファン全開！', '    警告音を鳴らす', '  } でなければ { アナログ出力 [P0] 値 [0] }', '}'],
    externalTerminals: [
      { id: 'fr-sig', label: '炎センサー SIG', shortLabel: '炎SIG', owner: 'fire', position: bbPin(-3.18, 1.95), color: '#F59E0B', polarity: 'signal' },
      { id: 'fr-vcc', label: '炎センサー 3V', shortLabel: '炎3V', owner: 'fire', position: bbPin(-2.09, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'fr-gnd', label: '炎センサー GND', shortLabel: '炎GND', owner: 'fire', position: bbPin(-1.01, 1.95), color: '#64748B', polarity: 'negative' },
      { id: 'fr-fsig', label: '換気ファン SIG', shortLabel: '換気SIG', owner: 'fan', position: bbPin(1.01, 1.95), color: '#38BDF8', polarity: 'signal' },
      { id: 'fr-fvcc', label: '換気ファン 3V', shortLabel: '換気3V', owner: 'fan', position: bbPin(2.09, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'fr-fgnd', label: '換気ファン GND', shortLabel: '換気GND', owner: 'fan', position: bbPin(3.18, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p2', to: 'fr-sig', color: '#F59E0B' },
      { from: 'mb-3v', to: 'fr-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'fr-gnd', color: '#475569' },
      { from: 'mb-p0', to: 'fr-fsig', color: '#38BDF8' },
      { from: 'mb-3v', to: 'fr-fvcc', color: '#F87171' },
      { from: 'mb-gnd', to: 'fr-fgnd', color: '#334155' },
    ],
    validate: makeSensorServoValidator({
      sensorName: '炎センサー',
      sSig: 'fr-sig',
      sVcc: 'fr-vcc',
      sGnd: 'fr-gnd',
      sPin: 'mb-p2',
      svSig: 'fr-fsig',
      svVcc: 'fr-fvcc',
      svGnd: 'fr-fgnd',
      svPin: 'mb-p0',
      okTitle: '防災・自動換気システムが完成！',
      okMsg: '炎センサー(P2)が危険を検知すると換気ファン(P0)が全開回転します！',
      okTip: '「実行」で危険度スライダーを50%以上に上げてみよう！',
    }),
  },

  {
    id: 'mission-relay-lamp',
    number: 30,
    theme: 'iot',
    title: '電磁リレーで外部大電流ライトを安全制御！',
    shortTitle: '電磁リレー制御',
    goal: '小さな信号で大きな電気を「カチッ」と切替！',
    difficulty: 'チャレンジ',
    rigKind: 'relay-lamp',
    description: 'micro:bitの小さな3V信号（P0）で電磁石スイッチ（リレー）を「カチッ！」と切り替え、別系統の大電力ライトを安全にON/OFFする仕組みを学ぼう！',
    steps: ['P0 → リレー制御入力（IN）をつなぐ', '3V → リレー電源（VCC）、GND → GND をつなぐ', '「実行」してリレーON/OFFの「カチッ！」を体験しよう！'],
    caution: 'リレーを使うと、micro:bitの弱い電気と大電力回路を完全に切り離して（絶縁して）安全に制御できます！',
    realParts: [
      { name: 'micro:bit V2 本体', qty: '1台' },
      { name: 'Songle SRD-03VDC-SL-C 3.3V対応 1chリレーモジュール（43×17×18mm）', qty: '1個' },
      { name: 'USB/電池駆動 卓上ワークLEDライト（別電源 5V）', qty: '1セット', note: '※安全な低電圧電池回路で実験しよう（家庭用100Vは厳禁）' },
      { name: 'BB-801 400穴ブレッドボード（82×55mm）＋ ワニ口付きジャンパー線', qty: '3本' },
    ],
    realSteps: ['micro:bit側：IN→P0、VCC→3V、GND→GND の3本を接続しよう', 'リレーの接点側（COM と NO）に、電池駆動ライトのスイッチ線を割り込ませよう', 'P0をONにすると「カチッ」と電磁石が動いて別電源のライトが明るく点くよ！'],
    makecodeBlocks: ['ボタンAが押されたとき { デジタル出力 [P0] 値 [1] // リレーON！ }', 'ボタンBが押されたとき { デジタル出力 [P0] 値 [0] // リレーOFF }'],
    externalTerminals: [
      { id: 'rl-in', label: 'リレー 制御入力（IN）', shortLabel: 'IN(信号)', owner: 'relay', position: bbPin(-1.55, 1.95), color: '#38BDF8', polarity: 'signal' },
      { id: 'rl-vcc', label: 'リレー 電源（VCC）', shortLabel: 'VCC', owner: 'relay', position: bbPin(0, 1.95), color: '#EF4444', polarity: 'positive' },
      { id: 'rl-gnd', label: 'リレー GND', shortLabel: 'GND', owner: 'relay', position: bbPin(1.55, 1.95), color: '#64748B', polarity: 'negative' },
    ],
    sampleWires: [
      { from: 'mb-p0', to: 'rl-in', color: '#38BDF8' },
      { from: 'mb-3v', to: 'rl-vcc', color: '#EF4444' },
      { from: 'mb-gnd', to: 'rl-gnd', color: '#475569' },
    ],
    validate: make3PinValidator({
      sigId: 'rl-in',
      vccId: 'rl-vcc',
      gndId: 'rl-gnd',
      expectedPin: 'mb-p0',
      name: '電磁リレーモジュール',
      okTitle: '電磁リレー制御回路が完成！',
      okMsg: '小さなP0信号で別電源の強力ライトを安全にON/OFFできます！',
      okTip: '「実行」を押してリレーON/OFFスイッチを切り替えてみよう！',
    }),
  },
];
