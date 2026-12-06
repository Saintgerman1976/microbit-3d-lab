import type {
  AiTargetColor,
  RobotAction,
  RobotLightColor,
  RobotLineRules,
  RobotMissionId,
} from '../types/microbit';

export const TINYBIT_EXTENSIONS = {
  carUrl: 'https://github.com/YahboomTechnology/Tiny-bitLib',
  cameraUrl: 'https://github.com/yahboomtechnology/ESP32-wifi-Microbit',
} as const;

export const ROBOT_ACTION_LABEL: Record<RobotAction, string> = {
  Run: '前進 (Run)',
  Back: '後退 (Back)',
  Left: '左カーブ (Left)',
  Right: '右カーブ (Right)',
  SpinLeft: '左旋回 (SpinLeft)',
  SpinRight: '右旋回 (SpinRight)',
  Stop: '停止 (Stop)',
};

export const ROBOT_LIGHT_META: Record<
  RobotLightColor,
  { label: string; hex: string; tinybitEnum: string }
> = {
  off: { label: '消灯', hex: '#334155', tinybitEnum: 'Tinybit.enColor.OFF' },
  white: { label: '白', hex: '#F8FAFC', tinybitEnum: 'Tinybit.enColor.White' },
  red: { label: '赤', hex: '#FF3B30', tinybitEnum: 'Tinybit.enColor.Red' },
  green: { label: '緑', hex: '#10B981', tinybitEnum: 'Tinybit.enColor.Green' },
  blue: { label: '青', hex: '#3B82F6', tinybitEnum: 'Tinybit.enColor.Blue' },
  yellow: { label: '黄', hex: '#FACC15', tinybitEnum: 'Tinybit.enColor.Yellow' },
  cyan: { label: '水色', hex: '#38BDF8', tinybitEnum: 'Tinybit.enColor.Cyan' },
};

export const AI_COLOR_META: Record<AiTargetColor, { label: string; hex: string; idCode: string }> = {
  red: { label: '赤ターゲット', hex: '#EF4444', idCode: 'Red' },
  green: { label: '緑ターゲット', hex: '#10B981', idCode: 'Green' },
  blue: { label: '青ターゲット', hex: '#3B82F6', idCode: 'Blue' },
};

export interface RobotMissionMeta {
  id: RobotMissionId;
  number: number;
  title: string;
  shortTitle: string;
  difficulty: '初級' | '中級' | 'チャレンジ';
  goal: string;
  description: string;
  realSafetyNotes: string[];
}

