import type { MicrobitPart, PartId } from '../types/microbit';

/**
 * BBC micro:bit V2 寸法定数 (10mm = 1.0 unit)
 * 実寸: 52mm x 42mm x 1.6mm
 */
export const BOARD_WIDTH = 5.2;
export const BOARD_HEIGHT = 4.2;
export const BOARD_THICKNESS = 0.16;
export const FRONT_Z = BOARD_THICKNESS / 2; // +0.08
export const BACK_Z = -BOARD_THICKNESS / 2; // -0.08

/** 5つの大型リング端子のX座標（表面から見て左から 0, 1, 2, 3V, GND） */
export const RING_PIN_X = {
  p0: -1.96,
  p1: -0.98,
  p2: 0.0,
  v3: 0.98,
  gnd: 1.96,
} as const;

export const RING_PIN_Y = -1.62;
export const RING_HOLE_RADIUS = 0.2;

export const MICROBIT_PARTS: MicrobitPart[] = [
  // ======================== FRONT (+Z) ========================
  {
    id: 'led-matrix',
    name: '5×5 LEDマトリクス',
    shortName: 'LEDマトリクス',
    englishName: '5×5 Red LED Display & Light Sensor',
    side: 'front',
    category: 'output',
    isV2New: false,
    summary: '25個の赤いLEDで文字・絵を表示し、明るさも測れるよ。',
    description:
      'たて5個×よこ5個の小さな発光ダイオード（LED）が並んでいます。文字やアイコンを光らせるだけでなく、まわりの明るさを感じる光センサーの役目もこなします。',
    examples: [
      'ハートやスマイル、スコアの数字を表示する',
      '暗くなったら自動ライトをつける明るさセンサーに使う',
    ],
    trivia:
      '実はLEDは「光を出す」だけでなく、光が当たるとわずかな電気をつくる性質があり、それを応用して明るさを測っています！',
    glossary: [
      { term: 'LED', reading: 'エルイーディー', meaning: '電気を流すと光る小さな部品（発光ダイオード）。' },
      { term: 'マトリクス', meaning: 'たて・よこに格子状に並んだ配列のこと。' },
    ],
    position: [0, 0.14, FRONT_Z],
    footprintSize: [1.62, 1.62, 0.08],
    focusCamera: [0, 0.25, 4.6],
    assembleable: true,
    trayPosition: [-2.4, -3.25, 0.45],
    assemblyTip: '基板のど真ん中！表面の5×5の白い枠にピタッと置こう。',
  },
  {
    id: 'button-a',
    name: 'ボタン A',
    shortName: 'ボタン A',
    englishName: 'User Button A (Tactile Switch)',
    side: 'front',
    category: 'input',
    isV2New: false,
    summary: '押すとプログラムに合図を送れる左側のスイッチ。',
    description:
      'カチッと押せるタクトスイッチです。「ボタンAが押されたとき」というブロックで、ゲームの操作やカウンターの入力に使います。',
    examples: [
      'じゃんけんゲームやカウンターの入力ボタン',
      'ボタンA＋Bを同時に押してリセット操作する',
    ],
    trivia:
      'ボタンAの信号線はエッジコネクタの「5番ピン（P5）」にもつながっています。',
    glossary: [
      { term: 'タクトスイッチ', meaning: '押している間だけ電気がつながる小さな押しボタン。' },
    ],
    position: [-1.82, 0.14, FRONT_Z],
    footprintSize: [0.64, 0.64, 0.22],
    focusCamera: [-2.3, 0.35, 4.2],
    assembleable: true,
    trayPosition: [-1.25, -3.25, 0.45],
    assemblyTip: '表面の左側、「A」の文字の下にある4つの銀色パッドに置こう。',
  },
  {
    id: 'button-b',
    name: 'ボタン B',
    shortName: 'ボタン B',
    englishName: 'User Button B (Tactile Switch)',
    side: 'front',
    category: 'input',
    isV2New: false,
    summary: '押すとプログラムに合図を送れる右側のスイッチ。',
    description:
      'ボタンAとペアで使う右側のタクトスイッチです。左右の移動操作や「決定／キャンセル」など、2つのボタンを組み合わせると操作の幅が広がります。',
    examples: [
      'キャラクターを右に動かすゲーム操作',
      '音の高さを変えるミニ楽器のけんばん',
    ],
    trivia:
      'ボタンBはエッジコネクタの「11番ピン（P11）」につながっています。',
    glossary: [
      { term: '入力（インプット）', meaning: '人の操作やセンサーの情報をコンピュータに伝えること。' },
    ],
    position: [1.82, 0.14, FRONT_Z],
    footprintSize: [0.64, 0.64, 0.22],
    focusCamera: [2.3, 0.35, 4.2],
    assembleable: true,
    trayPosition: [-0.3, -3.25, 0.45],
    assemblyTip: '表面の右側、「B」の文字の下にぴったり合わせよう。',
  },
  {
    id: 'touch-logo',
    name: '金色のタッチロゴ',
    shortName: 'タッチロゴ',
    englishName: 'Capacitive Touch Logo (V2)',
    side: 'front',
    category: 'input',
    isV2New: true,
    summary: '指でそっとふれるだけで反応する3つ目のボタン（V2新機能）。',
    description:
      'スマホの画面と同じ「静電容量式」のタッチセンサーです。カチッと押し込まなくても、金色のマークに指がふれたことを感じ取ります。',
    examples: [
      'ロボットの頭をなでると喜ぶインタラクション',
      'A・Bボタンに加えた3つ目のスタートボタン',
    ],
    trivia:
      'V1のロゴはただの色つきプリントでしたが、V2から本物の金メッキ電極になりタッチできるようになりました！',
    glossary: [
      { term: '静電容量（せいでんようりょう）', meaning: '指が近づいたときのわずかな電気の変化を読み取るしくみ。' },
    ],
    position: [0, 1.48, FRONT_Z],
    footprintSize: [1.22, 0.56, 0.05],
    focusCamera: [0, 1.8, 3.8],
    assembleable: false,
  },
  {
    id: 'mic-indicator',
    name: 'マイクLED＆集音穴',
    shortName: 'マイクLED',
    englishName: 'Microphone Indicator LED & Sound Port',
    side: 'front',
    category: 'sensor',
    isV2New: true,
    summary: '裏のマイクに音を通す穴と、録音中を知らせる赤いランプ。',
    description:
      'タッチロゴのすぐ右にある小さな穴から、表面の音を裏側にあるMEMSマイクへ届けます。プログラムがマイクを使っている間は、マイクマークのLEDが赤く点灯します。',
    examples: [
      '手をポンとたたいたらLEDの絵が変わるプログラム',
      '声の大きさメーター（音量チェッカー）',
    ],
    trivia:
      'プライバシーを守るため、マイクがオンのときだけ赤いランプが光る安心設計になっています。',
    glossary: [
      { term: 'インジケーター', meaning: '動作しているかどうかを光で教えてくれる表示ランプ。' },
    ],
    position: [0.95, 1.44, FRONT_Z],
    footprintSize: [0.46, 0.42, 0.06],
    focusCamera: [1.2, 1.75, 3.6],
    assembleable: false,
  },
  {
    id: 'edge-connector',
    name: '25ピン エッジコネクタ',
    shortName: 'エッジコネクタ',
    englishName: '25-Pin Notched Edge Connector',
    side: 'front',
    category: 'connectivity',
    isV2New: false,
    summary: '外部のLED・モーター・センサーをつなぐ金色の端子列。',
    description:
      '下辺に並ぶ25本の金メッキ端子です。大きな5つの穴（0・1・2・3V・GND）にはワニ口クリップやバナナプラグを直接つなげます。V2ではクリップがすべりにくい「くぼみ（切り欠き）」が付きました。',
    examples: [
      'ワニ口クリップで外部LEDやブザーをつなぐ',
      '拡張ボードに差し込んで25ピンすべてを使う',
    ],
    trivia:
      'V1は下辺がまっすぐでしたが、V2は5つのくぼみがついたギザギザ形で見分けられます！',
    glossary: [
      { term: 'GPIO', reading: 'ジーピーアイオー', meaning: 'プログラムで入力にも出力にも使える万能ピン。' },
      { term: 'GND', reading: 'グラウンド', meaning: '電気の基準（0V・マイナス極）。回路のゴール地点。' },
    ],
    position: [0, -1.62, FRONT_Z],
    footprintSize: [4.7, 0.88, 0.18],
    focusCamera: [0, -1.9, 4.7],
    assembleable: false,
  },

  // ======================== BACK (-Z) ========================
  // ※ 裏面を正面から見たとき：画面左が +X、画面右が -X
  {
    id: 'cpu-nrf52833',
    name: 'メインCPU「nRF52833」',
    shortName: 'メインCPU',
    englishName: 'Nordic nRF52833 (ARM Cortex-M4)',
    side: 'back',
    category: 'processor',
    isV2New: true,
    summary: 'すべての計算とプログラムを実行するmicro:bitの「頭脳」。',
    description:
      '32ビットのARM Cortex-M4プロセッサ（64MHz）です。V1より計算が4倍速く、メモリ（RAM）は8倍の128KBに大幅パワーアップ！チップの中に温度センサーと無線回路も入っています。',
    examples: [
      'MakeCodeやPythonで作ったプログラムを実行する',
      '内蔵の温度センサーで部屋の気温を測る',
    ],
    trivia:
      'ななめ45度に傾けて実装されているのは、まわりの配線パターンを最短距離でつなぐためのプロの設計テクです！',
    glossary: [
      { term: 'CPU', reading: 'シーピーユー', meaning: '命令を計算して各部品に指示を出すコンピュータの頭脳。' },
      { term: 'RAM', reading: 'ラム', meaning: 'プログラム実行中にデータをおぼえておく作業机。' },
    ],
    position: [1.18, 0.48, BACK_Z],
    footprintSize: [0.78, 0.78, 0.1],
    rotationZ: Math.PI / 4,
    focusCamera: [1.5, 0.6, -4.1],
    assembleable: true,
    trayPosition: [0.75, -3.25, 0.45],
    assemblyTip: '裏面の左側（斜め45度のひし形パッド）にCPUをはんだ付けしよう！',
  },
  {
    id: 'speaker',
    name: '内蔵スピーカー',
    shortName: 'スピーカー',
    englishName: 'On-board Magnetic Speaker (V2)',
    side: 'back',
    category: 'output',
    isV2New: true,
    summary: 'イヤホンなしでメロディや効果音を鳴らせる（V2新機能）。',
    description:
      '裏面の中央にある八角形に近い黒くて背の高い部品です。磁石とコイルで振動板をゆらし、ドレミの音楽や「ハッピー」「ビープ」などの効果音をそのまま再生できます。',
    examples: [
      'タイマー終了アラームやゲームのBGMを鳴らす',
      'ボタンを押すとドレミが鳴るミニ電子ピアノ',
    ],
    trivia:
      'V1では音を鳴らすためにワニ口クリップで外部イヤホンをつなぐ必要がありましたが、V2は単体ですぐ音が鳴ります！',
    glossary: [
      { term: '周波数（Hz）', reading: 'しゅうはすう・ヘルツ', meaning: '1秒間に何回ふるえるか。大きいほど高い音になる。' },
    ],
    position: [-0.05, 0.16, BACK_Z],
    footprintSize: [0.98, 0.98, 0.34],
    rotationZ: Math.PI / 4,
    focusCamera: [-0.1, 0.2, -4.2],
    assembleable: true,
    trayPosition: [1.95, -3.25, 0.45],
    assemblyTip: '裏面の中央にある一番大きなひし形スペースがスピーカーだよ。',
  },
  {
    id: 'microphone',
    name: 'MEMSマイク',
    shortName: 'MEMSマイク',
    englishName: 'MEMS Microphone (V2)',
    side: 'back',
    category: 'sensor',
    isV2New: true,
    summary: '拍手や声の大きさを電気信号に変える超小型マイク（V2新機能）。',
    description:
      'CPUとUSBポートの間にある銀色の小さな金属ケースです。表面の小さな穴から入ってきた空気のふるえ（音）を感じ取り、0〜255の音量データとしてプログラムに渡します。',
    examples: [
      '大きな声や拍手に反応して動くロボット',
      '教室のうるささをLEDで知らせる音量モニター',
    ],
    trivia:
      'MEMS（メムス）は半導体技術で作るミクロン単位の超精密センサー。スマートフォンにも入っています。',
    glossary: [
      { term: 'MEMS', reading: 'メムス', meaning: '超小型の電子部品と機械構造を1チップにまとめた技術。' },
    ],
    position: [0.78, 1.24, BACK_Z],
    footprintSize: [0.42, 0.32, 0.12],
    focusCamera: [0.95, 1.45, -3.7],
    assembleable: true,
    trayPosition: [-2.1, -3.25, -0.55],
    assemblyTip: '裏面のCPUのななめ上（USBポート寄り）の小さな長方形に置こう。',
  },
  {
    id: 'motion-sensor',
    name: '加速度＆コンパスセンサー',
    shortName: '動きセンサー',
    englishName: '3-Axis Accelerometer & Magnetometer (LSM303AGR)',
    side: 'back',
    category: 'sensor',
    isV2New: false,
    summary: '傾き・揺れ・落下と、北の方角（磁力）を測る小さなチップ。',
    description:
      'X・Y・Zの3方向の動きを感じる「加速度センサー」と、地球や磁石の磁力を感じる「磁気センサー（コンパス）」が1つの極小チップに入っています。',
    examples: [
      '「ゆさぶられたとき」にサイコロの目を出す',
      '北の方向を矢印でさし示すデジタル方位磁針',
    ],
    trivia:
      '基板の上ではとても小さい米粒サイズですが、3軸の傾きと磁力を同時に読み取るすごいパーツです！',
    glossary: [
      { term: '加速度（かそくど）', meaning: 'スピードの変化や重力の向き。傾きや「揺れ」がわかる。' },
    ],
    position: [1.56, -0.46, BACK_Z],
    footprintSize: [0.34, 0.34, 0.08],
    focusCamera: [1.85, -0.55, -3.6],
    assembleable: true,
    trayPosition: [-1.15, -3.25, -0.55],
    assemblyTip: '裏面の左下（CPUの斜め下）の小さな四角いマークを探そう。',
  },
  {
    id: 'ble-antenna',
    name: '無線・Bluetoothアンテナ',
    shortName: '無線アンテナ',
    englishName: '2.4GHz Radio / Bluetooth 5.0 PCB Antenna',
    side: 'back',
    category: 'connectivity',
    isV2New: false,
    summary: '電波を送受信して、他のmicro:bitやスマホと通信するアンテナ。',
    description:
      '裏面左上の斜めの金色パターンがアンテナそのものです。2.4GHz帯の電波を使い、micro:bitどうしの「無線グループ通信」や、スマホ・タブレットとのBluetooth 5.0接続を行います。',
    examples: [
      '2台のmicro:bitでメッセージやラジコン指令を送る',
      'タブレットからケーブルなしでプログラムを転送する',
    ],
    trivia:
      '部品をはんだ付けせず、基板の銅パターンそのものを精密な長さのジグザグ形にしてアンテナにしています！',
    glossary: [
      { term: 'Bluetooth 5.0', reading: 'ブルートゥース', meaning: '省電力でスマホやPCと無線通信できる規格。' },
    ],
    position: [1.82, 1.38, BACK_Z],
    footprintSize: [1.05, 0.82, 0.04],
    focusCamera: [2.1, 1.65, -3.8],
    assembleable: false,
  },
  {
    id: 'usb-port',
    name: 'マイクロUSBポート',
    shortName: 'USBポート',
    englishName: 'Micro-USB Connector (Data & 5V Power)',
    side: 'back',
    category: 'power',
    isV2New: false,
    summary: 'PCとつないでプログラムを書き込み、5V電源をもらう差し込み口。',
    description:
      '裏面の上端中央にある銀色のコネクタです。パソコンとUSBケーブルでつなぐとUSBメモリのように認識され、作ったプログラムを書き込めます。両脇に赤（電源）と黄（通信）の状態LEDがあります。',
    examples: [
      'パソコンからMakeCodeのプログラムを書き込む',
      'シリアル通信でセンサーの値をPC画面にグラフ表示する',
    ],
    trivia:
      'USBから届く5Vの電気は、基板内の電源レギュレータで安全な3.3Vに下げてからCPUに供給されます。',
    glossary: [
      { term: 'レギュレータ', meaning: '電圧をちょうどよい一定値（3.3Vなど）に整える回路。' },
    ],
    position: [0, 1.88, BACK_Z],
    footprintSize: [0.82, 0.56, 0.3],
    focusCamera: [0, 2.25, -4.0],
    assembleable: true,
    trayPosition: [-0.05, -3.25, -0.55],
    assemblyTip: '裏面の上のふち、ど真ん中のUSBポート位置にはんだ付けしよう！',
  },
  {
    id: 'battery-jst',
    name: '電池ボックス用コネクタ',
    shortName: '電池コネクタ',
    englishName: 'JST-PH 2-Pin Battery Connector (3V)',
    side: 'back',
    category: 'power',
    isV2New: false,
    summary: '単4電池2本（3V）をつないで持ち歩いて動かせる電源ソケット。',
    description:
      '裏面右上の白いソケット（JST-PH型）です。単4乾電池2本を入れた電池ボックスを差し込むと、USBケーブルを外しても好きな場所へ持ち歩いて動かせます。',
    examples: [
      'ロボットカーや万歩計を作って持ち歩く',
      '野外で温度や方角を計測する',
    ],
    trivia:
      '抜くときはコードを引っぱらず、白いプラグ本体をつまんで左右に少しずつゆらすと安全に外せます！',
    glossary: [
      { term: '3V（ボルト）', meaning: '単4乾電池2本（1.5V×2）の電圧。micro:bitにぴったり。' },
    ],
    position: [-1.92, 1.72, BACK_Z],
    footprintSize: [0.76, 0.6, 0.44],
    focusCamera: [-2.2, 2.05, -4.0],
    assembleable: true,
    trayPosition: [1.15, -3.25, -0.55],
    assemblyTip: '裏面の右上（リセットボタンのさらに右）の白いソケット位置だよ。',
  },
  {
    id: 'reset-button',
    name: 'リセット＆電源ボタン',
    shortName: 'リセットボタン',
    englishName: 'Reset & Power Sleep Button (V2)',
    side: 'back',
    category: 'input',
    isV2New: true,
    summary: '短押しで再スタート、長押しで電源オフ（スリープ）にできる！',
    description:
      'USBポートの右となりにある小さな押しボタンです。1回押すとプログラムを最初からやり直します。V2では約3〜4秒長押しすると電源を切って電池を節約できる機能が加わりました。',
    examples: [
      'ゲームの最初からもう一度スタートしたいとき',
      '電池ボックスをつないだまま電源を切りたいとき（長押し）',
    ],
    trivia:
      '電源を切ったあともう1回ポチッと押すと、すぐにスリープから目覚めて動き出します。',
    glossary: [
      { term: 'スリープモード', meaning: '電気をほとんど使わずに休んで待つ省エネ状態。' },
    ],
    position: [-1.06, 1.66, BACK_Z],
    footprintSize: [0.46, 0.36, 0.18],
    focusCamera: [-1.25, 1.95, -3.7],
    assembleable: true,
    trayPosition: [2.25, -3.25, -0.55],
    assemblyTip: '裏面のUSBポートと電池コネクタの間にある小さなスイッチ位置だよ。',
  },
  {
    id: 'interface-chip',
    name: 'USBインターフェースチップ',
    shortName: 'USBチップ',
    englishName: 'USB Interface MCU (KL27Z / nRF52820)',
    side: 'back',
    category: 'processor',
    isV2New: false,
    summary: 'パソコンからのUSB通信を受け取り、メインCPUへ書き込む係。',
    description:
      'スピーカーの右がわ（裏面）にある専用の補助マイコンです。パソコンとのUSB接続を管理し、ドラッグ＆ドロップやWebUSBで受け取ったプログラムをメインCPUへ安全に転送します。',
    examples: [
      'パソコンにつないだとき「MICROBIT」ドライブとして表示する',
      '1クリックでMakeCodeから直接書き込む（WebUSB）',
    ],
    trivia:
      'micro:bitには実は「メインCPU」と「USB専用の補助CPU」の2つのマイコンが載っているんです！',
    glossary: [
      { term: 'インターフェース', meaning: 'ちがう機械どうしをつないで通訳してくれる橋渡し役。' },
    ],
    position: [-1.36, 0.32, BACK_Z],
    footprintSize: [0.56, 0.56, 0.09],
    focusCamera: [-1.6, 0.4, -4.0],
    assembleable: false,
  },
];

export const PARTS_BY_ID: Record<PartId, MicrobitPart> = MICROBIT_PARTS.reduce(
  (acc, part) => {
    acc[part.id] = part;
    return acc;
  },
  {} as Record<PartId, MicrobitPart>
);

export const ASSEMBLEABLE_PART_IDS: PartId[] = MICROBIT_PARTS.filter((p) => p.assembleable).map(
  (p) => p.id
);

export const CATEGORY_META: Record<
  MicrobitPart['category'],
  { label: string; badgeClass: string }
> = {
  input: { label: '入力', badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  output: { label: '出力', badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
  processor: { label: '頭脳・制御', badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  sensor: { label: 'センサー', badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  power: { label: '電源・USB', badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/30' },
  connectivity: { label: '通信・端子', badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/30' },
};
