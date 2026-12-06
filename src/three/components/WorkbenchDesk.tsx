import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  BB_DEPTH,
  BB_HEIGHT,
  BB_POS,
  BB_WIDTH,
  DESK_Y,
  WB_BOARD_POS,
} from '../workbenchLayout';
import { BOARD_HEIGHT, BOARD_WIDTH } from '../../data/parts';

const MAT_W = 24; // 240mm = 24cm
const MAT_D = 15; // 150mm = 15cm

/** ESD静電気対策カッティングマット（1cm方眼＋実寸定規付き）のCanvasテクスチャ */
function createEsdMatTexture(): THREE.CanvasTexture {
  const cw = 1024;
  const ch = Math.round(cw * (MAT_D / MAT_W));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;

  const pxPerCm = cw / MAT_W;

  // 1. リアルな静電気対策グリーンティール下地
  const grad = ctx.createLinearGradient(0, 0, 0, ch);
  grad.addColorStop(0, '#103B36');
  grad.addColorStop(0.5, '#134640');
  grad.addColorStop(1, '#0F3632');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cw, ch);

  // 2. 細かい5mmグリッド（薄め）
  ctx.strokeStyle = 'rgba(180, 240, 225, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= MAT_W * 2; x++) {
    const px = x * (pxPerCm / 2);
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, ch);
    ctx.stroke();
  }
  for (let y = 0; y <= MAT_D * 2; y++) {
    const py = y * (pxPerCm / 2);
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(cw, py);
    ctx.stroke();
  }

  // 3. 1cm (10mm) メイングリッド
  ctx.strokeStyle = 'rgba(190, 250, 235, 0.26)';
  ctx.lineWidth = 1.4;
  for (let cm = 1; cm < MAT_W; cm++) {
    const px = cm * pxPerCm;
    ctx.beginPath();
    ctx.moveTo(px, pxPerCm * 0.6);
    ctx.lineTo(px, ch - pxPerCm * 0.7);
    ctx.stroke();
  }
  for (let cm = 1; cm < MAT_D; cm++) {
    const py = cm * pxPerCm;
    ctx.beginPath();
    ctx.moveTo(pxPerCm * 0.6, py);
    ctx.lineTo(cw - pxPerCm * 0.6, py);
    ctx.stroke();
  }

  // 4. 外周枠
  ctx.strokeStyle = 'rgba(205, 255, 240, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(pxPerCm * 0.6, pxPerCm * 0.6, cw - pxPerCm * 1.2, ch - pxPerCm * 1.3);

  // 5. 手前エッジの実寸cm定規目盛り（0〜22cm）
  const rulerY = ch - pxPerCm * 0.7;
  ctx.fillStyle = 'rgba(220, 255, 245, 0.85)';
  ctx.strokeStyle = 'rgba(220, 255, 245, 0.7)';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  for (let mm = 0; mm <= 220; mm += 2) {
    const px = pxPerCm * 1.0 + (mm / 10) * pxPerCm;
    const isCm = mm % 10 === 0;
    const tickH = isCm ? 13 : 6;
    ctx.lineWidth = isCm ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(px, rulerY);
    ctx.lineTo(px, rulerY + tickH);
    ctx.stroke();
    if (isCm && mm % 20 === 0) {
      ctx.fillText(`${mm / 10}`, px, rulerY + 24);
    }
  }
  ctx.textAlign = 'right';
  ctx.font = '700 13px "BIZ UDPGothic", sans-serif';
  ctx.fillText('cm (実寸 1:1)', cw - pxPerCm * 0.65, rulerY + 23);

  // 6. 左上ラベル
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(215, 255, 242, 0.7)';
  ctx.font = '800 14px "JetBrains Mono", "BIZ UDPGothic", sans-serif';
  ctx.fillText('ESD WORKBENCH MAT  |  1マス = 10mm (1cm)  |  micro:bit 52×42mm 実寸基準', pxPerCm * 0.75, pxPerCm * 0.44);

  // 7. 基準サイズ比較ガイド
  const refX = pxPerCm * 1.1;
  const refY = ch - pxPerCm * 2.1;
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.5)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(refX, refY);
  ctx.lineTo(refX + pxPerCm * 5.2, refY);
  ctx.moveTo(refX, refY - 6);
  ctx.lineTo(refX, refY + 6);
  ctx.moveTo(refX + pxPerCm * 5.2, refY - 6);
  ctx.lineTo(refX + pxPerCm * 5.2, refY + 6);
  ctx.stroke();
  ctx.fillStyle = 'rgba(250, 204, 21, 0.8)';
  ctx.font = '700 12px "JetBrains Mono", sans-serif';
  ctx.fillText('micro:bit 幅 = 52mm', refX + 4, refY - 7);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** サンハヤト / BB-801 規格 400穴ブレッドボード上面テクスチャ（82mm × 55mm） */
