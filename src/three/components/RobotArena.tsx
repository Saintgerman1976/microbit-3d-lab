import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { AI_COLOR_META, ROBOT_LIGHT_META } from '../../data/robot';
import { playLabSound, useLabStore } from '../../store/useLabStore';
import { createPcbTextures } from '../textures/pcbTexture';
import type { AiTargetColor, RobotAction, RobotMissionId, RobotTrackKind } from '../../types/microbit';

/**
 * テストアリーナ＆Tiny:bit Plus 実寸比定数
 * スケール基準: 1.0 unit = 65 mm (6.5 cm)
 * - アリーナマット 8.6 × 6.2 units = 55.9cm × 40.3cm（Yahboom付属コースシート実寸相当）
 * - Yahboom Tiny:bit Plus 実寸: 長 106.8mm (1.64u) × 幅 105mm (1.62u) × 高 100.69mm (1.55u)
 * - BBC micro:bit V2 実寸: 幅 52mm (0.80u) × 高 42mm (0.65u) × 厚 1.6mm (0.025u)
 * - ゴムタイヤ実寸: φ44mm (r = 0.338u)
 * - HC-SR04 超音波実寸: 45×20×15mm (0.69u × 0.31u × 0.23u)
 */
const MM = 1 / 65;
const ARENA_Y = -1.65;
const ARENA_W = 36.8; // 約 240cm（さらに2倍幅・面積4倍の超大型ロボット台！）
const ARENA_D = 26.0; // 約 170cm
const HALF_W = ARENA_W / 2 - 1.15;
const HALF_D = ARENA_D / 2 - 1.15;
const LINE_HALF_W = 0.28; // 黒ライン幅（L/Rセンサー間隔 ±0.14 に対して十分な直進デッドバンドを確保）

const WHEEL_R = 22 * MM; // 0.338
const CAR_CENTER_Y = ARENA_Y + WHEEL_R;

/** オーバルコース定数（超大型グランプリオーバル） */
const OVAL_STRAIGHT_HALF = 8.6;
const OVAL_RADIUS = 7.8;

/** 8の字コースの400点サンプルを生成 */
function buildFigure8Points(): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const N = 400;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const x = 13.8 * Math.sin(t);
    const z = 8.2 * Math.sin(2 * t);
    pts.push([x, z]);
  }
  return pts;
}

const FIGURE8_PTS = buildFigure8Points();

/** 指定ワールド座標 (px, pz) が黒ライン上かどうか判定 */
function isPointOnBlackLine(px: number, pz: number, track: RobotTrackKind): boolean {
  if (track === 'oval') {
    const cx = Math.max(-OVAL_STRAIGHT_HALF, Math.min(OVAL_STRAIGHT_HALF, px));
    const dist = Math.abs(Math.hypot(px - cx, pz) - OVAL_RADIUS);
    return dist <= LINE_HALF_W;
  }
  let minDistSq = Infinity;
  for (let i = 0; i < FIGURE8_PTS.length; i++) {
    const [x0, z0] = FIGURE8_PTS[i];
    const [x1, z1] = FIGURE8_PTS[(i + 1) % FIGURE8_PTS.length];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const lenSq = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / lenSq));
    const projX = x0 + t * dx;
    const projZ = z0 + t * dz;
    const dSq = (px - projX) * (px - projX) + (pz - projZ) * (pz - projZ);
    if (dSq < minDistSq) minDistSq = dSq;
  }
  return Math.sqrt(minDistSq) <= LINE_HALF_W;
}