export const ROBOT_MISSIONS: RobotMissionMeta[] = [
  {
    id: 'manual',
    number: 1,
    title: '基本操縦＆差動二輪のしくみ',
    shortTitle: '手動・差動二輪',
    difficulty: '初級',
    goal: '左右タイヤの動きとヘッドライトを操縦！',
    description:
      'Tiny:bit Plus の左右2つのDCモーター（差動二輪）を動かしてみよう。前進・後退・左/右旋回・ヘッドライト色・クラクションを実機と同じ命令で体験できます！',
    realSafetyNotes: [
      'micro:bit V2 のLED面が「前向き」になるようスロットへしっかり差し込もう',
      '最初は車体を持ち上げてタイヤを浮かせた状態でボタンテストしよう',
      '実機では速度 55 未満だと床の摩擦で動き出しにくいことがあるよ（70〜150がおすすめ）',
    ],
  },
  {
    id: 'line-trace',
    number: 2,
    title: '黒線ライントレース自律走行',
    shortTitle: 'ライントレース',
    difficulty: '中級',
    goal: '底面 L/R 赤外線センサーで黒線を完走！',
    description:
      '車体底面の左右2つの赤外線センサー（白／黒）の値から、4パターンのルールで自動運転しよう。オーバル・8の字コースと速度を変えて最適な制御を探そう！',
    realSafetyNotes: [
      '付属の黒線コースマップの上でテストしよう（直射日光の下だと赤外線が誤動作しやすいよ）',
      '速度を上げすぎると急カーブでコースアウトしやすい！まずは速度 70〜100 から試そう',
      'センサーの白/黒反応が逆のときは、実機テストで条件を反転して確認しよう',
    ],
  },
  {
    id: 'obstacle',
    number: 3,
    title: '超音波・障害物回避＆自動ブレーキ',
    shortTitle: '超音波 回避',
    difficulty: '中級',
    goal: '前面の超音波センサーで壁をよけて走る！',
    description:
      '車体前面の超音波センサーで障害物までの距離（cm）を常時チェック！設定した停止距離より近づいたら「自動ブレーキ」または「バック＆旋回で自動回避」します。',
    realSafetyNotes: [
      '超音波センサーは硬くて平らな壁（箱や本）をよく反射するよ（やわらかい布は弱め）',
      'しきい値は 15〜25cm が安全！スピードが速いほど少し長めの距離にしておこう',
      'MakeCode の Tinybit.Ultrasonic_Car() でそのまま cm 単位の距離が取れるよ',
    ],
  },
  {
    id: 'ai-color',
    number: 4,
    title: 'ESP32 AIカメラ 色認識＆追従（Plus専用）',
    shortTitle: 'AIカメラ色追従',
    difficulty: 'チャレンジ',
    goal: 'WiFi AIカメラで選んだ色のボールを追いかける！',
    description:
      'Tiny:bit Plus 専用の ESP32 AIカメラモジュールを使った色追従実験！カメラ視野（FOV）内のターゲット色（赤・緑・青）を見つけて自動で旋回＆追尾します。',
    realSafetyNotes: [
      '★超重要★ Tiny:bit Plus 底面の切替スイッチを必ず「TXD」側にしてカメラとシリアル通信しよう！',
      '4ピンシリアルケーブルをしっかり差し込み、MakeCodeでカメラ拡張（ESP32-wifi-Microbit）も追加しよう',
      'ボーレートは既定の 115200bps、受信バッファサイズは 25〜30 文字以上にするのが公式ルール！',
    ],
  },
];

export interface RobotCodeParams {
  missionId: RobotMissionId;
  speed: number;
  lightColor: RobotLightColor;
  lineRules: RobotLineRules;
  obstacleThresholdCm: number;
  obstacleAvoidMode: 'stop' | 'avoid';
  aiTargetColor: AiTargetColor;
}

const ACTION_TO_TINYBIT_ENUM: Record<RobotAction, string> = {
  Run: 'Tinybit.CarState.Car_Run',
  Back: 'Tinybit.CarState.Car_Back',
  Left: 'Tinybit.CarState.Car_Left',
  Right: 'Tinybit.CarState.Car_Right',
  SpinLeft: 'Tinybit.CarState.Car_SpinLeft',
  SpinRight: 'Tinybit.CarState.Car_SpinRight',
  Stop: 'Tinybit.CarState.Car_Stop',
};

