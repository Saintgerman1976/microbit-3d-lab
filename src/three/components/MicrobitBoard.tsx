import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  BACK_Z,
  BOARD_HEIGHT,
  BOARD_THICKNESS,
  BOARD_WIDTH,
  FRONT_Z,
  MICROBIT_PARTS,
  RING_HOLE_RADIUS,
  RING_PIN_X,
  RING_PIN_Y,
} from '../../data/parts';
import { WORKBENCH_MISSIONS } from '../../data/missions';
import { useLabStore } from '../../store/useLabStore';
import { createPcbTextures } from '../textures/pcbTexture';
import { PartMesh } from './PartMesh';
import { SolderEffect } from './SolderEffect';
import type { LedPatternId } from '../../types/microbit';

/**
 * BBC micro:bit V2 の実形状（角丸トップ＋下辺5か所のV2くぼみ＋5つの貫通リング穴）を生成
 */
function createMicrobitBoardShape(): THREE.Shape {
  const hw = BOARD_WIDTH / 2; // 2.6
  const hh = BOARD_HEIGHT / 2; // 2.1
  const rTop = 0.34;
  const rBot = 0.14;

  const notchXs = [
    RING_PIN_X.p0,
    RING_PIN_X.p1,
    RING_PIN_X.p2,
    RING_PIN_X.v3,
    RING_PIN_X.gnd,
  ];
  const notchHalfW = 0.16;
  const notchDepth = 0.11;

  const shape = new THREE.Shape();
  // 左下の角丸から反時計回りに描画（下辺は左→右へ5つのV2くぼみ付き）
  shape.moveTo(-hw + rBot, -hh);

  for (const nx of notchXs) {
    shape.lineTo(nx - notchHalfW, -hh);
    shape.quadraticCurveTo(nx, -hh + notchDepth * 1.9, nx + notchHalfW, -hh);
  }

  shape.lineTo(hw - rBot, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + rBot);
  shape.lineTo(hw, hh - rTop);
  shape.quadraticCurveTo(hw, hh, hw - rTop, hh);
  shape.lineTo(-hw + rTop, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - rTop);
  shape.lineTo(-hw, -hh + rBot);
  shape.quadraticCurveTo(-hw, -hh, -hw + rBot, -hh);

  // 5つの大型リング端子の貫通穴
  for (const nx of notchXs) {
    const hole = new THREE.Path();
    hole.absarc(nx, RING_PIN_Y, RING_HOLE_RADIUS, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  return shape;
}

/** ShapeGeometry の UV を [0, 1] に正規化（CanvasTexture がズレなく1対1で貼れる） */
function createNormalizedFaceGeometry(shape: THREE.Shape): THREE.ShapeGeometry {
  const geo = new THREE.ShapeGeometry(shape, 28);
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv[i * 2] = (x + BOARD_WIDTH / 2) / BOARD_WIDTH;
    uv[i * 2 + 1] = (y + BOARD_HEIGHT / 2) / BOARD_HEIGHT;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

/** 裏面のリアルさを高める微細な表面実装コンデンサ・抵抗・水晶発振子（非インタラクティブ装飾） */
const DecorativeSmdPassives: React.FC = () => {
  const smdItems: Array<{ pos: [number, number]; rot?: number; w: number; h: number; color: string }> = [
    // CPU周辺の水晶発振子＆デカップリングコンデンサ
    { pos: [0.68, 0.85], w: 0.2, h: 0.14, color: '#cbd5e1' },
    { pos: [1.72, 0.65], w: 0.12, h: 0.06, color: '#b4834b' },
    { pos: [1.72, 0.52], w: 0.12, h: 0.06, color: '#b4834b' },
    { pos: [1.72, 0.39], w: 0.12, h: 0.06, color: '#272f3a' },
    { pos: [0.62, 0.12], w: 0.12, h: 0.06, color: '#b4834b' },
    { pos: [0.62, -0.02], w: 0.12, h: 0.06, color: '#272f3a' },
    // USB・電源レギュレータ周辺
    { pos: [-0.52, 1.38], w: 0.22, h: 0.14, color: '#1f2630' },
    { pos: [-1.45, 1.15], w: 0.14, h: 0.07, color: '#b4834b' },
    { pos: [-1.45, 1.0], w: 0.14, h: 0.07, color: '#b4834b' },
    { pos: [-1.85, 0.68], w: 0.12, h: 0.06, color: '#272f3a' },
    { pos: [-1.85, 0.54], w: 0.12, h: 0.06, color: '#b4834b' },
    { pos: [1.18, -0.68], w: 0.12, h: 0.06, color: '#b4834b' },
    { pos: [1.02, -0.68], w: 0.12, h: 0.06, color: '#272f3a' },
  ];

  return (
    <group>
      {smdItems.map((item, i) => (
        <group key={i} position={[item.pos[0], item.pos[1], BACK_Z - 0.022]} rotation={[0, 0, item.rot ?? 0]}>
          <mesh>
            <boxGeometry args={[item.w, item.h, 0.036]} />
            <meshStandardMaterial color={item.color} roughness={0.42} metalness={item.color === '#cbd5e1' ? 0.85 : 0.15} />
          </mesh>
          <mesh position={[-item.w * 0.45, 0, 0]}>
            <boxGeometry args={[0.025, item.h * 0.96, 0.038]} />
            <meshStandardMaterial color="#d4dce6" metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh position={[item.w * 0.45, 0, 0]}>
            <boxGeometry args={[0.025, item.h * 0.96, 0.038]} />
            <meshStandardMaterial color="#d4dce6" metalness={0.9} roughness={0.22} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const MicrobitBoard: React.FC = () => {
  const mode = useLabStore((s) => s.mode);
  const installedParts = useLabStore((s) => s.installedParts);
  const ledPattern = useLabStore((s) => s.ledPattern);
  const activeMissionId = useLabStore((s) => s.activeMissionId);
  const wires = useLabStore((s) => s.wires);
  const isRunning = useLabStore((s) => s.isRunning);
  const ambientLight = useLabStore((s) => s.ambientLight);
  const extButtonPressed = useLabStore((s) => s.extButtonPressed);
  const potValue = useLabStore((s) => s.potValue);
  const distanceCm = useLabStore((s) => s.distanceCm);
  const soilMoisture = useLabStore((s) => s.soilMoisture);
  const simLevel = useLabStore((s) => s.simLevel);
  const simToggle = useLabStore((s) => s.simToggle);

  const [cameraOnFront, setCameraOnFront] = useState(true);
  const lastFrontRef = useRef(true);

  const textures = useMemo(() => createPcbTextures(), []);
  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  const { extrudeGeo, faceGeo } = useMemo(() => {
    const shape = createMicrobitBoardShape();
    const bevel = 0.012;
    const innerDepth = BOARD_THICKNESS - bevel * 2;
    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: innerDepth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 28,
    });
    extrude.translate(0, 0, -innerDepth / 2);

    const face = createNormalizedFaceGeometry(shape);
    return { extrudeGeo: extrude, faceGeo: face };
  }, []);

  useEffect(() => {
    return () => {
      extrudeGeo.dispose();
      faceGeo.dispose();
    };
  }, [extrudeGeo, faceGeo]);

  useFrame(({ camera }) => {
    const isFront = camera.position.z >= 0;
    if (isFront !== lastFrontRef.current) {
      lastFrontRef.current = isFront;
      setCameraOnFront(isFront);
    }
  });

  // ワークベンチ実行中は全30ミッションに応じたLEDパターンを自動表示
  const effectiveLedPattern = useMemo<LedPatternId>(() => {
    if (mode === 'assembly') {
      return installedParts.includes('led-matrix') ? 'heart' : 'off';
    }
    if (mode !== 'workbench') return ledPattern;
    const mission = WORKBENCH_MISSIONS.find((m) => m.id === activeMissionId);
    if (!mission) return ledPattern;
    const diag = mission.validate(wires);
    if (diag.shortCircuit || diag.overcurrent) return 'alert';
    if (!isRunning || !diag.canRun) return 'off';
    switch (mission.rigKind) {
      case 'led-resistor':
      case 'parallel-leds':
        return 'smile';
      case 'traffic-light':
      case 'servo':
      case 'dual-servo':
      case 'pot-servo':
      case 'dc-fan':
      case 'led-bar-meter':
        return 'arrow';
      case 'ext-button-led':
        return extButtonPressed ? 'heart' : 'off';
      case 'doorbell-buzzer':
        return extButtonPressed ? 'music' : 'off';
      case 'buzzer':
        return 'music';
      case 'police-leds':
        return 'alert';
      case 'rgb-led':
      case 'neopixel-strip':
        return 'heart';
      case 'servo-gate':
      case 'vibration-motor':
      case 'pir-light':
      case 'touch-lamp':
      case 'relay-lamp':
        return simToggle ? 'sun' : 'off';
      case 'light-auto-led':
        return ambientLight < 50 ? 'moon' : 'sun';
      case 'pot-dimmer':
        return potValue > 10 ? 'sun' : 'off';
      case 'temp-alarm':
        return Math.round((simLevel / 100) * 45) >= 30 ? 'alert' : 'smile';
      case 'sound-sensor-led':
        return simLevel >= 60 ? 'music' : 'off';
      case 'ultrasonic':
        return distanceCm < 20 ? 'alert' : 'smile';
      case 'reed-door':
        return simLevel >= 40 ? 'alert' : 'smile';
      case 'ir-line':
        return simLevel >= 35 && simLevel <= 65 ? 'arrow' : 'off';
      case 'soil-pump':
        return soilMoisture < 35 ? 'alert' : 'smile';
      case 'rain-servo':
        return simLevel >= 50 ? 'moon' : 'sun';
      case 'tilt-alarm':
      case 'fire-fan':
        return simLevel >= 50 ? 'alert' : 'smile';
      default:
        return 'heart';
    }
  }, [
    mode,
    installedParts,
    ledPattern,
    activeMissionId,
    wires,
    isRunning,
    ambientLight,
    extButtonPressed,
    potValue,
    distanceCm,
    soilMoisture,
    simLevel,
    simToggle,
  ]);

  const ringXs = [
    RING_PIN_X.p0,
    RING_PIN_X.p1,
    RING_PIN_X.p2,
    RING_PIN_X.v3,
    RING_PIN_X.gnd,
  ];

  const visibleParts = useMemo(() => {
    if (mode !== 'assembly') return MICROBIT_PARTS;
    return MICROBIT_PARTS.filter(
      (part) => !part.assembleable || installedParts.includes(part.id)
    );
  }, [mode, installedParts]);

  return (
    <group>
      {/* 1. PCB 基板本体（FR-4 + マットブラックソルダーマスク ExtrudeGeometry） */}
      <mesh geometry={extrudeGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#151b24" roughness={0.62} metalness={0.18} />
      </mesh>

      {/* 2. 表面（FRONT +Z）プロシージャル Canvas テクスチャ面 */}
      <mesh geometry={faceGeo} position={[0, 0, FRONT_Z + 0.0015]} receiveShadow>
        <meshStandardMaterial
          map={textures.frontMap}
          roughnessMap={textures.frontRoughnessMap}
          roughness={0.85}
          metalness={0.32}
        />
      </mesh>

      {/* 3. 裏面（BACK -Z）プロシージャル Canvas テクスチャ面（Y軸180°回転で文字が正立！） */}
      <mesh
        geometry={faceGeo}
        position={[0, 0, BACK_Z - 0.0015]}
        rotation={[0, Math.PI, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          map={textures.backMap}
          roughnessMap={textures.backRoughnessMap}
          roughness={0.85}
          metalness={0.32}
        />
      </mesh>

      {/* 4. 5つの貫通リング穴の内部金メッキ（ENIG スルーホールメッキ） */}
      {ringXs.map((nx, idx) => (
        <mesh
          key={idx}
          position={[nx, RING_PIN_Y, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry
            args={[RING_HOLE_RADIUS + 0.002, RING_HOLE_RADIUS + 0.002, BOARD_THICKNESS + 0.006, 28, 1, true]}
          />
          <meshStandardMaterial
            color="#E8BE4B"
            metalness={0.92}
            roughness={0.22}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* 5. 裏面の微細な装飾チップ部品 */}
      <DecorativeSmdPassives />

      {/* 6. 表裏の全電子パーツ */}
      {visibleParts.map((part) => (
        <PartMesh
          key={part.id}
          part={part}
          cameraOnFront={cameraOnFront}
          effectiveLedPattern={effectiveLedPattern}
        />
      ))}

      {/* 7. はんだ付け完了パーティクル */}
      <SolderEffect />
    </group>
  );
};
