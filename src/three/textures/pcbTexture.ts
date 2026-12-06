import * as THREE from 'three';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  RING_HOLE_RADIUS,
  RING_PIN_X,
  RING_PIN_Y,
} from '../../data/parts';

export interface PcbTextureSet {
  frontMap: THREE.CanvasTexture;
  frontRoughnessMap: THREE.CanvasTexture;
  backMap: THREE.CanvasTexture;
  backRoughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

const TEX_W = 1536;
const TEX_H = Math.round(TEX_W * (BOARD_HEIGHT / BOARD_WIDTH)); // 1241

/** 表面ワールド座標 (bx, by) -> Front Canvas ピクセル (px, py) */
function frontToPx(bx: number, by: number): [number, number] {
  const u = (bx + BOARD_WIDTH / 2) / BOARD_WIDTH;
  const v = (by + BOARD_HEIGHT / 2) / BOARD_HEIGHT;
  return [u * TEX_W, (1 - v) * TEX_H];
}

/** 裏面ワールド座標 (bx, by) -> Back Canvas ピクセル (px, py) (Y軸180度回転面用) */
function backToPx(bx: number, by: number): [number, number] {
  const u = (-bx + BOARD_WIDTH / 2) / BOARD_WIDTH;
  const v = (by + BOARD_HEIGHT / 2) / BOARD_HEIGHT;
  return [u * TEX_W, (1 - v) * TEX_H];
}

function scaleX(w: number): number {
  return (w / BOARD_WIDTH) * TEX_W;
}

function scaleY(h: number): number {
  return (h / BOARD_HEIGHT) * TEX_H;
}

/** 金メッキ（ENIG）グラデーションを作成 */
function createGoldGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#D4A12A');
  g.addColorStop(0.3, '#F3CD5F');
  g.addColorStop(0.55, '#E4B33D');
  g.addColorStop(0.8, '#F8DC7A');
  g.addColorStop(1, '#C6921F');
  return g;
}

/** PCBのソルダーマスク下に見える微細な銅配線トレースを描く */
function drawTracePath(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  width = 5,
  color = '#1D2735'
) {
  if (points.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i][0], points[i][1]);
  }
  ctx.stroke();
  ctx.restore();
}