function createBreadboardTexture(): THREE.CanvasTexture {
  const cw = 768;
  const ch = Math.round(cw * (BB_DEPTH / BB_WIDTH));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.75, 0.75);
  const w = 1024;
  const h = Math.round(w * (BB_DEPTH / BB_WIDTH));

  // 白ABS樹脂ベース
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(0, 0, w, h);

  // 外周の微細なベベル影
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  // 電源ライン（上：青−/赤＋、下：青−/赤＋）
  const drawBusLines = (yRed: number, yBlue: number) => {
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(56, yRed);
    ctx.lineTo(w - 56, yRed);
    ctx.stroke();

    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(56, yBlue);
    ctx.lineTo(w - 56, yBlue);
    ctx.stroke();

    ctx.fillStyle = '#EF4444';
    ctx.font = '900 22px monospace';
    ctx.fillText('+', 24, yRed + 8);
    ctx.fillText('+', w - 40, yRed + 8);
    ctx.fillStyle = '#2563EB';
    ctx.fillText('-', 25, yBlue + 7);
    ctx.fillText('-', w - 39, yBlue + 7);
  };

  drawBusLines(34, 118);
  drawBusLines(h - 118, h - 34);

  // 2.54mm ピッチ 30列の穴描画
  const marginX = 68;
  const colStep = (w - marginX * 2) / 29;
  const holeSize = 11;

  const drawHole = (cx: number, cy: number) => {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(cx - holeSize / 2, cy - holeSize / 2, holeSize, holeSize);
    ctx.fillStyle = '#475569';
    ctx.fillRect(cx - holeSize / 2 + 2, cy - holeSize / 2 + 2, holeSize - 4, 2);
  };

  // 上下の電源バス穴（5穴 × 5ブロック = 25穴 × 4列 = 100穴）
  const busRowYs = [58, 92, h - 92, h - 58];
  for (const by of busRowYs) {
    for (let blk = 0; blk < 5; blk++) {
      const startCol = 1 + blk * 6;
      for (let k = 0; k < 5; k++) {
        const col = startCol + k;
        if (col < 30) drawHole(marginX + col * colStep, by);
      }
    }
  }

  // 中央IC溝
  const midY = h / 2;
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(36, midY - 14, w - 72, 28);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, midY - 14, w - 72, 28);

  // 中央 a〜e（上5行）と f〜j（下5行）の30列 = 300穴
  const topRows = [166, 198, 230, 262, 294];
  const botRows = [h - 294, h - 262, h - 230, h - 198, h - 166];
  const rowLabelsTop = ['j', 'i', 'h', 'g', 'f'];
  const rowLabelsBot = ['e', 'd', 'c', 'b', 'a'];

  for (let c = 0; c < 30; c++) {
    const cx = marginX + c * colStep;
    for (const ry of topRows) drawHole(cx, ry);
    for (const ry of botRows) drawHole(cx, ry);
    if (c === 0 || (c + 1) % 5 === 0) {
      ctx.fillStyle = '#64748B';
      ctx.font = '700 15px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(c + 1), cx, 148);
      ctx.fillText(String(c + 1), cx, h - 136);
    }
  }

  ctx.fillStyle = '#64748B';
  ctx.font = '700 15px monospace';
  ctx.textAlign = 'center';
  topRows.forEach((ry, i) => {
    ctx.fillText(rowLabelsTop[i], 36, ry + 5);
    ctx.fillText(rowLabelsTop[i], w - 36, ry + 5);
  });
  botRows.forEach((ry, i) => {
    ctx.fillText(rowLabelsBot[i], 36, ry + 5);
    ctx.fillText(rowLabelsBot[i], w - 36, ry + 5);
  });

  // 中央溝に型番シルク印刷
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BB-801 400-POINT BREADBOARD  82×55mm', w / 2, midY + 5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** リアルな電子工作 実験台（木製ラボデスク＋1cm方眼ESDマット＋micro:bit卓上スタンド＋400穴ブレッドボード＋電池ボックス） */
export const WorkbenchDesk: React.FC = () => {
  const matTex = useMemo(() => createEsdMatTexture(), []);
  const bbTex = useMemo(() => createBreadboardTexture(), []);

  useEffect(() => {
    return () => {
      matTex.dispose();
      bbTex.dispose();
    };
  }, [matTex, bbTex]);

  // USBケーブルの3D曲線（micro:bit上部のmicro-USBポートから机の後方へ自然に沿わせる）
  const usbCableGeo = useMemo(() => {
    const ux = WB_BOARD_POS[0];
    const uy = WB_BOARD_POS[1] + BOARD_HEIGHT / 2 + 0.14;
    const uz = WB_BOARD_POS[2] - 0.12;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ux, uy, uz),
      new THREE.Vector3(ux, uy + 0.65, uz - 0.55),
      new THREE.Vector3(ux - 0.9, DESK_Y + 0.45, uz - 2.3),
      new THREE.Vector3(ux - 1.6, DESK_Y + 0.08, uz - 4.4),
      new THREE.Vector3(ux - 1.8, DESK_Y + 0.06, -7.8),
    ]);
    return new THREE.TubeGeometry(curve, 28, 0.095, 10, false);
  }, []);

  // 電池ボックスからmicro:bit裏面JSTコネクタへの赤黒リード線
  const battWireGeo = useMemo(() => {
    const start = new THREE.Vector3(-5.9, DESK_Y + 0.55, -2.55);
    const mid1 = new THREE.Vector3(-5.0, DESK_Y + 0.95, -3.2);
    const mid2 = new THREE.Vector3(WB_BOARD_POS[0] - 1.7, WB_BOARD_POS[1] + 0.75, WB_BOARD_POS[2] - 0.95);
    const end = new THREE.Vector3(WB_BOARD_POS[0] - 1.45, WB_BOARD_POS[1] + 1.05, WB_BOARD_POS[2] - 0.2);
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([start, mid1, mid2, end]), 20, 0.045, 8, false);
  }, []);

  useEffect(() => {
    return () => {
      usbCableGeo.dispose();
      battWireGeo.dispose();
    };
  }, [usbCableGeo, battWireGeo]);

  const standBaseH = WB_BOARD_POS[1] - BOARD_HEIGHT / 2 - DESK_Y; // ~0.70cm

  return (
    <group>
      {/* 1. 木製ラボ実験台テーブル天板（280×200mm表示領域＋アルミ縁＋スチール脚） */}
      <group position={[0, DESK_Y, 0]}>
        {/* ESD静電気対策マット（24cm × 15cm 実寸1cm方眼） */}
        <mesh position={[0, -0.025, 0]} receiveShadow>
          <boxGeometry args={[MAT_W, 0.05, MAT_D]} />
          <meshStandardMaterial map={matTex} roughness={0.76} metalness={0.05} />
        </mesh>

        {/* 木目調ワークベンチ天板 */}
        <mesh position={[0, -0.38, 0]} receiveShadow>
          <boxGeometry args={[28.5, 0.66, 18.8]} />
          <meshStandardMaterial color="#8B6843" roughness={0.68} metalness={0.04} />
        </mesh>

        {/* 前面・側面のダークアルミ保護フレーム */}
        <mesh position={[0, -0.38, 9.48]}>
          <boxGeometry args={[28.7, 0.72, 0.18]} />
          <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.55} />
        </mesh>
        <mesh position={[0, -0.38, -9.48]}>
          <boxGeometry args={[28.7, 0.72, 0.18]} />
          <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.55} />
        </mesh>

        {/* 四隅のスチール脚（下部へフェード） */}
        {[
          [-12.8, -4.4, -8.2],
          [12.8, -4.4, -8.2],
          [-12.8, -4.4, 8.2],
          [12.8, -4.4, 8.2],
        ].map(([lx, ly, lz], idx) => (
          <mesh key={idx} position={[lx, ly, lz]}>
            <boxGeometry args={[0.75, 7.6, 0.75]} />
            <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.65} />
          </mesh>
        ))}

        {/* 後方の実験台電源タップ＆背板パネル（ラボ感の演出） */}
        <mesh position={[0, 1.35, -8.9]} receiveShadow>
          <boxGeometry args={[28.4, 3.2, 0.28]} />
          <meshStandardMaterial color="#141E2B" roughness={0.7} metalness={0.2} />
        </mesh>
        <mesh position={[0, 2.95, -8.8]}>
          <boxGeometry args={[28.4, 0.12, 0.42]} />
          <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.5} />
        </mesh>
      </group>

      {/* 2. BBC micro:bit V2 専用 卓上アクリル＆エッジホルダスタンド（市販品サイズ準拠） */}
      <group position={[WB_BOARD_POS[0], DESK_Y, WB_BOARD_POS[2]]}>
        {/* ベースプレート（幅 64mm × 奥行 42mm） */}
        <mesh position={[0, 0.14, -0.32]} castShadow receiveShadow>
          <boxGeometry args={[BOARD_WIDTH + 1.2, 0.28, 4.0]} />
          <meshStandardMaterial color="#1B2635" roughness={0.45} metalness={0.3} />
        </mesh>
        {/* 4隅のM3真鍮スペーサーねじ */}
        {[
          [-2.8, -2.0],
          [2.8, -2.0],
          [-2.8, 1.35],
          [2.8, 1.35],
        ].map(([sx, sz], i) => (
          <mesh key={i} position={[sx, 0.3, sz]}>
            <cylinderGeometry args={[0.14, 0.14, 0.08, 14]} />
            <meshStandardMaterial color="#E5B94C" metalness={0.85} roughness={0.25} />
          </mesh>
        ))}
        {/* micro:bitを乗せる左右の透明アクリル支持支柱（下辺5ピンを一切ふさがない設計！） */}
        {[-2.42, 2.42].map((px, i) => (
          <group key={i} position={[px, standBaseH / 2 + 0.28, -0.14]}>
            <mesh castShadow>
              <boxGeometry args={[0.38, standBaseH + 0.55, 0.65]} />
              <meshStandardMaterial color="#38BDF8" transparent opacity={0.42} roughness={0.18} />
            </mesh>
            {/* 後ろ支えリブ */}
            <mesh position={[0, 0.85, -0.58]} rotation={[0.32, 0, 0]} castShadow>
              <boxGeometry args={[0.26, 2.5, 0.22]} />
              <meshStandardMaterial color="#38BDF8" transparent opacity={0.38} roughness={0.2} />
            </mesh>
          </group>
        ))}
        {/* 下辺エッジ受けバー（micro:bit の下端 -2.10 を下から支える） */}
        <mesh position={[0, standBaseH - 0.12, -0.02]} castShadow>
          <boxGeometry args={[BOARD_WIDTH + 0.3, 0.26, 0.42]} />
          <meshStandardMaterial color="#0F172A" roughness={0.5} />
        </mesh>
      </group>

      {/* micro-USB プラグ＆ケーブル */}
      <group position={[WB_BOARD_POS[0], WB_BOARD_POS[1] + BOARD_HEIGHT / 2 + 0.16, WB_BOARD_POS[2] - 0.12]}>
        <mesh castShadow>
          <boxGeometry args={[0.85, 0.58, 0.42]} />
          <meshStandardMaterial color="#1E293B" roughness={0.45} />
        </mesh>
      </group>
      <mesh geometry={usbCableGeo} castShadow>
        <meshStandardMaterial color="#273242" roughness={0.65} />
      </mesh>

      {/* 3. 単4電池×2 電池ボックス（実寸 53×25×13mm = 5.3×2.5×1.3cm・スイッチ付市販品） */}
      <group position={[-7.2, DESK_Y, -1.65]} rotation={[0, 0.22, 0]}>
        <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 1.3, 5.3]} />
          <meshStandardMaterial color="#161C24" roughness={0.55} />
        </mesh>
        {/* 透けて見える2本の単4乾電池 */}
        {[-0.56, 0.56].map((bx, i) => (
          <group key={i} position={[bx, 0.72, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.48, 0.48, 4.3, 18]} />
              <meshStandardMaterial color="#0F172A" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0, -1.4]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.49, 0.49, 1.3, 18]} />
              <meshStandardMaterial color="#F59E0B" roughness={0.35} metalness={0.3} />
            </mesh>
          </group>
        ))}
        {/* 電源スライドスイッチ */}
        <mesh position={[1.26, 0.82, 1.2]}>
          <boxGeometry args={[0.14, 0.24, 0.55]} />
          <meshStandardMaterial color="#EF4444" roughness={0.4} />
        </mesh>
      </group>
      <mesh geometry={battWireGeo}>
        <meshStandardMaterial color="#EF4444" roughness={0.5} />
      </mesh>

      {/* 4. 市販 400穴ブレッドボード（BB-801 / サンハヤト規格 実寸 82mm × 55mm × 8.5mm） */}
      <group position={BB_POS}>
        {/* 白ABS本体 */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[BB_WIDTH, BB_HEIGHT, BB_DEPTH]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.48} />
        </mesh>
        {/* 上面400穴テクスチャプレート */}
        <mesh position={[0, BB_HEIGHT / 2 + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[BB_WIDTH - 0.06, BB_DEPTH - 0.06]} />
          <meshStandardMaterial map={bbTex} roughness={0.58} metalness={0.05} />
        </mesh>
        {/* 側面連結用の小さな凸タブ（本物ブレッドボードの象徴！） */}
        {[-2.2, 2.2].map((tx, i) => (
          <mesh key={i} position={[tx, -0.1, -BB_DEPTH / 2 - 0.08]}>
            <boxGeometry args={[0.42, 0.52, 0.16]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.5} />
          </mesh>
        ))}
        {/* 裏面ゴム足／粘着フォームシート */}
        <mesh position={[0, -BB_HEIGHT / 2 + 0.02, 0]}>
          <boxGeometry args={[BB_WIDTH - 0.12, 0.06, BB_DEPTH - 0.12]} />
          <meshStandardMaterial color="#1E293B" roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
};