/** コースマットのHTML5 Canvasプロシージャルテクスチャ生成 */
function createArenaTexture(mission: RobotMissionId, track: RobotTrackKind): THREE.CanvasTexture {
  const cw = 1536;
  const ch = Math.round(cw * (ARENA_D / ARENA_W));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;

  const toPx = (wx: number, wz: number): [number, number] => [
    ((wx + ARENA_W / 2) / ARENA_W) * cw,
    ((wz + ARENA_D / 2) / ARENA_D) * ch,
  ];
  const scaleW = (w: number) => (w / ARENA_W) * cw;

  const isLineMode = mission === 'line-trace';

  // 1. ベースマット
  ctx.fillStyle = isLineMode ? '#F1F5F9' : '#103732';
  ctx.fillRect(0, 0, cw, ch);

  // 2. 10cm細線＋20cm主方眼グリッド
  const step10cm = 100 * MM;
  ctx.strokeStyle = isLineMode ? 'rgba(100, 116, 139, 0.09)' : 'rgba(190, 250, 235, 0.08)';
  ctx.lineWidth = 1;
  for (let gx = -ARENA_W / 2; gx <= ARENA_W / 2; gx += step10cm) {
    const [px] = toPx(gx, 0);
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, ch);
    ctx.stroke();
  }
  for (let gz = -ARENA_D / 2; gz <= ARENA_D / 2; gz += step10cm) {
    const [, py] = toPx(0, gz);
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(cw, py);
    ctx.stroke();
  }

  const step20cm = 200 * MM;
  ctx.strokeStyle = isLineMode ? 'rgba(100, 116, 139, 0.2)' : 'rgba(190, 250, 235, 0.2)';
  ctx.lineWidth = 1.6;
  for (let gx = -ARENA_W / 2; gx <= ARENA_W / 2; gx += step20cm) {
    const [px] = toPx(gx, 0);
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, ch);
    ctx.stroke();
  }
  for (let gz = -ARENA_D / 2; gz <= ARENA_D / 2; gz += step20cm) {
    const [, py] = toPx(0, gz);
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(cw, py);
    ctx.stroke();
  }

  // 外周ボーダーライン
  ctx.strokeStyle = isLineMode ? '#94A3B8' : '#00D084';
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, cw - 40, ch - 40);

  // 3. ライントレース用の実寸一致・黒線コース描画
  if (isLineMode) {
    ctx.save();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = scaleW(LINE_HALF_W * 2);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (track === 'oval') {
      const [lx, ty] = toPx(-OVAL_STRAIGHT_HALF, -OVAL_RADIUS);
      const [rx] = toPx(OVAL_STRAIGHT_HALF, -OVAL_RADIUS);
      const [, cy] = toPx(0, 0);
      const rPx = scaleW(OVAL_RADIUS);
      ctx.moveTo(lx, ty);
      ctx.lineTo(rx, ty);
      ctx.arc(rx, cy, rPx, -Math.PI / 2, Math.PI / 2, false);
      ctx.lineTo(lx, cy + rPx);
      ctx.arc(lx, cy, rPx, Math.PI / 2, (3 * Math.PI) / 2, false);
      ctx.closePath();
    } else {
      FIGURE8_PTS.forEach(([wx, wz], idx) => {
        const [px, py] = toPx(wx, wz);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
    }
    ctx.stroke();

    // スタート／ゴールライン目印
    const [sx, sy] = track === 'oval' ? toPx(0, OVAL_RADIUS) : toPx(0, 0);
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 6;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(sx, sy - 42);
    ctx.lineTo(sx, sy + 42);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#047857';
    ctx.font = '800 24px "BIZ UDPGothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('START / GOAL', sx, sy + 72);
    ctx.restore();
  } else {
    const [cx, cy] = toPx(0, 0);
    ctx.strokeStyle = 'rgba(0, 208, 132, 0.24)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, scaleW(4.5), 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, scaleW(8.8), 0, Math.PI * 2);
    ctx.stroke();
  }

  // 右下＆左上 実寸スケール表記
  ctx.fillStyle = isLineMode ? 'rgba(51, 65, 85, 0.72)' : 'rgba(205, 255, 240, 0.78)';
  ctx.font = '700 24px "JetBrains Mono", "BIZ UDPGothic", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('YAHBOOM TINY:BIT PLUS (106.8×105×100.7mm)  |  超大型テストアリーナ (240×170cm)', 42, 58);
  ctx.textAlign = 'right';
  ctx.fillText('1マス = 20cm (細線 10cm)  |  実寸比コース 240×170cm', cw - 42, ch - 36);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

interface ObstacleBox {
  x: number;
  z: number;
  r: number;
}

const OBSTACLE_PRESETS: ObstacleBox[] = [
  { x: 2.6, z: 0.5, r: 0.58 },
  { x: 8.8, z: -4.2, r: 0.58 },
  { x: -8.6, z: -4.6, r: 0.58 },
  { x: 1.0, z: -7.6, r: 0.58 },
  { x: -9.4, z: 5.8, r: 0.58 },
  { x: 9.2, z: 6.2, r: 0.58 },
  { x: -1.4, z: 7.4, r: 0.58 },
  { x: 13.5, z: 1.0, r: 0.58 },
  { x: -13.6, z: 0.6, r: 0.58 },
  { x: 12.8, z: -8.5, r: 0.58 },
  { x: -12.8, z: -8.5, r: 0.58 },
  { x: 4.2, z: 9.2, r: 0.58 },
];

/** オーバル正面ストレート黒ライン上の障害物 */
const LINE_TRACK_OBSTACLE: ObstacleBox = { x: 4.8, z: OVAL_RADIUS, r: 0.52 };

/** 前方超音波センサーのレイキャスト距離（実寸 cm 換算: 1 unit = 6.5cm、上限 199cm） */
function computeUltrasonicCm(
  rx: number,
  rz: number,
  heading: number,
  obstacles: ObstacleBox[]
): number {
  const dirX = Math.sin(heading);
  const dirZ = Math.cos(heading);
  const noseOffset = 0.82;
  const ox = rx + dirX * noseOffset;
  const oz = rz + dirZ * noseOffset;

  let minDistUnits = 30.6; // 約199cm上限

  if (Math.abs(dirX) > 1e-4) {
    const tWallX = ((dirX > 0 ? HALF_W + 0.55 : -(HALF_W + 0.55)) - ox) / dirX;
    if (tWallX > 0 && tWallX < minDistUnits) minDistUnits = tWallX;
  }
  if (Math.abs(dirZ) > 1e-4) {
    const tWallZ = ((dirZ > 0 ? HALF_D + 0.55 : -(HALF_D + 0.55)) - oz) / dirZ;
    if (tWallZ > 0 && tWallZ < minDistUnits) minDistUnits = tWallZ;
  }

  for (const ob of obstacles) {
    const vx = ob.x - ox;
    const vz = ob.z - oz;
    const along = vx * dirX + vz * dirZ;
    if (along <= 0) continue;
    const perp = Math.abs(vx * dirZ - vz * dirX);
    const beamRadius = ob.r + 0.2 + along * 0.12;
    if (perp <= beamRadius) {
      const hitDist = Math.max(0.1, along - ob.r);
      if (hitDist < minDistUnits) minDistUnits = hitDist;
    }
  }

  return Math.max(4, Math.min(199, Math.round(minDistUnits * 6.5)));
}

/** Yahboom Tiny:bit Plus 実寸シャーシ形状（長さ 106.8mm × 車体幅 84mm、ホイール含め 105mm） */
function createChassisGeo(): THREE.ExtrudeGeometry {
  const hw = 42 * MM; // 0.646 (シャーシ基板幅 84mm)
  const hl = 53.4 * MM; // 0.821 (全長 106.8mm)
  const s = new THREE.Shape();
  s.moveTo(-hw * 0.84, -hl);
  s.lineTo(hw * 0.84, -hl);
  s.quadraticCurveTo(hw, -hl * 0.96, hw, -hl * 0.62);
  s.lineTo(hw, hl * 0.42);
  s.quadraticCurveTo(hw * 0.96, hl * 0.92, hw * 0.52, hl);
  s.lineTo(-hw * 0.52, hl);
  s.quadraticCurveTo(-hw * 0.96, hl * 0.92, -hw, hl * 0.42);
  s.lineTo(-hw, -hl * 0.62);
  s.quadraticCurveTo(-hw, -hl * 0.96, -hw * 0.84, -hl);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  return geo;
}

export const RobotArena: React.FC = () => {
  const robotMission = useLabStore((s) => s.robotMission);
  const robotRunning = useLabStore((s) => s.robotRunning);
  const robotResetNonce = useLabStore((s) => s.robotResetNonce);
  const robotManualAction = useLabStore((s) => s.robotManualAction);
  const robotSpeed = useLabStore((s) => s.robotSpeed);
  const robotLightColor = useLabStore((s) => s.robotLightColor);
  const robotTrack = useLabStore((s) => s.robotTrack);
  const robotLineRules = useLabStore((s) => s.robotLineRules);
  const robotLineObstacle = useLabStore((s) => s.robotLineObstacle);
  const robotObstacleThresholdCm = useLabStore((s) => s.robotObstacleThresholdCm);
  const robotObstacleAvoidMode = useLabStore((s) => s.robotObstacleAvoidMode);
  const robotAiTargetColor = useLabStore((s) => s.robotAiTargetColor);
  const robotAiTargetOrbit = useLabStore((s) => s.robotAiTargetOrbit);
  const robotAiTargetAngleDeg = useLabStore((s) => s.robotAiTargetAngleDeg);
  const updateRobotTelemetry = useLabStore((s) => s.updateRobotTelemetry);

  const carGroupRef = useRef<THREE.Group>(null);
  const bodyTiltRef = useRef<THREE.Group>(null);
  const leftWheelRef = useRef<THREE.Group>(null);
  const rightWheelRef = useRef<THREE.Group>(null);
  const leftIrLedRef = useRef<THREE.Mesh>(null);
  const rightIrLedRef = useRef<THREE.Mesh>(null);
  const brakeLedRef = useRef<THREE.Mesh>(null);
  const ultraPulseRef = useRef<THREE.Mesh>(null);
  const lockRingRef = useRef<THREE.Mesh>(null);
  const aiBallsRef = useRef<Record<AiTargetColor, THREE.Mesh | null>>({
    red: null,
    green: null,
    blue: null,
  });

  const simRef = useRef({
    x: 0,
    z: OVAL_RADIUS,
    heading: Math.PI / 2,
    laps: 0,
    prevX: 0,
    elapsed: 0,
    avoidTimer: 0,
    lastTelemetryPush: 0,
    aiAngleRad: 0.5,
    brakedLast: false,
    prevLinear: 0,
  });

  const chassisGeo = useMemo(() => createChassisGeo(), []);
  useEffect(() => () => chassisGeo.dispose(), [chassisGeo]);

  // 実装済みの本物 micro:bit V2 PCB テクスチャをロボット搭載カードにも貼る！
  const pcbTextures = useMemo(() => createPcbTextures(), []);
  useEffect(() => () => pcbTextures.dispose(), [pcbTextures]);

  const arenaTex = useMemo(
    () => createArenaTexture(robotMission, robotTrack),
    [robotMission, robotTrack]
  );
  useEffect(() => () => arenaTex.dispose(), [arenaTex]);

  useEffect(() => {
    const s = simRef.current;
    s.laps = 0;
    s.elapsed = 0;
    s.avoidTimer = 0;
    s.brakedLast = false;
    s.prevLinear = 0;
    if (robotMission === 'line-trace') {
      if (robotTrack === 'oval') {
        s.x = 0;
        s.z = OVAL_RADIUS;
        s.heading = Math.PI / 2;
      } else {
        s.x = 0;
        s.z = 0;
        s.heading = Math.atan2(13.8, 16.4);
      }
    } else if (robotMission === 'obstacle') {
      s.x = -3.2;
      s.z = 0.5;
      s.heading = Math.PI / 2;
    } else {
      s.x = 0;
      s.z = 0;
      s.heading = 0;
    }
    s.prevX = s.x;
    if (carGroupRef.current) {
      carGroupRef.current.position.set(s.x, CAR_CENTER_Y, s.z);
      carGroupRef.current.rotation.y = s.heading;
    }
  }, [robotMission, robotTrack, robotResetNonce]);

  const activeObstacles = useMemo<ObstacleBox[]>(() => {
    if (robotMission === 'obstacle') return OBSTACLE_PRESETS;
    if (robotMission === 'line-trace' && robotLineObstacle && robotTrack === 'oval') {
      return [LINE_TRACK_OBSTACLE];
    }
    return [];
  }, [robotMission, robotLineObstacle, robotTrack]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const t = clock.getElapsedTime();
    const s = simRef.current;

    // 1. AI色追従ターゲットボールの位置更新（超大型台座を活かした軌道半径 8.8u = 約57cm）
    if (robotMission === 'ai-color') {
      if (robotAiTargetOrbit && robotRunning) {
        s.aiAngleRad += dt * 0.3;
      } else if (!robotAiTargetOrbit) {
        s.aiAngleRad = (robotAiTargetAngleDeg * Math.PI) / 180;
      }
      const orbitR = 8.8;
      const colorAngles: Record<AiTargetColor, number> = {
        red: s.aiAngleRad,
        green: s.aiAngleRad + (Math.PI * 2) / 3,
        blue: s.aiAngleRad + (Math.PI * 4) / 3,
      };
      (['red', 'green', 'blue'] as const).forEach((c) => {
        const m = aiBallsRef.current[c];
        if (m) {
          m.position.set(Math.sin(colorAngles[c]) * orbitR, ARENA_Y + 0.56, Math.cos(colorAngles[c]) * orbitR);
        }
      });
    }

    // 2〜6. 4サブステップ物理＆センサー積分（高速度・低FPSでも黒線を飛び越えて振動固着しない安定制御）
    const SUBSTEPS = 4;
    const sdt = dt / SUBSTEPS;
    const baseLinear = (robotSpeed / 255) * 6.5;
    const wheelBase = 1.38;
    const sensorFwd = 0.72;
    const sensorSide = 0.14; // 実機 Tiny:bit の2ch IR間隔（±9mm相当）を再現し、黒ライン幅 ±0.28 内に十分な直進余裕を確保

    let leftBlack = false;
    let rightBlack = false;
    let distCm = 199;
    let aiDetected = false;
    let aiBearing: 'left' | 'center' | 'right' | 'lost' = 'lost';
    let aiDistanceCm = 199;
    let action: RobotAction = 'Stop';
    let braking = false;
    let lastVLeft = 0;
    let lastVRight = 0;
    let lastAccel = 0;
    let lastOmega = 0;

    for (let sub = 0; sub < SUBSTEPS; sub++) {
      // 底面 L/R 赤外線ラインセンサー実座標評価
      const fwdX = Math.sin(s.heading);
      const fwdZ = Math.cos(s.heading);
      const leftX = Math.cos(s.heading);
      const leftZ = -Math.sin(s.heading);

      const leftSensorX = s.x + fwdX * sensorFwd + leftX * sensorSide;
      const leftSensorZ = s.z + fwdZ * sensorFwd + leftZ * sensorSide;
      const rightSensorX = s.x + fwdX * sensorFwd - leftX * sensorSide;
      const rightSensorZ = s.z + fwdZ * sensorFwd - leftZ * sensorSide;

      leftBlack =
        robotMission === 'line-trace' && isPointOnBlackLine(leftSensorX, leftSensorZ, robotTrack);
      rightBlack =
        robotMission === 'line-trace' && isPointOnBlackLine(rightSensorX, rightSensorZ, robotTrack);

      // 超音波距離センサー計算
      distCm = computeUltrasonicCm(s.x, s.z, s.heading, activeObstacles);

      // AIカメラ視野計算
      aiDetected = false;
      aiBearing = 'lost';
      aiDistanceCm = 199;
      if (robotMission === 'ai-color') {
        const targetMesh = aiBallsRef.current[robotAiTargetColor];
        if (targetMesh) {
          const dx = targetMesh.position.x - s.x;
          const dz = targetMesh.position.z - s.z;
          const distU = Math.hypot(dx, dz);
          aiDistanceCm = Math.max(6, Math.min(199, Math.round(distU * 6.5)));
          const angleToTarget = Math.atan2(dx, dz);
          let rel = angleToTarget - s.heading;
          while (rel > Math.PI) rel -= Math.PI * 2;
          while (rel < -Math.PI) rel += Math.PI * 2;
          if (Math.abs(rel) < (52 * Math.PI) / 180) {
            aiDetected = true;
            if (rel > 0.16) aiBearing = 'left';
            else if (rel < -0.16) aiBearing = 'right';
            else aiBearing = 'center';
          }
        }
      }

      // ミッション別制御ロジック
      action = 'Stop';
      braking = false;

      if (robotMission === 'manual') {
        action = robotManualAction;
      } else if (robotRunning) {
        s.elapsed += sdt;
        if (robotMission === 'line-trace') {
          if (robotLineObstacle && distCm < robotObstacleThresholdCm) {
            action = 'Stop';
            braking = true;
          } else if (!leftBlack && !rightBlack) {
            action = robotLineRules.ww;
          } else if (leftBlack && !rightBlack) {
            action = robotLineRules.bw;
          } else if (!leftBlack && rightBlack) {
            action = robotLineRules.wb;
          } else {
            action = robotLineRules.bb;
          }
        } else if (robotMission === 'obstacle') {
          if (s.avoidTimer > 0) {
            s.avoidTimer = Math.max(0, s.avoidTimer - sdt);
            braking = true;
            action = s.avoidTimer > 0.45 ? 'Back' : 'SpinRight';
          } else if (distCm < robotObstacleThresholdCm) {
            braking = true;
            if (robotObstacleAvoidMode === 'stop') {
              action = 'Stop';
            } else {
              s.avoidTimer = 0.85;
              action = 'Back';
            }
          } else {
            action = 'Run';
          }
        } else if (robotMission === 'ai-color') {
          if (!aiDetected) {
            action = 'SpinRight';
          } else if (aiBearing === 'left') {
            action = 'SpinLeft';
          } else if (aiBearing === 'right') {
            action = 'SpinRight';
          } else if (aiDistanceCm > 18) {
            action = 'Run';
          } else {
            action = 'Stop';
          }
        }
      }

      // 差動二輪キネマティクス積分
      let vL = 0;
      let vR = 0;
      switch (action) {
        case 'Run':
          vL = baseLinear;
          vR = baseLinear;
          break;
        case 'Back':
          vL = -baseLinear * 0.85;
          vR = -baseLinear * 0.85;
          break;
        case 'Left':
          vL = baseLinear * 0.12;
          vR = baseLinear;
          break;
        case 'Right':
          vL = baseLinear;
          vR = baseLinear * 0.12;
          break;
        case 'SpinLeft':
          // わずかな前進成分を残してカーブ追従時の完全停止デッドロックを防止
          vL = -baseLinear * 0.58;
          vR = baseLinear * 0.68;
          break;
        case 'SpinRight':
          vL = baseLinear * 0.68;
          vR = -baseLinear * 0.58;
          break;
        case 'Stop':
          vL = 0;
          vR = 0;
          break;
      }

      const vCenter = (vL + vR) / 2;
      const omega = (vR - vL) / wheelBase;
      lastAccel = (vCenter - s.prevLinear) / Math.max(sdt, 0.004);
      s.prevLinear = vCenter;
      lastOmega = omega;
      lastVLeft = vL;
      lastVRight = vR;

      s.heading += omega * sdt;
      s.x += Math.sin(s.heading) * vCenter * sdt;
      s.z += Math.cos(s.heading) * vCenter * sdt;

      s.x = Math.max(-HALF_W, Math.min(HALF_W, s.x));
      s.z = Math.max(-HALF_D, Math.min(HALF_D, s.z));

      if (robotMission === 'line-trace' && robotRunning) {
        if (robotTrack === 'oval' && s.z > 4.0 && s.prevX < 0 && s.x >= 0) {
          s.laps += 1;
          playLabSound('correct', useLabStore.getState().soundEnabled);
        } else if (robotTrack === 'figure8' && Math.abs(s.z) < 0.9 && s.prevX < 0 && s.x >= 0 && s.elapsed > 4) {
          s.laps += 1;
          playLabSound('correct', useLabStore.getState().soundEnabled);
        }
      }
      s.prevX = s.x;
    }

    // センサーLED・ブレーキLED・超音波波・AIロックオン演出を最新サブステップ結果で反映
    if (leftIrLedRef.current) {
      const mat = leftIrLedRef.current.material as THREE.MeshStandardMaterial;
      mat.color.set(leftBlack ? '#FF3B30' : '#00D084');
      mat.emissive.set(leftBlack ? '#FF3B30' : '#00D084');
    }
    if (rightIrLedRef.current) {
      const mat = rightIrLedRef.current.material as THREE.MeshStandardMaterial;
      mat.color.set(rightBlack ? '#FF3B30' : '#00D084');
      mat.emissive.set(rightBlack ? '#FF3B30' : '#00D084');
    }
    if (ultraPulseRef.current) {
      const showWave = robotMission === 'obstacle' || (robotMission === 'line-trace' && robotLineObstacle);
      ultraPulseRef.current.visible = showWave;
      if (showWave) {
        const p = (t * 2.2) % 1;
        ultraPulseRef.current.position.z = 0.25 + p * 1.85;
        ultraPulseRef.current.scale.setScalar(0.55 + p * 1.5);
        (ultraPulseRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.75;
      }
    }
    if (lockRingRef.current) {
      const targetMesh = robotMission === 'ai-color' ? aiBallsRef.current[robotAiTargetColor] : null;
      lockRingRef.current.visible = Boolean(targetMesh && aiDetected);
      if (targetMesh && aiDetected) {
        lockRingRef.current.position.set(targetMesh.position.x, ARENA_Y + 0.06, targetMesh.position.z);
        lockRingRef.current.scale.setScalar(1.0 + Math.sin(t * 7) * 0.15);
        lockRingRef.current.rotation.z = t * 2.2;
      }
    }
    if (braking && !s.brakedLast) {
      playLabSound('buzz-warn', useLabStore.getState().soundEnabled);
    }
    s.brakedLast = braking;

    if (brakeLedRef.current) {
      const mat = brakeLedRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = braking || action === 'Back' ? 3.5 : 0.2;
    }

    // 3D車体・ダイナミックサスペンション傾斜＆タイヤ回転
    if (carGroupRef.current) {
      carGroupRef.current.position.set(s.x, CAR_CENTER_Y, s.z);
      carGroupRef.current.rotation.y = s.heading;
    }
    if (bodyTiltRef.current) {
      const targetPitch = Math.max(-0.08, Math.min(0.08, -lastAccel * 0.004 + (braking ? 0.05 : 0)));
      const targetRoll = Math.max(-0.09, Math.min(0.09, -lastOmega * 0.02));
      bodyTiltRef.current.rotation.x = THREE.MathUtils.lerp(bodyTiltRef.current.rotation.x, targetPitch, 0.16);
      bodyTiltRef.current.rotation.z = THREE.MathUtils.lerp(bodyTiltRef.current.rotation.z, targetRoll, 0.16);
    }
    if (leftWheelRef.current) leftWheelRef.current.rotation.x += (lastVLeft * dt) / WHEEL_R;
    if (rightWheelRef.current) rightWheelRef.current.rotation.x += (lastVRight * dt) / WHEEL_R;

    const now = performance.now();
    if (now - s.lastTelemetryPush > 100) {
      s.lastTelemetryPush = now;
      updateRobotTelemetry({
        leftBlack,
        rightBlack,
        distanceCm: distCm,
        currentAction: action,
        laps: s.laps,
        elapsedSec: Math.round(s.elapsed * 10) / 10,
        aiDetected,
        aiBearing,
        aiDistanceCm,
        braking,
      });
    }
  });

  const lightHex = ROBOT_LIGHT_META[robotLightColor].hex;
  const headlightOn = robotLightColor !== 'off';

  const mbW = 52 * MM;
  const mbH = 42 * MM;

  return (
    <group>
      {/* 1. 超大型実験台（木製ワークベンチ天板 40.2×29.0 ＋ 4辺アルミ枠 ＋ スチール脚） */}
      <group position={[0, ARENA_Y, 0]}>
        {/* テストコースマット (36.8 × 26.0 = 約240×170cm) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[ARENA_W, ARENA_D]} />
          <meshStandardMaterial map={arenaTex} roughness={0.78} metalness={0.05} />
        </mesh>
        {/* 実験台木製天板 */}
        <mesh position={[0, -0.46, 0]} receiveShadow>
          <boxGeometry args={[ARENA_W + 3.4, 0.86, ARENA_D + 3.0]} />
          <meshStandardMaterial color="#8B6843" roughness={0.68} metalness={0.04} />
        </mesh>
        {/* アルミ保護フレーム（4辺すべて） */}
        <mesh position={[0, -0.46, ARENA_D / 2 + 1.58]}>
          <boxGeometry args={[ARENA_W + 3.64, 0.94, 0.22]} />
          <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.55} />
        </mesh>
        <mesh position={[0, -0.46, -(ARENA_D / 2 + 1.58)]}>
          <boxGeometry args={[ARENA_W + 3.64, 0.94, 0.22]} />
          <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.55} />
        </mesh>
        <mesh position={[-(ARENA_W / 2 + 1.78), -0.46, 0]}>
          <boxGeometry args={[0.22, 0.94, ARENA_D + 3.38]} />
          <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.55} />
        </mesh>
        <mesh position={[ARENA_W / 2 + 1.78, -0.46, 0]}>
          <boxGeometry args={[0.22, 0.94, ARENA_D + 3.38]} />
          <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.55} />
        </mesh>
        {/* 実験台スチール脚 */}
        {[
          [-(ARENA_W / 2 + 0.8), -5.4, -(ARENA_D / 2 + 0.6)],
          [ARENA_W / 2 + 0.8, -5.4, -(ARENA_D / 2 + 0.6)],
          [-(ARENA_W / 2 + 0.8), -5.4, ARENA_D / 2 + 0.6],
          [ARENA_W / 2 + 0.8, -5.4, ARENA_D / 2 + 0.6],
        ].map(([lx, ly, lz], i) => (
          <mesh key={i} position={[lx, ly, lz]}>
            <boxGeometry args={[0.92, 9.6, 0.92]} />
            <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.65} />
          </mesh>
        ))}
        {/* アリーナ外周の低い安全ガード */}
        {[
          { pos: [0, 0.1, -(ARENA_D / 2 + 0.08)] as [number, number, number], size: [ARENA_W + 0.3, 0.2, 0.16] as [number, number, number] },
          { pos: [0, 0.1, ARENA_D / 2 + 0.08] as [number, number, number], size: [ARENA_W + 0.3, 0.2, 0.16] as [number, number, number] },
          { pos: [-(ARENA_W / 2 + 0.08), 0.1, 0] as [number, number, number], size: [0.16, 0.2, ARENA_D] as [number, number, number] },
          { pos: [ARENA_W / 2 + 0.08, 0.1, 0] as [number, number, number], size: [0.16, 0.2, ARENA_D] as [number, number, number] },
        ].map((w, i) => (
          <mesh key={i} position={w.pos} castShadow receiveShadow>
            <boxGeometry args={w.size} />
            <meshStandardMaterial color="#1E293B" roughness={0.5} metalness={0.3} />
          </mesh>
        ))}
      </group>

      {/* 2. 障害物パイロン */}
      {activeObstacles.map((ob, idx) => (
        <group key={idx} position={[ob.x, ARENA_Y, ob.z]}>
          <mesh position={[0, 0.56, 0]} castShadow>
            <cylinderGeometry args={[ob.r * 0.64, ob.r, 1.12, 20]} />
            <meshStandardMaterial color="#F97316" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.64, 0]}>
            <cylinderGeometry args={[ob.r * 0.84, ob.r * 0.9, 0.18, 20]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
          </mesh>
          <Html position={[0, 1.38, 0]} center distanceFactor={20} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
            <div className="whitespace-nowrap rounded bg-orange-500/90 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
              障害物
            </div>
          </Html>
        </group>
      ))}

      {/* 3. ESP32 AIカメラ色追従ターゲットボール（赤・緑・青）＆ロックオンリング */}
      {robotMission === 'ai-color' &&
        (['red', 'green', 'blue'] as const).map((c) => {
          const isTarget = c === robotAiTargetColor;
          return (
            <mesh
              key={c}
              ref={(el) => {
                aiBallsRef.current[c] = el;
              }}
              position={[0, ARENA_Y + 0.56, 8.8]}
              castShadow
            >
              <sphereGeometry args={[isTarget ? 0.56 : 0.42, 22, 22]} />
              <meshStandardMaterial
                color={AI_COLOR_META[c].hex}
                emissive={AI_COLOR_META[c].hex}
                emissiveIntensity={isTarget ? 1.5 : 0.32}
                roughness={0.22}
              />
            </mesh>
          );
        })}
      <mesh ref={lockRingRef} position={[0, ARENA_Y + 0.06, 8.8]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.74, 0.95, 6]} />
        <meshBasicMaterial color={AI_COLOR_META[robotAiTargetColor].hex} transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>

      {/* 4. 実寸比プロシージャル 3D Yahboom Tiny:bit Plus (106.8×105×100.69mm) */}
      <group ref={carGroupRef} position={[0, CAR_CENTER_Y, 0]}>
        {/* 左右の 1:10 DC減速モーター＆φ44mm ゴムタイヤ＋黄色スポーク（幅計105mm） */}
        {[
          { side: 'left', x: 45.5 * MM, ref: leftWheelRef },
          { side: 'right', x: -45.5 * MM, ref: rightWheelRef },
        ].map((w) => (
          <group key={w.side} ref={w.ref} position={[w.x, 0, -12 * MM]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[WHEEL_R, WHEEL_R, 14 * MM, 24]} />
              <meshStandardMaterial color="#181C24" roughness={0.85} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[13.5 * MM, 13.5 * MM, 15 * MM, 16]} />
              <meshStandardMaterial color="#FACC15" roughness={0.35} />
            </mesh>
            <mesh position={[w.x > 0 ? 7.8 * MM : -7.8 * MM, 0, 0]}>
              <boxGeometry args={[0.015, 0.34, 0.055]} />
              <meshStandardMaterial color="#111827" />
            </mesh>
            <mesh position={[w.x > 0 ? 7.8 * MM : -7.8 * MM, 0, 0]}>
              <boxGeometry args={[0.015, 0.055, 0.34]} />
              <meshStandardMaterial color="#111827" />
            </mesh>
          </group>
        ))}

        {/* サスペンション傾斜するシャーシ＆電子ユニット本体 */}
        <group ref={bodyTiltRef}>
          {/* PCBメインシャーシ（106.8×84mm） */}
          <mesh geometry={chassisGeo} position={[0, 0.06, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#141B24" roughness={0.5} metalness={0.22} />
          </mesh>

          {/* 後部4つの金メッキ・ワニ口クリップ拡張端子 (P1, P2, 3V3, GND) */}
          {[-0.36, -0.12, 0.12, 0.36].map((px, i) => (
            <mesh key={i} position={[px, 0.085, -0.72]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.036, 0.072, 16]} />
              <meshStandardMaterial color="#E5B94C" metalness={0.92} roughness={0.22} side={THREE.DoubleSide} />
            </mesh>
          ))}

          {/* 後部ブレーキ警告テールLED */}
          <mesh ref={brakeLedRef} position={[0, 0.11, -0.78]}>
            <boxGeometry args={[0.42, 0.06, 0.05]} />
            <meshStandardMaterial color="#EF4444" emissive="#FF2A1F" emissiveIntensity={0.2} />
          </mesh>

          {/* 底面 18650 リチウム電池パック（実寸 φ18×65mm） */}
          <mesh position={[0, -0.1, -0.18]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[9 * MM, 9 * MM, 65 * MM, 18]} />
            <meshStandardMaterial color="#2563EB" roughness={0.35} />
          </mesh>

          {/* 前方ユニバーサルキャスター輪 */}
          <mesh position={[0, -WHEEL_R + 0.12, 0.48]}>
            <sphereGeometry args={[0.12, 14, 14]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
          </mesh>

          {/* エッジコネクタソケット＆実寸比 本物テクスチャ付き BBC micro:bit V2（52×42mm）！ */}
          <group position={[0, 0.12, -0.26]}>
            <mesh castShadow>
              <boxGeometry args={[mbW + 0.08, 0.14, 0.16]} />
              <meshStandardMaterial color="#1F2937" roughness={0.5} />
            </mesh>
            {/* micro:bit V2 基板コア */}
            <mesh position={[0, mbH / 2 + 0.05, 0]} castShadow>
              <boxGeometry args={[mbW, mbH, 0.032]} />
              <meshStandardMaterial color="#141B24" roughness={0.55} />
            </mesh>
            {/* 表面本物PCBテクスチャ */}
            <mesh position={[0, mbH / 2 + 0.05, 0.018]}>
              <planeGeometry args={[mbW, mbH]} />
              <meshStandardMaterial map={pcbTextures.frontMap} roughness={0.65} metalness={0.25} />
            </mesh>
            {/* 裏面本物PCBテクスチャ */}
            <mesh position={[0, mbH / 2 + 0.05, -0.018]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[mbW, mbH]} />
              <meshStandardMaterial map={pcbTextures.backMap} roughness={0.65} metalness={0.25} />
            </mesh>
            {/* 稼働時5×5LEDの発光オーバーレイ */}
            {robotRunning && (
              <mesh position={[0, mbH / 2 + 0.07, 0.022]}>
                <planeGeometry args={[0.25, 0.25]} />
                <meshBasicMaterial color="#FF3B30" transparent opacity={0.75} />
              </mesh>
            )}
          </group>

          {/* 前面 RGB ヘッドライト（サーチライト ×2 ＋ ボリューメトリック照射ビーム！） */}
          {[-0.36, 0.36].map((lx, i) => (
            <group key={i} position={[lx, 0.14, 0.72]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.1, 0.1, 0.12, 16]} />
                <meshStandardMaterial
                  color={lightHex}
                  emissive={headlightOn ? lightHex : '#000000'}
                  emissiveIntensity={headlightOn ? 3.4 : 0}
                />
              </mesh>
              {headlightOn && (
                <mesh position={[0, -0.04, 0.95]} rotation={[-Math.PI / 2 + 0.1, 0, 0]}>
                  <coneGeometry args={[0.38, 1.8, 16, 1, true]} />
                  <meshBasicMaterial
                    color={lightHex}
                    transparent
                    opacity={0.14}
                    blending={THREE.AdditiveBlending}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                  />
                </mesh>
              )}
            </group>
          ))}
          {headlightOn && (
            <pointLight position={[0, 0.22, 1.15]} color={lightHex} intensity={2.8} distance={4.2} />
          )}

          {/* 前面 実寸比 HC-SR04 超音波センサー（45×20×15mm → 0.69×0.31×0.23u） */}
          <group position={[0, 0.26, 0.66]}>
            <mesh castShadow>
              <boxGeometry args={[45 * MM, 20 * MM, 0.09]} />
              <meshStandardMaterial color="#1D4ED8" roughness={0.4} />
            </mesh>
            {[-12.5 * MM, 12.5 * MM].map((ux, i) => (
              <mesh key={i} position={[ux, 0, 0.11]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[8 * MM, 8 * MM, 12 * MM, 18]} />
                <meshStandardMaterial color="#D6DDE6" metalness={0.92} roughness={0.2} />
              </mesh>
            ))}
            {/* 動的超音波パルスリング */}
            <mesh ref={ultraPulseRef} position={[0, 0, 0.4]} visible={false}>
              <ringGeometry args={[0.24, 0.3, 20]} />
              <meshBasicMaterial color="#38BDF8" transparent opacity={0.75} side={THREE.DoubleSide} />
            </mesh>
          </group>

          {/* 底面 L/R 赤外線ラインセンサー状態LED（シミュレーション座標 ±0.14 に完全一致） */}
          <mesh ref={leftIrLedRef} position={[0.14, 0.1, 0.72]}>
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshStandardMaterial color="#00D084" emissive="#00D084" emissiveIntensity={2.2} />
          </mesh>
          <mesh ref={rightIrLedRef} position={[-0.14, 0.1, 0.72]}>
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshStandardMaterial color="#00D084" emissive="#00D084" emissiveIntensity={2.2} />
          </mesh>

          {/* Tiny:bit Plus 専用：上部ブラケット＆ESP32 WiFi AIカメラ（全高 100.69mm = 1.55u 実寸比！） */}
          <group position={[0, 0.96, 0.42]}>
            <mesh position={[0, -0.36, -0.08]} castShadow>
              <boxGeometry args={[0.16, 0.72, 0.07]} />
              <meshStandardMaterial color="#1E293B" roughness={0.5} />
            </mesh>
            <mesh castShadow>
              <boxGeometry args={[38 * MM, 28 * MM, 0.16]} />
              <meshStandardMaterial color="#111827" roughness={0.42} metalness={0.25} />
            </mesh>
            <mesh position={[0, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.13, 0.15, 0.14, 20]} />
              <meshStandardMaterial color="#0F172A" metalness={0.6} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0, 0.195]}>
              <circleGeometry args={[0.085, 18]} />
              <meshStandardMaterial color="#38BDF8" metalness={0.9} roughness={0.1} />
            </mesh>
            <mesh position={[0.2, 0.12, 0.09]}>
              <sphereGeometry args={[0.036, 10, 10]} />
              <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={2.5} />
            </mesh>
            {robotMission === 'ai-color' && (
              <mesh position={[0, -0.18, 1.55]} rotation={[-Math.PI / 2 + 0.18, 0, 0]}>
                <coneGeometry args={[1.05, 2.7, 4, 1, true]} />
                <meshBasicMaterial
                  color={AI_COLOR_META[robotAiTargetColor].hex}
                  transparent
                  opacity={0.15}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            )}
          </group>

          {/* 車体頭上バッジ */}
          <Html position={[0, 1.58, 0]} center distanceFactor={11} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
            <div className="whitespace-nowrap rounded-full bg-slate-900/90 border border-emerald-400/60 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300 shadow">
              Tiny:bit Plus (106.8×105mm)
            </div>
          </Html>
        </group>
      </group>
    </group>
  );
};