/** 小さなビア（スルーホール）を描く */
function drawVia(ctx: CanvasRenderingContext2D, x: number, y: number, r = 5.5) {
  ctx.save();
  ctx.fillStyle = '#C9A14A';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0D1218';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** エッジコネクタ（25本端子＋5つの大型リングパッド）を描画 */
function drawEdgeConnector(
  colorCtx: CanvasRenderingContext2D,
  roughCtx: CanvasRenderingContext2D,
  side: 'front' | 'back'
) {
  const toPx = side === 'front' ? frontToPx : backToPx;
  const goldGrad = createGoldGradient(colorCtx, 0, TEX_H * 0.72, TEX_W, TEX_H);

  // エッジコネクタの水平区切りライン
  const [, topLineY] = toPx(0, -1.21);
  colorCtx.save();
  colorCtx.strokeStyle = 'rgba(241, 245, 249, 0.42)';
  colorCtx.lineWidth = 3;
  colorCtx.beginPath();
  colorCtx.moveTo(scaleX(0.18), topLineY);
  colorCtx.lineTo(TEX_W - scaleX(0.18), topLineY);
  colorCtx.stroke();
  colorCtx.restore();

  // 20本の細い金色フィンガー（5つの大型リングと合わせてちょうど25ピン！）
  const narrowXs = [
    -2.38,
    -1.61, -1.51, -1.41, -1.31,
    -0.65, -0.57, -0.49, -0.41, -0.33,
    0.33, 0.41, 0.49, 0.57, 0.65,
    1.31, 1.41, 1.51, 1.61,
    2.38,
  ];
  const fingerW = scaleX(0.055);
  const [, fingerTopY] = toPx(0, -1.24);
  const fingerH = TEX_H - fingerTopY;

  for (const nx of narrowXs) {
    const [px] = toPx(nx, -1.62);
    colorCtx.fillStyle = goldGrad;
    colorCtx.beginPath();
    colorCtx.roundRect(px - fingerW / 2, fingerTopY, fingerW, fingerH, [4, 4, 0, 0]);
    colorCtx.fill();

    // Roughness map: 金属は光沢(暗い値=0.22)
    roughCtx.fillStyle = '#383838';
    roughCtx.fillRect(px - fingerW / 2, fingerTopY, fingerW, fingerH);
  }

  // 5つの大型リング端子（0, 1, 2, 3V, GND）
  const rings: Array<{ x: number; label: string }> = [
    { x: RING_PIN_X.p0, label: '0' },
    { x: RING_PIN_X.p1, label: '1' },
    { x: RING_PIN_X.p2, label: '2' },
    { x: RING_PIN_X.v3, label: '3V' },
    { x: RING_PIN_X.gnd, label: 'GND' },
  ];

  const padW = scaleX(0.5);
  const ringR = scaleX(RING_HOLE_RADIUS + 0.085);
  const [, padTopY] = toPx(0, -1.26);

  for (const ring of rings) {
    const [cx, cy] = toPx(ring.x, RING_PIN_Y);
    colorCtx.fillStyle = goldGrad;
    // 下辺まで伸びる幅広の金色パッド
    colorCtx.beginPath();
    colorCtx.roundRect(cx - padW / 2, padTopY + 14, padW, TEX_H - padTopY, [18, 18, 0, 0]);
    colorCtx.fill();

    // 穴の周囲のリング
    colorCtx.beginPath();
    colorCtx.arc(cx, cy, ringR, 0, Math.PI * 2);
    colorCtx.fill();

    // 微妙な内周シャドウ
    colorCtx.strokeStyle = 'rgba(120, 82, 12, 0.55)';
    colorCtx.lineWidth = 4;
    colorCtx.beginPath();
    colorCtx.arc(cx, cy, scaleX(RING_HOLE_RADIUS + 0.02), 0, Math.PI * 2);
    colorCtx.stroke();

    // 光沢マスク
    roughCtx.fillStyle = '#303030';
    roughCtx.fillRect(cx - padW / 2, padTopY + 14, padW, TEX_H - padTopY);
    roughCtx.beginPath();
    roughCtx.arc(cx, cy, ringR, 0, Math.PI * 2);
    roughCtx.fill();

    // 白シルクスクリーン印刷のピン番号ラベル
    colorCtx.save();
    colorCtx.fillStyle = '#F8FAFC';
    colorCtx.font = '700 44px "BIZ UDPGothic", "Inter", system-ui, sans-serif';
    colorCtx.textAlign = 'center';
    colorCtx.textBaseline = 'bottom';
    colorCtx.fillText(ring.label, cx, padTopY - 8);
    colorCtx.restore();
  }
}

/** 表面（FRONT）テクスチャ生成 */
function buildFrontTextures(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = TEX_W;
  colorCanvas.height = TEX_H;
  const ctx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = TEX_W;
  roughCanvas.height = TEX_H;
  const rctx = roughCanvas.getContext('2d')!;

  // 1. マットブラック PCB ベース（ソルダーマスク）
  const bgGrad = ctx.createLinearGradient(0, 0, TEX_W, TEX_H);
  bgGrad.addColorStop(0, '#141A23');
  bgGrad.addColorStop(0.5, '#11161E');
  bgGrad.addColorStop(1, '#161D28');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  // ソルダーマスクのデフォルト粗さ（ややマット 0.68 -> 173）
  rctx.fillStyle = '#ADADAD';
  rctx.fillRect(0, 0, TEX_W, TEX_H);

  // 2. 基板内部の配線パターン（マットマスクの下に透ける微細な銅トレース）
  for (let i = -2; i <= 2; i++) {
    const [sx, sy] = frontToPx(i * 0.34, 0.14 - 0.68);
    const [ex, ey] = frontToPx(i * 0.65, -1.22);
    drawTracePath(ctx, [
      [sx, sy],
      [sx, sy + 70],
      [ex, ey - 30],
      [ex, ey],
    ], 5, '#1B2533');
  }
  // ボタンA・Bへのトレース
  drawTracePath(ctx, [
    frontToPx(-1.82, 0.14),
    frontToPx(-1.82, -0.78),
    frontToPx(-1.46, -1.22),
  ], 5, '#1C2634');
  drawTracePath(ctx, [
    frontToPx(1.82, 0.14),
    frontToPx(1.82, -0.78),
    frontToPx(0.34, -1.22),
  ], 5, '#1C2634');

  // 3. micro:bit V2 象徴のカラフル幾何学コーナーデザイン（左上〜右上）
  ctx.save();
  // 左上の鮮やかなティール・イエロー・コーラルの斜めストライプ
  ctx.fillStyle = '#00D084';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(scaleX(1.38), 0);
  ctx.lineTo(0, scaleY(1.22));
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(scaleX(1.18), 0);
  ctx.lineTo(scaleX(1.52), 0);
  ctx.lineTo(0, scaleY(1.35));
  ctx.lineTo(0, scaleY(1.06));
  ctx.closePath();
  ctx.fill();

  // ドットパターンアクセント（左上）
  ctx.fillStyle = '#0B1117';
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3 - row; col++) {
      ctx.beginPath();
      ctx.arc(58 + col * 36, 58 + row * 36, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 右上のさりげないアクセント三角
  ctx.fillStyle = '#FF4D4F';
  ctx.beginPath();
  ctx.moveTo(TEX_W, 0);
  ctx.lineTo(TEX_W - scaleX(0.95), 0);
  ctx.lineTo(TEX_W, scaleY(0.84));
  ctx.closePath();
  ctx.fill();

  // 右上の小さな「V2」ホワイトバッジ印刷
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 32px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText('V2', TEX_W - 26, 22);
  ctx.restore();

  // 4. 5×5 LEDマトリクスのシルク枠＆フットプリントガイド
  const [ledCx, ledCy] = frontToPx(0, 0.14);
  const ledBoxW = scaleX(1.76);
  const ledBoxH = scaleY(1.76);
  ctx.save();
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.24)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(ledCx - ledBoxW / 2, ledCy - ledBoxH / 2, ledBoxW, ledBoxH, 16);
  ctx.stroke();

  // 25個のSMD LEDフットプリントパッド（分解モード時に基板上にくっきり見える！）
  const pitchX = scaleX(0.34);
  const pitchY = scaleY(0.34);
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const px = ledCx + c * pitchX;
      const py = ledCy + r * pitchY;
      ctx.fillStyle = '#9CA3AF';
      ctx.fillRect(px - 15, py - 8, 9, 16);
      ctx.fillRect(px + 6, py - 8, 9, 16);
    }
  }
  ctx.restore();

  // 5. ボタンA & ボタンB のシルクスクリーン三角形＋文字＋4パッドフットプリント
  const drawButtonSilk = (bx: number, by: number, label: 'A' | 'B') => {
    const [cx, cy] = frontToPx(bx, by);
    // 4つのSMDはんだパッド（分解時に見える）
    ctx.fillStyle = '#B8C2CC';
    const padOffX = 48;
    const padOffY = 36;
    ctx.fillRect(cx - padOffX - 12, cy - padOffY - 9, 24, 18);
    ctx.fillRect(cx + padOffX - 12, cy - padOffY - 9, 24, 18);
    ctx.fillRect(cx - padOffX - 12, cy + padOffY - 9, 24, 18);
    ctx.fillRect(cx + padOffX - 12, cy + padOffY - 9, 24, 18);

    // シルク枠
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 50, cy - 50, 100, 100);

    // ラベル文字（ボタンの上）
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 54px "BIZ UDPGothic", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, cx, cy - 72);

    // micro:bit風のかわいいアクセント三角
    ctx.fillStyle = label === 'A' ? '#00D084' : '#38BDF8';
    ctx.beginPath();
    if (label === 'A') {
      ctx.moveTo(cx - 58, cy + 72);
      ctx.lineTo(cx - 32, cy + 72);
      ctx.lineTo(cx - 58, cy + 98);
    } else {
      ctx.moveTo(cx + 58, cy + 72);
      ctx.lineTo(cx + 32, cy + 72);
      ctx.lineTo(cx + 58, cy + 98);
    }
    ctx.closePath();
    ctx.fill();
  };
  drawButtonSilk(-1.82, 0.14, 'A');
  drawButtonSilk(1.82, 0.14, 'B');

  // 6. タッチロゴ周辺シルク＆金色下地リング
  const [logoX, logoY] = frontToPx(0, 1.48);
  const logoW = scaleX(1.12);
  const logoH = scaleY(0.46);
  ctx.save();
  ctx.strokeStyle = '#E5B94C';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(logoX - logoW / 2, logoY - logoH / 2, logoW, logoH, logoH / 2);
  ctx.stroke();
  rctx.strokeStyle = '#2B2B2B';
  rctx.lineWidth = 14;
  rctx.beginPath();
  rctx.roundRect(logoX - logoW / 2, logoY - logoH / 2, logoW, logoH, logoH / 2);
  rctx.stroke();
  ctx.restore();

  // 7. マイクLED＆集音穴アイコン（タッチロゴの右）
  const [micX, micY] = frontToPx(0.95, 1.44);
  ctx.save();
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 3.5;
  // 小さなマイクシルエット
  ctx.beginPath();
  ctx.roundRect(micX - 10, micY - 26, 20, 30, 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(micX, micY - 4, 18, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(micX, micY + 14);
  ctx.lineTo(micX, micY + 25);
  ctx.moveTo(micX - 12, micY + 25);
  ctx.lineTo(micX + 12, micY + 25);
  ctx.stroke();
  // 集音穴
  ctx.fillStyle = '#05080D';
  ctx.beginPath();
  ctx.arc(micX + 36, micY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#E5B94C';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // 8. 装飾ビア
  drawVia(ctx, ...frontToPx(-1.15, 0.95));
  drawVia(ctx, ...frontToPx(1.15, 0.95));
  drawVia(ctx, ...frontToPx(-1.15, -0.82));
  drawVia(ctx, ...frontToPx(1.15, -0.82));

  // 9. エッジコネクタ描画
  drawEdgeConnector(ctx, rctx, 'front');

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = 4;
  roughnessMap.needsUpdate = true;

  return { map, roughnessMap };
}

/** 裏面（BACK）テクスチャ生成 */
function buildBackTextures(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = TEX_W;
  colorCanvas.height = TEX_H;
  const ctx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = TEX_W;
  roughCanvas.height = TEX_H;
  const rctx = roughCanvas.getContext('2d')!;

  // 1. マットブラック PCB ベース
  const bgGrad = ctx.createLinearGradient(0, 0, TEX_W, TEX_H);
  bgGrad.addColorStop(0, '#131922');
  bgGrad.addColorStop(0.5, '#10151D');
  bgGrad.addColorStop(1, '#161E29');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  rctx.fillStyle = '#ADADAD';
  rctx.fillRect(0, 0, TEX_W, TEX_H);

  // 2. 高密度な基板配線トレース（裏面らしさ！）
  const [cpuX, cpuY] = backToPx(1.18, 0.48);
  const [spkX, spkY] = backToPx(-0.05, 0.16);
  const [usbX, usbY] = backToPx(0, 1.88);
  const [ifX, ifY] = backToPx(-1.36, 0.32);
  const [motX, motY] = backToPx(1.56, -0.46);
  const [batX, batY] = backToPx(-1.92, 1.72);
  const [rstX, rstY] = backToPx(-1.06, 1.66);
  const [micX, micY] = backToPx(0.78, 1.24);

  // CPUから各チップ・エッジピンへ伸びるバス配線
  for (let i = -3; i <= 3; i++) {
    drawTracePath(
      ctx,
      [
        [cpuX + i * 16, cpuY + 60],
        [cpuX + i * 16, cpuY + 185 + Math.abs(i) * 14],
        [cpuX + i * 48, TEX_H - 360],
      ],
      4,
      '#1C2736'
    );
  }
  drawTracePath(ctx, [[cpuX, cpuY], [micX, micY], [usbX, usbY + 80]], 4.5, '#1E2A3B');
  drawTracePath(ctx, [[usbX, usbY + 90], [ifX - 30, ifY - 120], [ifX, ifY]], 5, '#1E2A3B');
  drawTracePath(ctx, [[batX, batY + 80], [rstX, rstY + 95], [usbX + 80, usbY + 120]], 6, '#222F42');
  drawTracePath(ctx, [[cpuX, cpuY + 70], [motX, motY]], 4.5, '#1E2A3B');
  drawTracePath(ctx, [[cpuX + 55, cpuY + 15], [spkX - 80, spkY]], 5, '#1E2A3B');

  // 3. BLE 2.4GHz 金メッキ PCBメアンダアンテナ（裏面左上 = +X, +Y）
  const [antX, antY] = backToPx(1.82, 1.38);
  const goldGrad = createGoldGradient(ctx, antX - 140, antY - 110, antX + 140, antY + 110);
  ctx.save();
  ctx.translate(antX, antY);
  ctx.rotate(-Math.PI / 5.5);
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 14;
  ctx.lineCap = 'square';
  ctx.lineJoin = 'miter';
  ctx.beginPath();
  ctx.moveTo(-110, 42);
  ctx.lineTo(-110, -40);
  ctx.lineTo(-64, -40);
  ctx.lineTo(-64, 34);
  ctx.lineTo(-18, 34);
  ctx.lineTo(-18, -40);
  ctx.lineTo(28, -40);
  ctx.lineTo(28, 34);
  ctx.lineTo(76, 34);
  ctx.lineTo(76, -40);
  ctx.lineTo(116, -40);
  ctx.stroke();

  // 光沢マップにもアンテナ反映
  rctx.save();
  rctx.translate(antX, antY);
  rctx.rotate(-Math.PI / 5.5);
  rctx.strokeStyle = '#2A2A2A';
  rctx.lineWidth = 18;
  rctx.beginPath();
  rctx.moveTo(-110, 42);
  rctx.lineTo(-110, -40);
  rctx.lineTo(-64, -40);
  rctx.lineTo(-64, 34);
  rctx.lineTo(-18, 34);
  rctx.lineTo(-18, -40);
  rctx.lineTo(28, -40);
  rctx.lineTo(28, 34);
  rctx.lineTo(76, 34);
  rctx.lineTo(76, -40);
  rctx.lineTo(116, -40);
  rctx.stroke();
  rctx.restore();
  ctx.restore();

  // 4. 各パーツのSMDフットプリント＆シルク枠（分解モード時に基板に現れる！）
  // 4a. CPU（斜め45° QFNパッド）
  ctx.save();
  ctx.translate(cpuX, cpuY);
  ctx.rotate(Math.PI / 4);
  const cpuS = scaleX(0.74);
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(-cpuS / 2, -cpuS / 2, cpuS, cpuS);
  ctx.fillStyle = '#9AA5B4';
  // QFN 4辺のピンパッド
  for (let i = -5; i <= 5; i++) {
    const off = i * 16;
    ctx.fillRect(off - 4, -cpuS / 2 - 8, 8, 16);
    ctx.fillRect(off - 4, cpuS / 2 - 8, 8, 16);
    ctx.fillRect(-cpuS / 2 - 8, off - 4, 16, 8);
    ctx.fillRect(cpuS / 2 - 8, off - 4, 16, 8);
  }
  // センターサーマルパッド
  ctx.fillStyle = '#B89B4D';
  ctx.fillRect(-cpuS * 0.28, -cpuS * 0.28, cpuS * 0.56, cpuS * 0.56);
  ctx.restore();

  // 4b. スピーカー（中央ひし形枠）
  ctx.save();
  ctx.translate(spkX, spkY);
  ctx.rotate(Math.PI / 4);
  const spkS = scaleX(0.92);
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.48)';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(-spkS / 2, -spkS / 2, spkS, spkS);
  ctx.fillStyle = '#C7D0DA';
  ctx.fillRect(-spkS / 2 + 12, -26, 22, 52);
  ctx.fillRect(spkS / 2 - 34, -26, 22, 52);
  ctx.restore();

  // 4c. MEMSマイクフットプリント
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(micX - 58, micY - 40, 116, 80);
  ctx.fillStyle = '#D4AF37';
  ctx.beginPath();
  ctx.arc(micX, micY, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#070B10';
  ctx.beginPath();
  ctx.arc(micX, micY, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4d. 加速度・コンパスセンサーフットプリント＋コンパスローズ模様
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.5)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(motX - 36, motY - 36, 72, 72);
  ctx.fillStyle = '#A8B3C1';
  for (let i = -1; i <= 1; i++) {
    ctx.fillRect(motX + i * 16 - 4, motY - 42, 8, 12);
    ctx.fillRect(motX + i * 16 - 4, motY + 30, 8, 12);
  }
  // 小さな方位アイコン
  ctx.strokeStyle = 'rgba(0, 208, 132, 0.65)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(motX - 66, motY, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#00D084';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', motX - 66, motY);
  ctx.restore();

  // 4e. USB・電池コネクタ・リセットボタンのフットプリント枠
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.48)';
  ctx.lineWidth = 3;
  ctx.strokeRect(usbX - 115, usbY - 65, 230, 130);
  ctx.strokeRect(batX - 96, batY - 72, 192, 144);
  ctx.strokeRect(rstX - 54, rstY - 38, 108, 76);

  // 5. 本物のmicro:bit V2裏面にある金色テストパッド＆シルクスクリーン解説表記
  const testPads: Array<[number, number]> = [
    [0.55, 1.56],
    [-0.55, 1.56],
    [1.68, 0.96],
    [-1.78, -0.35],
    [-1.56, -0.35],
    [-1.34, -0.35],
    [0.72, -0.78],
    [-0.72, -0.78],
  ];
  for (const [bx, by] of testPads) {
    const [tx, ty] = backToPx(bx, by);
    ctx.fillStyle = '#E5B94C';
    ctx.beginPath();
    ctx.arc(tx, ty, 13, 0, Math.PI * 2);
    ctx.fill();
    rctx.fillStyle = '#2A2A2A';
    rctx.beginPath();
    rctx.arc(tx, ty, 13, 0, Math.PI * 2);
    rctx.fill();
  }

  // 6. 裏面シルクスクリーン文字（公式V2準拠）
  const drawSilkLabel = (text: string, bx: number, by: number, size = 24, align: CanvasTextAlign = 'center') => {
    const [x, y] = backToPx(bx, by);
    ctx.save();
    ctx.fillStyle = 'rgba(241, 245, 249, 0.86)';
    ctx.font = `700 ${size}px "BIZ UDPGothic", "Inter", system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  };

  drawSilkLabel('BLE ANTENNA', 1.75, 0.92, 22);
  drawSilkLabel('USB', 0, 1.44, 24);
  drawSilkLabel('RESET', -1.06, 1.32, 22);
  drawSilkLabel('BATTERY', -1.92, 1.18, 22);
  drawSilkLabel('3V', -1.92, 0.96, 20);
  drawSilkLabel('MIC', 0.78, 1.54, 20);
  drawSilkLabel('PROCESSOR', 1.18, -0.05, 21);
  drawSilkLabel('SPEAKER', -0.05, -0.58, 22);
  drawSilkLabel('INTERFACE', -1.36, -0.14, 20);
  drawSilkLabel('COMPASS & ACCEL', 1.45, -0.84, 19);

  // 公式風 BBC micro:bit V2 ロゴ印刷（裏面右下寄り）
  const [bbcX, bbcY] = backToPx(-1.12, -0.88);
  ctx.save();
  ctx.fillStyle = '#F8FAFC';
  // BBC の3つの白四角
  ['B', 'B', 'C'].forEach((ch, idx) => {
    const rx = bbcX - 66 + idx * 34;
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(rx, bbcY - 16, 28, 28);
    ctx.fillStyle = '#11161E';
    ctx.font = '800 22px "Inter", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, rx + 14, bbcY - 1);
  });
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 28px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('micro:bit V2', bbcX + 46, bbcY - 1);
  ctx.restore();

  // 7. 裏面エッジコネクタ描画（GND, 3V, 2, 1, 0 の順で表面穴と完全一致！）
  drawEdgeConnector(ctx, rctx, 'back');

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = 4;
  roughnessMap.needsUpdate = true;

  return { map, roughnessMap };
}

/** 表裏すべてのプロシージャルPCBテクスチャを一括生成 */
export function createPcbTextures(): PcbTextureSet {
  const front = buildFrontTextures();
  const back = buildBackTextures();
  return {
    frontMap: front.map,
    frontRoughnessMap: front.roughnessMap,
    backMap: back.map,
    backRoughnessMap: back.roughnessMap,
    dispose: () => {
      front.map.dispose();
      front.roughnessMap.dispose();
      back.map.dispose();
      back.roughnessMap.dispose();
    },
  };
}