/** 現在のシミュレーター設定から、Yahboom公式 Tiny-bitLib 準拠のMakeCodeブロック説明＋JavaScriptコードを生成 */
export function generateTinybitCode(p: RobotCodeParams): {
  blocksJa: string[];
  javascript: string;
  needsCameraExt: boolean;
} {
  const lightEnum = ROBOT_LIGHT_META[p.lightColor].tinybitEnum;
  const lightJa = ROBOT_LIGHT_META[p.lightColor].label;

  if (p.missionId === 'manual') {
    return {
      needsCameraExt: false,
      blocksJa: [
        `最初だけ {`,
        `  Tinybit ヘッドライト色 [${lightJa}]`,
        `}`,
        `ボタンAが押されたとき { Tinybit 走行 [前進] 速度 [${p.speed}] }`,
        `ボタンBが押されたとき { Tinybit 走行 [左旋回] 速度 [${p.speed}] }`,
        `ボタンA+Bが押されたとき { Tinybit 停止 }`,
      ],
      javascript: `// 拡張機能: ${TINYBIT_EXTENSIONS.carUrl}
Tinybit.RGB_Car_Big(${lightEnum})

input.onButtonPressed(Button.A, function () {
    basic.showArrow(ArrowNames.North)
    Tinybit.CarCtrlSpeed(Tinybit.CarState.Car_Run, ${p.speed})
})

input.onButtonPressed(Button.B, function () {
    basic.showArrow(ArrowNames.West)
    Tinybit.CarCtrlSpeed(Tinybit.CarState.Car_SpinLeft, ${p.speed})
})

input.onButtonPressed(Button.AB, function () {
    basic.showIcon(IconNames.No)
    Tinybit.CarCtrl(Tinybit.CarState.Car_Stop)
})`,
    };
  }

  if (p.missionId === 'line-trace') {
    return {
      needsCameraExt: false,
      blocksJa: [
        `最初だけ { Tinybit ヘッドライト色 [${lightJa}] }`,
        `ずっと {`,
        `  もし (左=白 かつ 右=白) なら → ${ROBOT_ACTION_LABEL[p.lineRules.ww]} 速度[${p.speed}]`,
        `  もし (左=黒 かつ 右=白) なら → ${ROBOT_ACTION_LABEL[p.lineRules.bw]} 速度[${p.speed}]`,
        `  もし (左=白 かつ 右=黒) なら → ${ROBOT_ACTION_LABEL[p.lineRules.wb]} 速度[${p.speed}]`,
        `  もし (左=黒 かつ 右=黒) なら → ${ROBOT_ACTION_LABEL[p.lineRules.bb]} 速度[${p.speed}]`,
        `}`,
      ],
      javascript: `// 拡張機能: ${TINYBIT_EXTENSIONS.carUrl}
Tinybit.RGB_Car_Big(${lightEnum})

basic.forever(function () {
    let L_black = Tinybit.Line_Sensor(Tinybit.enPos.LeftState, Tinybit.enLineState.Black)
    let R_black = Tinybit.Line_Sensor(Tinybit.enPos.RightState, Tinybit.enLineState.Black)

    if (!L_black && !R_black) {
        Tinybit.CarCtrlSpeed(${ACTION_TO_TINYBIT_ENUM[p.lineRules.ww]}, ${p.speed})
    } else if (L_black && !R_black) {
        Tinybit.CarCtrlSpeed(${ACTION_TO_TINYBIT_ENUM[p.lineRules.bw]}, ${p.speed})
    } else if (!L_black && R_black) {
        Tinybit.CarCtrlSpeed(${ACTION_TO_TINYBIT_ENUM[p.lineRules.wb]}, ${p.speed})
    } else {
        Tinybit.CarCtrlSpeed(${ACTION_TO_TINYBIT_ENUM[p.lineRules.bb]}, ${p.speed})
    }
})`,
    };
  }

  if (p.missionId === 'obstacle') {
    const avoidBlocks =
      p.obstacleAvoidMode === 'stop'
        ? [
            `  もし (超音波距離 < ${p.obstacleThresholdCm}cm) なら {`,
            `    Tinybit 停止 ／ ヘッドライト [赤]`,
            `  } でなければ {`,
            `    Tinybit 走行 [前進] 速度 [${p.speed}] ／ ヘッドライト [${lightJa}]`,
            `  }`,
          ]
        : [
            `  もし (超音波距離 < ${p.obstacleThresholdCm}cm) なら {`,
            `    Tinybit 停止 ／ ヘッドライト [赤]`,
            `    Tinybit 走行 [後退] 速度 [${Math.round(p.speed * 0.8)}] (350ms)`,
            `    Tinybit 走行 [右旋回] 速度 [${p.speed}] (450ms)`,
            `  } でなければ {`,
            `    Tinybit 走行 [前進] 速度 [${p.speed}] ／ ヘッドライト [${lightJa}]`,
            `  }`,
          ];

    const avoidJs =
      p.obstacleAvoidMode === 'stop'
        ? `    if (distance > 0 && distance < ${p.obstacleThresholdCm}) {
        Tinybit.RGB_Car_Big(Tinybit.enColor.Red)
        Tinybit.CarCtrl(Tinybit.CarState.Car_Stop)
        basic.showIcon(IconNames.No)
    } else {
        Tinybit.RGB_Car_Big(${lightEnum})
        Tinybit.CarCtrlSpeed(Tinybit.CarState.Car_Run, ${p.speed})
        basic.showArrow(ArrowNames.North)
    }`
        : `    if (distance > 0 && distance < ${p.obstacleThresholdCm}) {
        Tinybit.RGB_Car_Big(Tinybit.enColor.Red)
        Tinybit.CarCtrl(Tinybit.CarState.Car_Stop)
        basic.pause(150)
        Tinybit.CarCtrlSpeed(Tinybit.CarState.Car_Back, ${Math.round(p.speed * 0.8)})
        basic.pause(350)
        Tinybit.CarCtrlSpeed(Tinybit.CarState.Car_SpinRight, ${p.speed})
        basic.pause(450)
    } else {
        Tinybit.RGB_Car_Big(${lightEnum})
        Tinybit.CarCtrlSpeed(Tinybit.CarState.Car_Run, ${p.speed})
    }`;

    return {
      needsCameraExt: false,
      blocksJa: [`ずっと {`, `  距離 = Tinybit 超音波距離(cm)`, ...avoidBlocks, `}`],
      javascript: `// 拡張機能: ${TINYBIT_EXTENSIONS.carUrl}
basic.forever(function () {
    let distance = Tinybit.Ultrasonic_Car()
${avoidJs}
})`,
    };
  }

  // ai-color (ESP32 WiFi AI Camera)
  const colorLabel = AI_COLOR_META[p.aiTargetColor].label;
  return {
    needsCameraExt: true,
    blocksJa: [
      `// ※車体底面のスイッチを必ず「TXD」側に切り替える！`,
      `最初だけ {`,
      `  シリアル初期化 (115200bps / 受信バッファ30文字)`,
      `  ESP32カメラ AIモード [色追従：${colorLabel}]`,
      `}`,
      `ずっと {`,
      `  カメラからターゲットX座標と大きさを取得`,
      `  もし (左にある) → Tinybit 左旋回 速度 [${Math.round(p.speed * 0.8)}]`,
      `  もし (右にある) → Tinybit 右旋回 速度 [${Math.round(p.speed * 0.8)}]`,
      `  もし (中央＆遠い) → Tinybit 前進 速度 [${p.speed}]`,
      `  もし (中央＆近い) → Tinybit 停止`,
      `}`,
    ],
    javascript: `// 拡張機能1(本体): ${TINYBIT_EXTENSIONS.carUrl}
// 拡張機能2(カメラ): ${TINYBIT_EXTENSIONS.cameraUrl}
// ★重要: Tiny:bit Plus 底面のスイッチを「TXD」側にして実行！

serial.setRxBufferSize(30)
Tinybit.RGB_Car_Big(${lightEnum})

// ※カメラ拡張で受信した色認識座標 (cx: 0〜320, area: 大きさ) に応じて追尾
function followTarget(cx: number, area: number) {
    if (area <= 0) {
        Tinybit.CarCtrlSpeed(Tinybit.CarState.Car_SpinRight, ${Math.round(p.speed * 0.65)})
    } else if (cx < 120) {
        Tinybit.CarCtrlSpeed(Tinybit.CarState.Car_SpinLeft, ${Math.round(p.speed * 0.8)})
    } else if (cx > 200) {
        Tinybit.CarCtrlSpeed(Tinybit.CarState.Car_SpinRight, ${Math.round(p.speed * 0.8)})
    } else if (area < 60) {
        Tinybit.CarCtrlSpeed(Tinybit.CarState.Car_Run, ${p.speed})
    } else {
        Tinybit.CarCtrl(Tinybit.CarState.Car_Stop)
    }
}`,
  };
}
