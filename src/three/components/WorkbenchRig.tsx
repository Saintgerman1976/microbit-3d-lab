import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { MICROBIT_TERMINALS, WORKBENCH_MISSIONS } from '../../data/missions';
import { getMissionBreadboardSlots } from '../../data/breadboardSlots';
import { useLabStore, type TrafficPhase } from '../../store/useLabStore';
import { BB_POS, BB_TOP_Y, bbSurface, deskSurface } from '../workbenchLayout';
import { WorkbenchDesk } from './WorkbenchDesk';
import { SlotAnimatedMount, UninsertedSlotGuide } from './BreadboardSlotOverlay';
import {
  AxialResistor3D,
  BulletLed3D,
  DeskLamp3D,
  LabelBadge,
  MabuchiFan3D,
  PcbModuleBase,
  PiezoBuzzer3D,
  RotaryPot3D,
  Sg90Servo3D,
  TactSwitch12mm3D,
} from './WorkbenchParts';
import type { CircuitDiagnostic, TerminalNode, WireConnection } from '../../types/microbit';

/** クリック可能な3D端子ピン（micro:bit側は正面+Zリング、ブレッドボード側は垂直+Yジャンパーピン） */
const TerminalPinMesh: React.FC<{
  node: TerminalNode;
  isPending: boolean;
  isConnected: boolean;
}> = ({ node, isPending, isConnected }) => {
  const ringRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const clickTerminal = useLabStore((s) => s.clickTerminal);
  const pendingTerminalId = useLabStore((s) => s.pendingTerminalId);
  const isMb = node.owner === 'microbit';

  useFrame(({ clock }) => {
    if (!ringRef.current) return;
    if (isPending) {
      ringRef.current.scale.setScalar(1.16 + Math.sin(clock.getElapsedTime() * 7) * 0.2);
    } else if (hovered || pendingTerminalId) {
      ringRef.current.scale.setScalar(1.03 + Math.sin(clock.getElapsedTime() * 4) * 0.08);
    } else {
      ringRef.current.scale.setScalar(1);
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    clickTerminal(node.id);
  };

  return (
    <group
      position={node.position}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* 端子ポスト本体 */}
      <mesh rotation={isMb ? [Math.PI / 2, 0, 0] : [0, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.11, 0.28, 12]} />
        <meshStandardMaterial
          color={isPending ? '#00D084' : hovered ? '#38BDF8' : node.color}
          emissive={isPending ? '#00D084' : hovered ? '#38BDF8' : '#000000'}
          emissiveIntensity={isPending ? 1.2 : hovered ? 0.65 : 0}
          metalness={0.78}
          roughness={0.22}
        />
      </mesh>
      {/* クリック領域ガイドリング */}
      <mesh
        ref={ringRef}
        position={isMb ? [0, 0, 0.14] : [0, -0.08, 0]}
        rotation={isMb ? [0, 0, 0] : [-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.14, 0.21, 24]} />
        <meshBasicMaterial
          color={isPending ? '#00D084' : hovered ? '#38BDF8' : isConnected ? '#FACC15' : '#94A3B8'}
          transparent
          opacity={isPending || hovered ? 0.96 : 0.7}
          side={THREE.DoubleSide}
        />
      </mesh>
      <Html
        position={isMb ? [0, -0.34, 0.16] : [0, 0.34, 0.26]}
        center
        distanceFactor={10.5}
        zIndexRange={[10, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div
          className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-extrabold border shadow ${
            isPending
              ? 'bg-emerald-400 text-slate-950 border-emerald-200 scale-110'
              : hovered
                ? 'bg-sky-400 text-slate-950 border-sky-200'
                : 'bg-slate-900/92 text-slate-100 border-slate-600/80'
          }`}
        >
          {node.shortLabel}
        </div>
      </Html>
    </group>
  );
};

/** 3D ワニ口クリップ付きジャンパーケーブル（机上をアーチ状に美しく渡る＋電流粒子フロー） */
const WireCableMesh: React.FC<{
  wire: WireConnection;
  fromPos: [number, number, number];
  toPos: [number, number, number];
  fromIsMb: boolean;
  toIsMb: boolean;
  wireIndex: number;
  energized: boolean;
  danger: boolean;
}> = ({ wire, fromPos, toPos, fromIsMb, toIsMb, wireIndex, energized, danger }) => {
  const [hovered, setHovered] = useState(false);
  const pulse1Ref = useRef<THREE.Mesh>(null);
  const pulse2Ref = useRef<THREE.Mesh>(null);
  const removeWire = useLabStore((s) => s.removeWire);

  const { curve, tubeGeo } = useMemo(() => {
    const start = new THREE.Vector3(...fromPos);
    const end = new THREE.Vector3(...toPos);
    const dist = start.distanceTo(end);
    // 実験台とブレッドボードの上空を自然にアーチを描く3D曲線
    const archY = Math.max(start.y, end.y) + 1.05 + (wireIndex % 5) * 0.26 + dist * 0.08;
    const mid1 = new THREE.Vector3(
      THREE.MathUtils.lerp(start.x, end.x, 0.28),
      archY,
      THREE.MathUtils.lerp(start.z, end.z, 0.28) + (fromIsMb ? 0.55 : 0.25)
    );
    const mid2 = new THREE.Vector3(
      THREE.MathUtils.lerp(start.x, end.x, 0.72),
      archY - 0.12,
      THREE.MathUtils.lerp(start.z, end.z, 0.72) + (toIsMb ? 0.55 : 0.25)
    );
    const c = new THREE.CatmullRomCurve3([start, mid1, mid2, end]);
    const geo = new THREE.TubeGeometry(c, 24, 0.048, 8, false);
    return { curve: c, tubeGeo: geo };
  }, [fromPos, toPos, fromIsMb, toIsMb, wireIndex]);

  useFrame(({ clock }) => {
    if (!energized) return;
    const t1 = (clock.getElapsedTime() * 0.85 + wireIndex * 0.2) % 1;
    const t2 = (t1 + 0.5) % 1;
    if (pulse1Ref.current) curve.getPointAt(t1, pulse1Ref.current.position);
    if (pulse2Ref.current) curve.getPointAt(t2, pulse2Ref.current.position);
  });

  const displayColor = danger ? '#FF3B30' : hovered ? '#FB7185' : wire.color;

  return (
    <group>
      <mesh
        geometry={tubeGeo}
        onClick={(e) => {
          e.stopPropagation();
          removeWire(wire.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <meshStandardMaterial
          color={displayColor}
          emissive={danger ? '#FF2A1F' : energized ? wire.color : '#000000'}
          emissiveIntensity={danger ? 0.9 : energized ? 0.25 : 0}
          roughness={0.38}
          metalness={0.12}
        />
      </mesh>
      {/* micro:bit側はワニ口クリップ保護ブーツ、ブレッドボード側は黒DuPontプラグ */}
      {[
        { pos: fromPos, isMb: fromIsMb },
        { pos: toPos, isMb: toIsMb },
      ].map((endPt, idx) =>
        endPt.isMb ? (
          <group key={idx} position={endPt.pos}>
            <mesh position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.13, 0.42, 12]} />
              <meshStandardMaterial color={displayColor} roughness={0.45} />
            </mesh>
            <mesh position={[0, 0, 0.02]}>
              <boxGeometry args={[0.12, 0.12, 0.18]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
            </mesh>
          </group>
        ) : (
          <mesh key={idx} position={[endPt.pos[0], endPt.pos[1] + 0.14, endPt.pos[2]]} castShadow>
            <boxGeometry args={[0.16, 0.34, 0.16]} />
            <meshStandardMaterial color="#181F2A" roughness={0.45} />
          </mesh>
        )
      )}

      {energized && !danger && (
        <>
          <mesh ref={pulse1Ref}>
            <sphereGeometry args={[0.085, 10, 10]} />
            <meshBasicMaterial color="#FEF08A" />
          </mesh>
          <mesh ref={pulse2Ref}>
            <sphereGeometry args={[0.085, 10, 10]} />
            <meshBasicMaterial color="#67E8F9" />
          </mesh>
        </>
      )}
    </group>
  );
};

// ============================================================================
// 全30実験・実寸市販品＆ダイナミック実験台リグ群
// ============================================================================

/** M1: 220Ω抵抗 + 5mm赤色LED（過電流時はリアルなオレンジ火花バースト！） */
const LedResistorRig: React.FC<{ lit: boolean; overcurrent: boolean; has0: boolean; has1: boolean }> = ({
  lit,
  overcurrent,
  has0,
  has1,
}) => (
  <group>
    <SlotAnimatedMount inserted={has0}>
      <AxialResistor3D position={bbSurface(-1.47, -0.15)} label="220Ω 抵抗 (RD25S)" />
    </SlotAnimatedMount>
    <SlotAnimatedMount inserted={has1}>
      <BulletLed3D
        position={bbSurface(2.01, -0.15)}
        color="#FF3B30"
        offColor="#7F1D1D"
        intensity={lit ? 1 : 0}
        alert={overcurrent}
        label={overcurrent ? '過電流！抵抗を入れよう' : lit ? '5mm赤LED 点灯中！' : '5mm 赤色LED'}
      />
    </SlotAnimatedMount>
  </group>
);

/** M2: Keyestudio KS0310 信号機モジュール（56×21mm）＋ 連動して走ったり止まったりするミニカー！ */
const TrafficLightRig: React.FC<{ active: boolean; has0: boolean }> = ({ active, has0 }) => {
  const trafficPhase = useLabStore((s) => s.trafficPhase);
  const trafficAuto = useLabStore((s) => s.trafficAuto);
  const [autoPhase, setAutoPhase] = useState<TrafficPhase>('green');
  const lastRef = useRef<TrafficPhase>('green');
  const carRef = useRef<THREE.Group>(null);
  const carXRef = useRef(-2.4);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    if (active && trafficAuto) {
      const c = clock.getElapsedTime() % 5.4;
      const next: TrafficPhase = c < 2.4 ? 'green' : c < 3.4 ? 'yellow' : 'red';
      if (next !== lastRef.current) {
        lastRef.current = next;
        setAutoPhase(next);
      }
    }
    const cur = active ? (trafficAuto ? lastRef.current : trafficPhase) : null;
    if (carRef.current) {
      let spd = 0;
      if (cur === 'green') spd = 2.6;
      else if (cur === 'yellow') spd = 0.9;
      else if (cur === 'red') {
        // 赤信号では停止線 (-0.45) の手前でピタッと停止！通過済みなら抜け切る
        spd = carXRef.current < -0.55 || carXRef.current > -0.1 ? 2.2 : 0;
        if (carXRef.current < -0.45 && carXRef.current + spd * dt >= -0.52) {
          carXRef.current = -0.52;
          spd = 0;
        }
      }
      carXRef.current += spd * dt;
      if (carXRef.current > 2.6) carXRef.current = -2.6;
      carRef.current.position.x = carXRef.current;
    }
  });

  const cur = active ? (trafficAuto ? autoPhase : trafficPhase) : null;
  const lamps: Array<{ key: TrafficPhase; y: number; on: string; off: string; label: string }> = [
    { key: 'red', y: 3.35, on: '#FF3B30', off: '#4A1818', label: '赤（止まれ）' },
    { key: 'yellow', y: 2.35, on: '#FACC15', off: '#4A3B12', label: '黄（注意）' },
    { key: 'green', y: 1.35, on: '#10B981', off: '#0F3B2B', label: '青（進め）' },
  ];
  const litLamp = lamps.find((l) => l.key === cur);

  return (
    <group>
      {/* KS0310 実寸立型3色信号機モジュール（幅21mm × 高56mm = 2.1×5.6cm） */}
      <SlotAnimatedMount inserted={has0}>
        <group position={bbSurface(-1.4, -0.35)}>
          <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.7, 4.4, 0.55]} />
            <meshStandardMaterial color="#181F2B" roughness={0.45} metalness={0.2} />
          </mesh>
          {lamps.map((lamp) => {
            const isLit = cur === lamp.key;
            return (
              <group key={lamp.key} position={[0, lamp.y, 0.3]}>
                {/* 黒い日よけフード */}
                <mesh position={[0, 0.24, 0.14]}>
                  <boxGeometry args={[0.92, 0.08, 0.34]} />
                  <meshStandardMaterial color="#0F172A" />
                </mesh>
                <mesh>
                  <sphereGeometry args={[0.36, 22, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
                  <meshStandardMaterial
                    color={isLit ? lamp.on : lamp.off}
                    emissive={isLit ? lamp.on : '#000000'}
                    emissiveIntensity={isLit ? 3.5 : 0}
                  />
                </mesh>
                {isLit && <pointLight position={[0, 0, 0.6]} color={lamp.on} intensity={3.2} distance={4.5} />}
              </group>
            );
          })}
          <LabelBadge
            pos={[0, 4.95, 0]}
            text={litLamp ? `信号：${litLamp.label}` : 'KS0310 信号機モジュール'}
            active={Boolean(litLamp)}
          />
        </group>
      </SlotAnimatedMount>

      {/* 実験台右奥のミニ交差点＆信号と連動して走るミニカー！ */}
      <group position={deskSurface(3.15, -3.2)}>
        <mesh position={[0, 0.05, 0]} receiveShadow>
          <boxGeometry args={[6.0, 0.1, 2.4]} />
          <meshStandardMaterial color="#1E293B" roughness={0.85} />
        </mesh>
        {/* 横断歩道と停止線 */}
        <mesh position={[0.1, 0.11, 0]}>
          <boxGeometry args={[0.14, 0.01, 2.1]} />
          <meshBasicMaterial color="#F8FAFC" />
        </mesh>
        {[-0.7, -0.25, 0.25, 0.7].map((cz, i) => (
          <mesh key={i} position={[0.8, 0.11, cz]}>
            <boxGeometry args={[0.9, 0.01, 0.22]} />
            <meshBasicMaterial color="#F8FAFC" />
          </mesh>
        ))}
        {/* 走るミニチュアカー */}
        <group ref={carRef} position={[-2.2, 0.38, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.35, 0.42, 0.78]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.3} metalness={0.2} />
          </mesh>
          <mesh position={[-0.08, 0.34, 0]} castShadow>
            <boxGeometry args={[0.72, 0.32, 0.68]} />
            <meshStandardMaterial color="#E0F2FE" roughness={0.25} />
          </mesh>
          {[-0.4, 0.4].map((wx, i) =>
            [-0.42, 0.42].map((wz, j) => (
              <mesh key={`${i}-${j}`} position={[wx, -0.18, wz]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.18, 0.18, 0.12, 14]} />
                <meshStandardMaterial color="#0F172A" />
              </mesh>
            ))
          )}
        </group>
      </group>
    </group>
  );
};

/** M5: パトランプ交互フラッシュ（回転ライトビーム付き！） */
const PoliceLedsRig: React.FC<{ active: boolean; has0: boolean; has1: boolean }> = ({
  active,
  has0,
  has1,
}) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const [phase, setPhase] = useState(0);
  const lastRef = useRef(0);
  const beamRef = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    if (!active) return;
    const hz = 2 + (simLevel / 100) * 8;
    const p = Math.floor(clock.getElapsedTime() * hz) % 2;
    if (p !== lastRef.current) {
      lastRef.current = p;
      setPhase(p);
    }
    if (beamRef.current) {
      beamRef.current.rotation.y += delta * (4 + (simLevel / 100) * 10);
    }
  });

  return (
    <group>
      <SlotAnimatedMount inserted={has0}>
        <BulletLed3D
          position={bbSurface(-1.9, -0.2)}
          color="#FF3B30"
          offColor="#4A1818"
          intensity={active && phase === 0 ? 1 : 0}
          withResistor
          label={active && phase === 0 ? '赤 FLASH!' : '赤パトランプ'}
        />
      </SlotAnimatedMount>
      <SlotAnimatedMount inserted={has1}>
        <BulletLed3D
          position={bbSurface(1.9, -0.2)}
          color="#3B82F6"
          offColor="#172554"
          intensity={active && phase === 1 ? 1 : 0}
          withResistor
          label={active && phase === 1 ? '青 FLASH!' : '青パトランプ'}
        />
      </SlotAnimatedMount>
      {/* 実験台上を掃くダイナミック回転フラッシュビーム */}
      {active && has0 && has1 && (
        <group ref={beamRef} position={bbSurface(phase === 0 ? -1.9 : 1.9, -0.2)}>
          <mesh position={[0, 1.2, 1.5]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.9, 2.8, 18, 1, true]} />
            <meshBasicMaterial
              color={phase === 0 ? '#FF3B30' : '#3B82F6'}
              transparent
              opacity={0.22}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};

/** M8: 5mm フルカラーRGB LED + すりガラス光拡散ドーム */
const RgbLedRig: React.FC<{ active: boolean }> = ({ active }) => {
  const rgbState = useLabStore((s) => s.rgbState);
  const r = active && rgbState.r ? 255 : 0;
  const g = active && rgbState.g ? 255 : 0;
  const b = active && rgbState.b ? 255 : 0;
  const lit = r > 0 || g > 0 || b > 0;
  const hex = lit ? `rgb(${r}, ${g}, ${b})` : '#334155';
  const name = !active
    ? 'OSTA5131A RGB LED'
    : !lit
      ? '消灯'
      : r && g && b
        ? '白（R+G+B）'
        : r && g
          ? 'きいろ（R+G）'
          : g && b
            ? '水色（G+B）'
            : r && b
              ? 'ピンク（R+B）'
              : r
                ? '赤（R）'
                : g
                  ? '緑（G）'
                  : '青（B）';

  return (
    <group position={bbSurface(0, -0.25)}>
      {/* 3本の220Ω保護抵抗 */}
      <AxialResistor3D position={[-1.8, 0, 0.5]} />
      <AxialResistor3D position={[0, 0, 0.5]} />
      <AxialResistor3D position={[1.8, 0, 0.5]} />
      {/* 5mm 4本足RGB LED + フロストアクリル拡散グローブ（混色が実験台に広がる！） */}
      <mesh position={[0, 0.35, -0.45]} castShadow>
        <cylinderGeometry args={[0.92, 1.0, 0.25, 24]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.15, -0.45]} castShadow>
        <sphereGeometry args={[0.88, 26, 20]} />
        <meshStandardMaterial
          color={lit ? hex : '#CBD5E1'}
          emissive={lit ? hex : '#000000'}
          emissiveIntensity={lit ? 2.5 : 0}
          roughness={0.25}
          transparent
          opacity={0.9}
        />
      </mesh>
      {lit && <pointLight position={[0, 1.5, -0.2]} color={hex} intensity={5.2} distance={7.5} />}
      <LabelBadge pos={[0, 2.55, -0.45]} text={name} active={lit} />
    </group>
  );
};

/** M9: 実寸 WS2812B 8連 NeoPixel RGB LEDスティック（CJMCU-2812-8: 51×10mm） */
const NeoPixelStripRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simMode = useLabStore((s) => s.simMode);
  const meshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const lightRef = useRef<THREE.PointLight>(null);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    for (let i = 0; i < 8; i++) {
      const m = meshRefs.current[i];
      if (!m) continue;
      const mat = m.material as THREE.MeshStandardMaterial;
      if (!active) {
        mat.color.set('#334155');
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
        continue;
      }
      if (simMode === 0) {
        tmpColor.setHSL((t * 0.4 + i * 0.125) % 1, 0.96, 0.55);
        mat.color.copy(tmpColor);
        mat.emissive.copy(tmpColor);
        mat.emissiveIntensity = 3.0;
        if (i === 3 && lightRef.current) lightRef.current.color.copy(tmpColor);
      } else if (simMode === 1) {
        const idx = Math.floor(t * 7) % 8;
        const dist = Math.abs(idx - i);
        const on = dist === 0;
        const trail = dist === 1;
        mat.color.set(on ? '#FF3B30' : trail ? '#991B1B' : '#2D1A1E');
        mat.emissive.set(on || trail ? '#FF3B30' : '#000000');
        mat.emissiveIntensity = on ? 3.5 : trail ? 1.2 : 0;
        if (lightRef.current) lightRef.current.color.set('#FF3B30');
      } else {
        mat.color.set('#00D084');
        mat.emissive.set('#00D084');
        mat.emissiveIntensity = 2.6;
        if (lightRef.current) lightRef.current.color.set('#00D084');
      }
    }
  });

  return (
    <group position={bbSurface(0, -0.25)}>
      {/* 51×10mm 黒基板スティック（見やすく25°チルトマウント） */}
      <group position={[0, 0.75, 0]} rotation={[-0.38, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[5.1, 1.0, 0.18]} />
          <meshStandardMaterial color="#111827" roughness={0.42} />
        </mesh>
        {Array.from({ length: 8 }).map((_, idx) => {
          const x = -2.1 + idx * 0.6;
          return (
            <group key={idx} position={[x, 0, 0.12]}>
              <mesh>
                <boxGeometry args={[0.42, 0.42, 0.1]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
              </mesh>
              <mesh
                ref={(el) => {
                  meshRefs.current[idx] = el;
                }}
                position={[0, 0, 0.06]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <cylinderGeometry args={[0.16, 0.16, 0.04, 16]} />
                <meshStandardMaterial color="#334155" />
              </mesh>
            </group>
          );
        })}
      </group>
      {active && <pointLight ref={lightRef} position={[0, 1.5, 0.6]} color="#00D084" intensity={4.0} distance={6.5} />}
      <LabelBadge
        pos={[0, 2.05, 0]}
        text={
          active
            ? simMode === 0
              ? 'WS2812B 8連：虹色ウェーブ♪'
              : simMode === 1
                ? 'WS2812B 8連：ナイトライダー'
                : 'WS2812B 8連：エメラルド点灯'
            : 'CJMCU-2812-8 NeoPixel 8連スティック'
        }
        active={active}
      />
    </group>
  );
};

/** M10: 3段階LEDレベルメーター（発光アクリルライトパイプ柱付き） */
const LedBarMeterRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const lv = !active ? 0 : simLevel >= 70 ? 3 : simLevel >= 35 ? 2 : simLevel >= 10 ? 1 : 0;
  const cols = [
    { x: -1.65, on: lv >= 1, color: '#10B981', off: '#0F3B2B', h: 1.4 },
    { x: 0, on: lv >= 2, color: '#FACC15', off: '#4A3B12', h: 2.2 },
    { x: 1.65, on: lv >= 3, color: '#FF3B30', off: '#4A1818', h: 3.1 },
  ];
  return (
    <group position={bbSurface(0, -0.3)}>
      {cols.map((c, i) => (
        <group key={i} position={[c.x, 0, 0]}>
          <mesh position={[0, c.h / 2, 0]} castShadow>
            <boxGeometry args={[0.92, c.h, 0.92]} />
            <meshStandardMaterial
              color={c.on ? c.color : c.off}
              emissive={c.on ? c.color : '#000000'}
              emissiveIntensity={c.on ? 2.6 : 0}
              transparent
              opacity={0.9}
              roughness={0.22}
            />
          </mesh>
          {c.on && <pointLight position={[0, c.h + 0.3, 0]} color={c.color} intensity={2.2} distance={4} />}
        </group>
      ))}
      <LabelBadge pos={[0, 3.7, 0]} text={active ? `レベルメーター：Lv ${lv} / 3 (${simLevel}%)` : '3段階LEDレベルメーター'} active={lv > 0} alert={lv === 3} />
    </group>
  );
};

/** M12: SG90踏切遮断機 ＋ 交互点滅警報灯 ＋ レール上を走るミニ列車！ */
const ServoGateRig: React.FC<{ active: boolean; has0: boolean; has1: boolean }> = ({
  active,
  has0,
  has1,
}) => {
  const simToggle = useLabStore((s) => s.simToggle);
  const closed = active && simToggle;
  const trainRef = useRef<THREE.Group>(null);
  const trainXRef = useRef(-4.2);
  const [flash, setFlash] = useState(0);
  const lastRef = useRef(0);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    if (closed) {
      const f = Math.floor(clock.getElapsedTime() * 4) % 2;
      if (f !== lastRef.current) {
        lastRef.current = f;
        setFlash(f);
      }
      trainXRef.current += dt * 4.5;
      if (trainXRef.current > 4.2) trainXRef.current = -4.2;
    } else {
      trainXRef.current = THREE.MathUtils.lerp(trainXRef.current, -4.2, 0.08);
    }
    if (trainRef.current) {
      trainRef.current.position.x = trainXRef.current;
      trainRef.current.visible = closed || trainXRef.current > -3.8;
    }
  });

  return (
    <group>
      <SlotAnimatedMount inserted={has0}>
        <Sg90Servo3D
          position={bbSurface(-1.85, -0.35)}
          targetDeg={closed ? 0 : 90}
          active={closed}
          armStyle="gate"
          label={closed ? '遮断機：閉鎖（列車通過中！）' : 'TowerPro SG90 踏切遮断機'}
        />
      </SlotAnimatedMount>
      {/* 踏切警報灯ポール */}
      <SlotAnimatedMount inserted={has1}>
        <group position={bbSurface(2.0, -0.35)}>
          <mesh position={[0, 1.45, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.12, 2.9, 14]} />
            <meshStandardMaterial color="#FACC15" roughness={0.4} />
          </mesh>
          <BulletLed3D position={[-0.45, 2.0, 0.1]} color="#FF3B30" offColor="#4A1818" intensity={closed && flash === 0 ? 1 : 0} scale={0.8} />
          <BulletLed3D position={[0.45, 2.0, 0.1]} color="#FF3B30" offColor="#4A1818" intensity={closed && flash === 1 ? 1 : 0} scale={0.8} />
          <LabelBadge pos={[0, 3.65, 0]} text={closed ? 'カンカンカン！警報中' : '踏切警報ランプ'} alert={closed} />
        </group>
      </SlotAnimatedMount>
      {/* 実験台右奥のミニ線路＆通過する列車 */}
      <group position={deskSurface(3.0, -3.2)}>
        {[-0.35, 0.35].map((rz, i) => (
          <mesh key={i} position={[0, 0.08, rz]}>
            <boxGeometry args={[6.4, 0.08, 0.08]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        {Array.from({ length: 11 }).map((_, i) => (
          <mesh key={i} position={[-2.8 + i * 0.56, 0.03, 0]}>
            <boxGeometry args={[0.16, 0.06, 1.1]} />
            <meshStandardMaterial color="#5C4026" roughness={0.85} />
          </mesh>
        ))}
        <group ref={trainRef} position={[-3.2, 0.62, 0]} visible={false}>
          <mesh castShadow>
            <boxGeometry args={[2.4, 0.92, 0.92]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.05, 0.47]}>
            <boxGeometry args={[2.35, 0.22, 0.02]} />
            <meshStandardMaterial color="#0284C7" />
          </mesh>
          <mesh position={[1.22, 0.12, 0]}>
            <sphereGeometry args={[0.14, 12, 12]} />
            <meshStandardMaterial color="#FEF08A" emissive="#FEF08A" emissiveIntensity={2.5} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/** M14: 実寸 1027 コイン型振動モーター（φ10×2.7mm）＋ 机上振動波紋！ */
const VibrationMotorRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simToggle = useLabStore((s) => s.simToggle);
  const discRef = useRef<THREE.Group>(null);
  const r1Ref = useRef<THREE.Mesh>(null);
  const r2Ref = useRef<THREE.Mesh>(null);
  const vibrating = active && simToggle;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (discRef.current) {
      if (vibrating) {
        discRef.current.position.x = Math.sin(t * 72) * 0.09;
        discRef.current.position.z = Math.cos(t * 85) * 0.09;
      } else {
        discRef.current.position.set(0, 0, 0);
      }
    }
    [r1Ref.current, r2Ref.current].forEach((r, idx) => {
      if (!r || !vibrating) return;
      const p = (t * 2.2 + idx * 0.5) % 1;
      r.scale.setScalar(0.7 + p * 2.2);
      (r.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.8;
    });
  });

  return (
    <group position={bbSurface(0, -0.25)}>
      <group ref={discRef}>
        <PcbModuleBase width={2.4} depth={1.8} color="#1E293B" pinCount={3} />
        {/* 実寸 φ10mm × 2.7mm コイン型振動モーター */}
        <mesh position={[0, 0.56, 0]} castShadow>
          <cylinderGeometry args={[0.52, 0.52, 0.28, 24]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.18} />
        </mesh>
      </group>
      {vibrating && (
        <>
          <mesh ref={r1Ref} position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.9, 1.05, 28]} />
            <meshBasicMaterial color="#F59E0B" transparent opacity={0.75} side={THREE.DoubleSide} />
          </mesh>
          <mesh ref={r2Ref} position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.9, 1.05, 28]} />
            <meshBasicMaterial color="#38BDF8" transparent opacity={0.75} side={THREE.DoubleSide} />
          </mesh>
        </>
      )}
      <LabelBadge pos={[0, 1.8, 0]} text={vibrating ? 'ブルブル振動中！(1027)' : '1027 コイン型振動モーター'} active={vibrating} />
    </group>
  );
};

/** M15: 2軸パン・チルト SG90ジンバルタレット ＋ レーザー照射ビーム！ */
const DualServoRig: React.FC<{ active: boolean }> = ({ active }) => {
  const servoAngle = useLabStore((s) => s.servoAngle);
  const servoAngle2 = useLabStore((s) => s.servoAngle2);
  const servoAutoSweep = useLabStore((s) => s.servoAutoSweep);
  const panRef = useRef<THREE.Group>(null);
  const tiltRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const aPan = active ? (servoAutoSweep ? 90 + Math.sin(t * 1.8) * 70 : servoAngle) : 90;
    const aTilt = active ? (servoAutoSweep ? 90 + Math.cos(t * 1.4) * 45 : servoAngle2) : 90;
    if (panRef.current) {
      panRef.current.rotation.y = THREE.MathUtils.lerp(panRef.current.rotation.y, -((aPan - 90) * Math.PI) / 180, 0.16);
    }
    if (tiltRef.current) {
      tiltRef.current.rotation.x = THREE.MathUtils.lerp(tiltRef.current.rotation.x, ((aTilt - 90) * Math.PI) / 180, 0.16);
    }
  });

  return (
    <group position={bbSurface(0, -0.35)}>
      {/* 下段パンサーボ (SG90) */}
      <Sg90Servo3D position={[0, 0, 0]} targetDeg={90} active={active} armStyle="none" />
      {/* パン回転する上部チルトヨーク */}
      <group ref={panRef} position={[0.52, 2.75, 0]}>
        <mesh position={[0, 0.35, 0]} castShadow>
          <boxGeometry args={[1.9, 0.22, 1.4]} />
          <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.35} />
        </mesh>
        {/* チルト回転ヘッド（2台目SG90＋光学センサーポッド） */}
        <group ref={tiltRef} position={[0, 1.15, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.45, 1.15, 1.18]} />
            <meshStandardMaterial color="#1D4ED8" roughness={0.3} transparent opacity={0.88} />
          </mesh>
          <mesh position={[0, 0.1, 0.68]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.28, 0.32, 0.35, 18]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          {/* 緑色レーザーポインタースキャンビーム */}
          {active && (
            <mesh position={[0, 0.1, 2.4]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.04, 0.24, 3.2, 14, 1, true]} />
              <meshBasicMaterial color="#10B981" transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          )}
        </group>
      </group>
      <LabelBadge pos={[0.4, 4.9, 0]} text={active ? '2軸パン・チルト 稼働中！' : 'SG90×2 パン・チルト雲台'} active={active} />
    </group>
  );
};

/** M16: KY-018 CdS光センサー ＋ 空に浮かぶ太陽/月オーブ＆自動点灯LED */
const LightAutoLedRig: React.FC<{ active: boolean; has0: boolean; has1: boolean }> = ({
  active,
  has0,
  has1,
}) => {
  const ambientLight = useLabStore((s) => s.ambientLight);
  const dark = ambientLight < 50;
  const ledOn = active && dark;
  const orbY = 1.6 + (ambientLight / 100) * 2.1;

  return (
    <group>
      <SlotAnimatedMount inserted={has0}>
        <group position={bbSurface(-1.78, -0.25)}>
          <PcbModuleBase width={1.8} depth={1.5} color="#0F5132" pinCount={3} />
          {/* φ5mm CdSセル（赤いジグザグ受光面） */}
          <mesh position={[0, 0.56, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.26, 20]} />
            <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={(ambientLight / 100) * 1.4} />
          </mesh>
          {/* 明るさ連動で上下する太陽／月オーブ */}
          <mesh position={[0, orbY, -1.2]}>
            <sphereGeometry args={[0.48, 20, 20]} />
            <meshStandardMaterial
              color={dark ? '#93C5FD' : '#FDE047'}
              emissive={dark ? '#3B82F6' : '#F59E0B'}
              emissiveIntensity={dark ? 1.0 : 2.5}
            />
          </mesh>
          {!dark && <pointLight position={[0, orbY, -1.0]} color="#FEF08A" intensity={(ambientLight / 100) * 3.5} distance={6} />}
          <LabelBadge pos={[0, 2.0, 0]} text={`KY-018 光センサー (${ambientLight}%)`} />
        </group>
      </SlotAnimatedMount>
      <SlotAnimatedMount inserted={has1}>
        <BulletLed3D
          position={bbSurface(2.01, -0.25)}
          color="#10B981"
          offColor="#064E3B"
          intensity={ledOn ? 1 : 0}
          withResistor
          label={ledOn ? '暗さ検知：自動点灯！' : '自動ナイトライト (待機)'}
        />
      </SlotAnimatedMount>
    </group>
  );
};

/** M19: TMP36GT9Z 温度センサー ＋ 上昇するガラス温度計柱＆熱波リング */
const TempAlarmRig: React.FC<{ active: boolean; has0: boolean; has1: boolean }> = ({
  active,
  has0,
  has1,
}) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const tempC = Math.round((simLevel / 100) * 45);
  const hot = active && tempC >= 30;
  const colH = Math.max(0.25, (simLevel / 100) * 3.1);

  return (
    <group>
      <SlotAnimatedMount inserted={has0}>
        <group position={bbSurface(-1.78, -0.25)}>
          {/* 実寸 TO-92 パッケージ TMP36GT9Z (4.6×4.6mm) */}
          <mesh position={[0, 0.56, 0.35]} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 0.48, 16, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color="#111827" roughness={0.4} />
          </mesh>
          {/* 横に立てたリアル3Dガラス温度計カラム（赤液が上下！） */}
          <group position={[0, 0, -0.75]}>
            <mesh position={[0, 1.9, 0]}>
              <cylinderGeometry args={[0.32, 0.32, 3.6, 18]} />
              <meshStandardMaterial color="#E2E8F0" transparent opacity={0.28} roughness={0.12} />
            </mesh>
            <mesh position={[0, 0.35, 0]}>
              <sphereGeometry args={[0.46, 18, 18]} />
              <meshStandardMaterial color={tempC >= 30 ? '#EF4444' : '#38BDF8'} emissive={tempC >= 30 ? '#EF4444' : '#0284C7'} emissiveIntensity={1.5} />
            </mesh>
            <mesh position={[0, 0.45 + colH / 2, 0]}>
              <cylinderGeometry args={[0.18, 0.18, colH, 16]} />
              <meshStandardMaterial color={tempC >= 30 ? '#EF4444' : '#38BDF8'} emissive={tempC >= 30 ? '#EF4444' : '#0284C7'} emissiveIntensity={1.6} />
            </mesh>
          </group>
          <LabelBadge pos={[0, 4.15, -0.5]} text={`TMP36 気温：${tempC}℃`} alert={hot} />
        </group>
      </SlotAnimatedMount>
      <SlotAnimatedMount inserted={has1}>
        <BulletLed3D
          position={bbSurface(2.01, -0.25)}
          color="#FF3B30"
          offColor="#4A1818"
          intensity={hot ? 1 : 0}
          withResistor
          alert={hot}
          label={hot ? '30℃超え：熱中症警告！' : '警告LED (待機)'}
        />
      </SlotAnimatedMount>
    </group>
  );
};

/** M20: KY-037 / MAX4466 音センサー（36×15mm 赤基板）＋ 飛び込む3D音波リング */
const SoundSensorRig: React.FC<{ active: boolean; has0: boolean; has1: boolean }> = ({
  active,
  has0,
  has1,
}) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const loud = active && simLevel >= 60;
  const waveRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!waveRef.current) return;
    if (simLevel < 15) {
      waveRef.current.visible = false;
      return;
    }
    waveRef.current.visible = true;
    const p = (clock.getElapsedTime() * 2.2) % 1;
    waveRef.current.position.z = 2.0 - p * 1.5;
    waveRef.current.scale.setScalar((0.5 + (simLevel / 100) * 1.1) * (1.2 - p * 0.6));
    (waveRef.current.material as THREE.MeshBasicMaterial).opacity = Math.sin(p * Math.PI) * 0.8;
  });

  return (
    <group>
      <SlotAnimatedMount inserted={has0}>
        <group position={bbSurface(-1.78, -0.25)}>
          <PcbModuleBase width={3.4} depth={1.5} color="#991B1B" pinCount={3} />
          {/* φ9.7mm シルバーエレクトレットマイクカプセル */}
          <mesh position={[-0.9, 0.72, 0.2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.48, 0.48, 0.68, 22]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* 青色ポテンショメータ（感度調整） */}
          <mesh position={[0.45, 0.78, 0]} castShadow>
            <boxGeometry args={[0.92, 0.85, 0.46]} />
            <meshStandardMaterial color="#0284C7" roughness={0.35} />
          </mesh>
          {/* マイクへ向かって飛んでくる音量ウェーブ */}
          <mesh ref={waveRef} position={[-0.9, 0.85, 1.4]}>
            <ringGeometry args={[0.38, 0.48, 22]} />
            <meshBasicMaterial color={loud ? '#F59E0B' : '#38BDF8'} transparent opacity={0.7} side={THREE.DoubleSide} />
          </mesh>
          <LabelBadge pos={[0, 1.95, 0]} text={`KY-037 音センサー (${simLevel}%)`} active={loud} />
        </group>
      </SlotAnimatedMount>
      <SlotAnimatedMount inserted={has1}>
        <BulletLed3D
          position={bbSurface(2.01, -0.25)}
          color="#10B981"
          offColor="#064E3B"
          intensity={loud ? 1 : 0}
          withResistor
          label={loud ? '拍手検知：点灯！' : '拍手LED (待機)'}
        />
      </SlotAnimatedMount>
    </group>
  );
};

/** M21: 実寸 HC-SR04P 超音波距離センサー（45×20×15mm）＋ 机上cmスケール＆スライド障害物ブロック！ */
const UltrasonicRig: React.FC<{ active: boolean }> = ({ active }) => {
  const distanceCm = useLabStore((s) => s.distanceCm);
  const blockRef = useRef<THREE.Mesh>(null);
  const waveOutRef = useRef<THREE.Mesh>(null);
  const tooClose = active && distanceCm < 20;

  useFrame(({ clock }) => {
    const targetDist = 0.85 + (distanceCm / 100) * 3.6;
    if (blockRef.current) {
      blockRef.current.position.z = THREE.MathUtils.lerp(blockRef.current.position.z, -targetDist, 0.2);
    }
    if (waveOutRef.current && active) {
      const t = (clock.getElapsedTime() * 2.4) % 1;
      waveOutRef.current.position.z = -0.75 - t * (targetDist - 0.8);
      waveOutRef.current.scale.setScalar(0.55 + t * 1.25);
      (waveOutRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.75;
    }
  });

  return (
    <group position={bbSurface(0, -0.45)}>
      {/* 実寸 HC-SR04P 青基板（45 × 20 mm = 4.5 × 2.0 cm）後ろの測定レールへ向けて直立！ */}
      <mesh position={[0, 1.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.5, 2.0, 0.18]} />
        <meshStandardMaterial color="#1D4ED8" roughness={0.42} />
      </mesh>
      {/* 2眼 φ16mm シルバー超音波トランスデューサ筒（r=0.80, len=1.2cm） */}
      {[-1.25, 1.25].map((tx, idx) => (
        <group key={idx} position={[tx, 1.1, -0.62]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.78, 0.78, 1.15, 26]} />
            <meshStandardMaterial color="#D6DDE6" metalness={0.92} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, -0.58]} rotation={[0, Math.PI, 0]}>
            <circleGeometry args={[0.64, 22]} />
            <meshStandardMaterial color="#1E293B" roughness={0.85} />
          </mesh>
        </group>
      ))}
      {/* 超音波パルス波（障害物に向かって飛ぶ！） */}
      {active && (
        <mesh ref={waveOutRef} position={[0, 1.1, -1.2]}>
          <ringGeometry args={[0.5, 0.62, 24]} />
          <meshBasicMaterial color={tooClose ? '#FF4D4F' : '#38BDF8'} transparent opacity={0.75} side={THREE.DoubleSide} />
        </mesh>
      )}
      {/* 実験台の上をスライドする目標障害物ブロック */}
      <mesh ref={blockRef} position={[0, 1.1, -2.5]} castShadow>
        <boxGeometry args={[2.1, 2.2, 0.48]} />
        <meshStandardMaterial
          color={tooClose ? '#EF4444' : '#F59E0B'}
          emissive={tooClose ? '#EF4444' : '#000000'}
          emissiveIntensity={tooClose ? 0.65 : 0}
          roughness={0.35}
        />
      </mesh>
      <LabelBadge
        pos={[0, 2.65, -0.2]}
        text={tooClose ? `接近警告！ ${distanceCm}cm` : active ? `HC-SR04P 距離：${distanceCm}cm` : 'HC-SR04P 超音波センサー (45×20mm)'}
        active={active && !tooClose}
        alert={tooClose}
      />
    </group>
  );
};

/** M22: 実寸 HC-SR501 PIR人感センサー（32×24mm + φ23mm フレネルドーム）＋ 歩くミニ人形＆玄関ランプ！ */
const PirLightRig: React.FC<{ active: boolean; has0: boolean; has1: boolean }> = ({
  active,
  has0,
  has1,
}) => {
  const simToggle = useLabStore((s) => s.simToggle);
  const detected = active && simToggle;
  const walkerRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!walkerRef.current) return;
    const t = clock.getElapsedTime();
    const targetX = simToggle ? Math.sin(t * 2.6) * 0.8 : -2.6;
    walkerRef.current.position.x = THREE.MathUtils.lerp(walkerRef.current.position.x, targetX, 0.1);
    walkerRef.current.position.y = simToggle ? Math.abs(Math.sin(t * 7)) * 0.14 : 0;
  });

  return (
    <group>
      <SlotAnimatedMount inserted={has0}>
        <group position={bbSurface(-1.78, -0.35)}>
          <PcbModuleBase width={3.2} depth={2.4} color="#0F5132" pinCount={3} />
          {/* φ23mm 白色多面体フレネルレンズドーム */}
          <mesh position={[0, 1.05, 0]} castShadow>
            <icosahedronGeometry args={[1.1, 1]} />
            <meshStandardMaterial
              color="#F8FAFC"
              emissive={detected ? '#38BDF8' : '#000000'}
              emissiveIntensity={detected ? 0.65 : 0}
              roughness={0.3}
            />
          </mesh>
          {/* 赤外線検知エリア円錐 */}
          <mesh position={[0, 1.05, -2.0]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[1.6, 2.6, 20, 1, true]} />
            <meshBasicMaterial color={detected ? '#38BDF8' : '#94A3B8'} transparent opacity={detected ? 0.2 : 0.08} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          {/* 検知エリアを歩くミニ人型フィギュア */}
          <group ref={walkerRef} position={[-2.6, 0, -2.8]}>
            <mesh position={[0, 1.55, 0]} castShadow>
              <sphereGeometry args={[0.32, 16, 16]} />
              <meshStandardMaterial color="#FDBA74" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.85, 0]} castShadow>
              <cylinderGeometry args={[0.26, 0.34, 0.95, 14]} />
              <meshStandardMaterial color="#0284C7" roughness={0.45} />
            </mesh>
          </group>
          <LabelBadge pos={[0, 2.55, 0]} text={detected ? '人を検知中！' : 'HC-SR501 PIR人感センサー'} active={detected} />
        </group>
      </SlotAnimatedMount>
      <SlotAnimatedMount inserted={has1}>
        <DeskLamp3D position={bbSurface(2.05, -0.45)} on={detected} label={detected ? '玄関ライト 自動点灯！' : '玄関ライト (消灯)'} />
      </SlotAnimatedMount>
    </group>
  );
};

/** M23: 実寸 MC-38 磁気ドアリードスイッチ ＋ 蝶番で開閉する3Dミニドア＆防犯ブザー！ */
const ReedDoorRig: React.FC<{ active: boolean; has0: boolean; has1: boolean }> = ({
  active,
  has0,
  has1,
}) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const doorPivotRef = useRef<THREE.Group>(null);
  const doorOpen = simLevel >= 40;
  const alarm = active && doorOpen;

  useFrame(() => {
    if (doorPivotRef.current) {
      const targetAngle = (simLevel / 100) * (Math.PI * 0.45);
      doorPivotRef.current.rotation.y = THREE.MathUtils.lerp(doorPivotRef.current.rotation.y, targetAngle, 0.18);
    }
  });

  return (
    <group>
      <SlotAnimatedMount inserted={has0}>
        <group position={bbSurface(-1.65, -0.45)}>
          {/* ミニ木製ドア枠＆MC-38 白センサー固定側（27×14×8mm） */}
          <mesh position={[-1.05, 1.35, 0]} castShadow>
            <boxGeometry args={[0.26, 2.7, 0.35]} />
            <meshStandardMaterial color="#78350F" roughness={0.7} />
          </mesh>
          <mesh position={[1.05, 1.35, 0]} castShadow>
            <boxGeometry args={[0.26, 2.7, 0.35]} />
            <meshStandardMaterial color="#78350F" roughness={0.7} />
          </mesh>
          <mesh position={[0, 2.65, 0]} castShadow>
            <boxGeometry args={[2.36, 0.26, 0.35]} />
            <meshStandardMaterial color="#78350F" roughness={0.7} />
          </mesh>
          {/* 枠上のMC-38本体 */}
          <mesh position={[0.72, 2.38, 0.24]} castShadow>
            <boxGeometry args={[0.95, 0.32, 0.28]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
          </mesh>
          {/* 蝶番でパカッと開くドア板＋N/S磁石 */}
          <group ref={doorPivotRef} position={[-0.92, 0, 0]}>
            <mesh position={[0.92, 1.28, 0]} castShadow>
              <boxGeometry args={[1.8, 2.48, 0.16]} />
              <meshStandardMaterial color="#D97706" roughness={0.55} />
            </mesh>
            {/* ドアに付いたN/S棒磁石 */}
            <mesh position={[1.45, 2.1, 0.18]}>
              <boxGeometry args={[0.45, 0.26, 0.22]} />
              <meshStandardMaterial color="#EF4444" />
            </mesh>
            <mesh position={[1.9, 2.1, 0.18]}>
              <boxGeometry args={[0.45, 0.26, 0.22]} />
              <meshStandardMaterial color="#3B82F6" />
            </mesh>
          </group>
          <LabelBadge pos={[0, 3.2, 0]} text={doorOpen ? 'ドア開放（磁石離脱！）' : 'ドア閉鎖（MC-38密着）'} alert={alarm} />
        </group>
      </SlotAnimatedMount>
      <SlotAnimatedMount inserted={has1}>
        <PiezoBuzzer3D position={bbSurface(1.95, -0.25)} active={alarm} label={alarm ? '防犯警報 鳴動中！' : '防犯ブザー (待機)'} alert={alarm} />
      </SlotAnimatedMount>
    </group>
  );
};

/** M24: 実寸 TTP223 静電容量タッチセンサー（15×11mm 赤基板）＋ 卓上デスクランプ！ */
const TouchLampRig: React.FC<{ active: boolean; has0: boolean; has1: boolean }> = ({
  active,
  has0,
  has1,
}) => {
  const simToggle = useLabStore((s) => s.simToggle);
  const setSimToggle = useLabStore((s) => s.setSimToggle);
  const lampOn = active && simToggle;
  return (
    <group>
      <SlotAnimatedMount inserted={has0}>
        <group
          position={bbSurface(-1.78, -0.2)}
          onClick={(e) => {
            e.stopPropagation();
            setSimToggle(!simToggle);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <PcbModuleBase width={1.5} depth={1.1} color="#B91C1C" pinCount={3} />
          <mesh position={[0, 0.44, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.22, 0.4, 24]} />
            <meshStandardMaterial color={lampOn ? '#38BDF8' : '#E2E8F0'} emissive={lampOn ? '#38BDF8' : '#000000'} emissiveIntensity={lampOn ? 1.8 : 0} />
          </mesh>
          <LabelBadge pos={[0, 1.45, 0]} text={lampOn ? 'TTP223 ON（クリック可）' : 'TTP223 タッチ (15×11mm)'} active={lampOn} />
        </group>
      </SlotAnimatedMount>
      <SlotAnimatedMount inserted={has1}>
        <DeskLamp3D position={bbSurface(2.05, -0.45)} on={lampOn} label={lampOn ? '卓上ランプ 点灯中！' : '卓上LEDランプ (OFF)'} />
      </SlotAnimatedMount>
    </group>
  );
};

/** M25: 実寸 TCRT5000 赤外線ラインセンサー（32×14mm 青基板）＋ スライド白黒コース板！ */
const IrLineRig: React.FC<{ active: boolean; has0: boolean; has1: boolean }> = ({
  active,
  has0,
  has1,
}) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const onBlackLine = simLevel >= 35 && simLevel <= 65;
  const detected = active && onBlackLine;
  const offsetX = ((simLevel - 50) / 50) * 1.15;

  return (
    <group>
      <SlotAnimatedMount inserted={has0}>
        <group position={bbSurface(-1.75, -0.35)}>
          {/* 白い床と中央の黒いビニールテープ（スライダーでセンサー位置を動かす！） */}
          <mesh position={[0, 0.08, 0]} receiveShadow>
            <boxGeometry args={[3.4, 0.14, 1.8]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <boxGeometry args={[0.92, 0.03, 1.82]} />
            <meshStandardMaterial color="#0F172A" roughness={0.92} />
          </mesh>
          {/* 動くTCRT5000 青色モジュール（32×14mm） */}
          <group position={[offsetX, 0.85, 0]}>
            <mesh castShadow>
              <boxGeometry args={[1.4, 0.18, 2.2]} />
              <meshStandardMaterial color="#1D4ED8" roughness={0.42} />
            </mesh>
            {/* 透明IR発光LED + 黒IR受光フォトトランジスタ（下向き） */}
            <mesh position={[-0.22, -0.25, 0]}>
              <cylinderGeometry args={[0.16, 0.16, 0.34, 14]} />
              <meshStandardMaterial color="#93C5FD" transparent opacity={0.85} />
            </mesh>
            <mesh position={[0.22, -0.25, 0]}>
              <cylinderGeometry args={[0.16, 0.16, 0.34, 14]} />
              <meshStandardMaterial color="#111827" />
            </mesh>
            {/* 検知スポット光 */}
            <mesh position={[0, -0.66, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.28, 16]} />
              <meshBasicMaterial color={onBlackLine ? '#FF3B30' : '#38BDF8'} transparent opacity={0.6} />
            </mesh>
          </group>
          <LabelBadge pos={[0, 1.95, 0]} text={onBlackLine ? 'TCRT5000：黒ライン検知！' : 'TCRT5000：白い床'} active={detected} />
        </group>
      </SlotAnimatedMount>
      <SlotAnimatedMount inserted={has1}>
        <BulletLed3D
          position={bbSurface(2.05, -0.35)}
          color="#10B981"
          offColor="#064E3B"
          intensity={detected ? 1 : 0}
          withResistor
          label={detected ? '黒線検知 LED点灯！' : '検知LED (待機)'}
        />
      </SlotAnimatedMount>
    </group>
  );
};

/** M26: 実寸 静電容量式土壌水分センサー v1.2 ＋ 植木鉢＆双葉 ＋ JT-100水中ポンプ＆放物線水やり飛沫！ */
const SoilPumpRig: React.FC<{ active: boolean; has0: boolean; has1: boolean }> = ({
  active,
  has0,
  has1,
}) => {
  const soilMoisture = useLabStore((s) => s.soilMoisture);
  const rotorRef = useRef<THREE.Group>(null);
  const dropsRef = useRef<Array<THREE.Mesh | null>>([]);
  const plantRef = useRef<THREE.Group>(null);
  const pumpOn = active && has0 && has1 && soilMoisture < 35;

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (rotorRef.current && pumpOn) {
      rotorRef.current.rotation.y -= delta * 18;
    }
    if (plantRef.current) {
      plantRef.current.rotation.z = Math.sin(t * (pumpOn ? 5 : 1.5)) * (pumpOn ? 0.1 : 0.04);
    }
    // 放物線を描いてタンクから植木鉢へ降り注ぐ青い水しぶき！
    dropsRef.current.forEach((drop, idx) => {
      if (!drop) return;
      drop.visible = pumpOn;
      if (!pumpOn) return;
      const p = (t * 1.65 + idx / 6) % 1;
      const x = THREE.MathUtils.lerp(1.9, -1.75, p);
      const y = 2.0 + Math.sin(p * Math.PI) * 1.45 - p * 0.55;
      drop.position.set(x, y, -0.35);
    });
  });

  const soilColor = useMemo(
    () => `#${new THREE.Color('#A67B51').lerp(new THREE.Color('#2E1E12'), soilMoisture / 100).getHexString()}`,
    [soilMoisture]
  );

  return (
    <group>
      {/* 左：ミニ素焼き植木鉢＋双葉＋実寸土壌水分センサーv1.2 */}
      <SlotAnimatedMount inserted={has0}>
        <group position={bbSurface(-1.75, -0.35)}>
          <mesh position={[0, 0.72, 0]} castShadow>
            <cylinderGeometry args={[1.15, 0.82, 1.45, 22]} />
            <meshStandardMaterial color="#C26D44" roughness={0.78} />
          </mesh>
          <mesh position={[0, 1.4, 0]}>
            <cylinderGeometry args={[1.05, 1.05, 0.14, 22]} />
            <meshStandardMaterial color={soilColor} roughness={0.95} />
          </mesh>
          {/* 揺れるかわいい緑の双葉 */}
          <group ref={plantRef} position={[-0.25, 1.45, 0]}>
            <mesh position={[0, 0.45, 0]}>
              <cylinderGeometry args={[0.05, 0.07, 0.9, 10]} />
              <meshStandardMaterial color="#16A34A" />
            </mesh>
            <mesh position={[-0.32, 0.9, 0]} rotation={[0, 0, 0.5]} scale={[1.3, 0.45, 0.8]}>
              <sphereGeometry args={[0.3, 14, 14]} />
              <meshStandardMaterial color="#22C55E" />
            </mesh>
            <mesh position={[0.32, 0.9, 0]} rotation={[0, 0, -0.5]} scale={[1.3, 0.45, 0.8]}>
              <sphereGeometry args={[0.3, 14, 14]} />
              <meshStandardMaterial color="#22C55E" />
            </mesh>
          </group>
          {/* 黒基板・静電容量式 土壌水分センサー v1.2 */}
          <mesh position={[0.45, 1.95, 0]} castShadow>
            <boxGeometry args={[0.85, 1.8, 0.12]} />
            <meshStandardMaterial color="#111827" roughness={0.45} />
          </mesh>
          <LabelBadge pos={[0, 3.2, 0]} text={`土壌水分 (${soilMoisture}%)`} />
        </group>
      </SlotAnimatedMount>

      {/* 右：透明ミニ給水タンク＆回転するJT-100水中ポンプ */}
      <SlotAnimatedMount inserted={has1}>
        <group position={bbSurface(2.0, -0.35)}>
          <mesh position={[0, 0.85, 0]}>
            <cylinderGeometry args={[1.1, 1.1, 1.7, 24]} />
            <meshStandardMaterial color="#38BDF8" transparent opacity={0.28} roughness={0.12} />
          </mesh>
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[1.02, 1.02, 1.15, 24]} />
            <meshStandardMaterial color="#0EA5E9" transparent opacity={0.42} />
          </mesh>
          <group ref={rotorRef} position={[0, 0.55, 0]}>
            <mesh>
              <boxGeometry args={[1.1, 0.18, 0.18]} />
              <meshStandardMaterial color={pumpOn ? '#F8FAFC' : '#94A3B8'} />
            </mesh>
            <mesh rotation={[0, Math.PI / 2, 0]}>
              <boxGeometry args={[1.1, 0.18, 0.18]} />
              <meshStandardMaterial color={pumpOn ? '#F8FAFC' : '#94A3B8'} />
            </mesh>
          </group>
          {/* 給水ノズル */}
          <mesh position={[-0.35, 1.85, 0]} rotation={[0, 0, 0.5]}>
            <cylinderGeometry args={[0.12, 0.12, 0.9, 12]} />
            <meshStandardMaterial color="#E2E8F0" />
          </mesh>
          <LabelBadge pos={[0, 2.75, 0]} text={pumpOn ? '乾燥検知：自動水やり中！' : 'JT-100 水中ポンプ (待機)'} active={pumpOn} />
        </group>
      </SlotAnimatedMount>

      {/* 飛んでいく3D水滴パーティクル（ブレッドボード基準） */}
      {has0 && has1 && (
        <group position={[BB_POS[0], BB_TOP_Y, BB_POS[2]]}>
          {Array.from({ length: 6 }).map((_, i) => (
            <mesh
              key={i}
              ref={(el) => {
                dropsRef.current[i] = el;
              }}
              visible={false}
            >
              <sphereGeometry args={[0.13, 12, 12]} />
              <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={1.4} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};

/** M27: 実寸 MH-RD 雨滴センサー（金くし板）＋ 降り注ぐ3D雨粒 ＋ SG90自動開閉クリア屋根！ */
const RainServoRig: React.FC<{ active: boolean; has0: boolean; has1: boolean }> = ({
  active,
  has0,
  has1,
}) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const raining = simLevel >= 50;
  const rainDropsRef = useRef<Array<THREE.Mesh | null>>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    rainDropsRef.current.forEach((m, i) => {
      if (!m) return;
      m.visible = raining;
      if (!raining) return;
      const p = (t * 2.1 + i * 0.17) % 1;
      m.position.y = 3.4 - p * 2.6;
    });
  });

  return (
    <group>
      <SlotAnimatedMount inserted={has0}>
        <group position={bbSurface(-2.05, -0.35)}>
          {/* 斜めに立てた MH-RD 金メッキくし形雨滴受感板（40×32mm） */}
          <group position={[0, 0.9, 0]} rotation={[0.42, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[2.6, 0.16, 2.0]} />
              <meshStandardMaterial color="#181F2B" roughness={0.5} />
            </mesh>
            {[-0.9, -0.45, 0, 0.45, 0.9].map((x, idx) => (
              <mesh key={idx} position={[x, 0.1, 0]}>
                <boxGeometry args={[0.18, 0.03, 1.65]} />
                <meshStandardMaterial color="#E5B94C" metalness={0.92} roughness={0.22} />
              </mesh>
            ))}
          </group>
          {/* 降ってくる3D雨粒 */}
          {[
            [-0.8, -0.3],
            [-0.2, 0.3],
            [0.4, -0.2],
            [0.85, 0.2],
            [0.0, -0.5],
            [-0.5, 0.4],
          ].map(([rx, rz], idx) => (
            <mesh
              key={idx}
              ref={(el) => {
                rainDropsRef.current[idx] = el;
              }}
              position={[rx, 2.5, rz]}
              visible={false}
            >
              <cylinderGeometry args={[0.03, 0.07, 0.32, 8]} />
              <meshBasicMaterial color="#38BDF8" />
            </mesh>
          ))}
          <LabelBadge pos={[0, 2.5, 0]} text={raining ? `MH-RD 雨検知 (${simLevel}%)` : `晴れ (${simLevel}%)`} active={raining} />
        </group>
      </SlotAnimatedMount>
      <SlotAnimatedMount inserted={has1}>
        <Sg90Servo3D
          position={bbSurface(2.05, -0.35)}
          targetDeg={active ? (raining ? 5 : 90) : 90}
          active={active && raining}
          armStyle="roof"
          label={active && raining ? '雨検知：屋根クローズ！' : 'SG90 自動屋根 (開)'}
        />
      </SlotAnimatedMount>
    </group>
  );
};

/** M28: 実寸 SW-520D 傾きセンサー（動く傾斜ステージ＋転がる鉄球）＋ 警報ブザー＆赤LED！ */
const TiltAlarmRig: React.FC<{ active: boolean; has0: boolean; has1: boolean; has2: boolean }> = ({
  active,
  has0,
  has1,
  has2,
}) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const tiltDeg = Math.round((simLevel / 100) * 90);
  const tipped = tiltDeg >= 45;
  const alarm = active && tipped;

  return (
    <group>
      <SlotAnimatedMount inserted={has0}>
        <group position={bbSurface(-2.4, -0.35)}>
          {/* 蝶番付きの機械式傾斜スタンド */}
          <group position={[0, 0.25, 0]} rotation={[0, 0, -(tiltDeg * Math.PI) / 180]}>
            <mesh position={[0, 0.95, 0]} castShadow>
              <boxGeometry args={[0.4, 1.9, 0.8]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
            {/* 金色円筒 SW-520D スイッチ本体 */}
            <mesh position={[0, 1.35, 0.48]} castShadow>
              <cylinderGeometry args={[0.26, 0.26, 1.1, 18]} />
              <meshStandardMaterial color="#D4AF37" metalness={0.88} roughness={0.22} transparent opacity={0.8} />
            </mesh>
            {/* 中で転がる光る鉄球 */}
            <mesh position={[0, tipped ? 1.65 : 1.05, 0.48]}>
              <sphereGeometry args={[0.18, 14, 14]} />
              <meshStandardMaterial color="#F8FAFC" metalness={0.95} roughness={0.12} />
            </mesh>
          </group>
          <LabelBadge pos={[0, 2.7, 0]} text={`SW-520D 傾き ${tiltDeg}°`} alert={alarm} />
        </group>
      </SlotAnimatedMount>
      <SlotAnimatedMount inserted={has1}>
        <PiezoBuzzer3D position={bbSurface(0, -0.35)} active={alarm} label={alarm ? '転倒警報ブザー！' : '警報ブザー'} alert={alarm} />
      </SlotAnimatedMount>
      <SlotAnimatedMount inserted={has2}>
        <BulletLed3D position={bbSurface(2.45, -0.35)} color="#FF3B30" offColor="#4A1818" intensity={alarm ? 1 : 0} withResistor alert={alarm} label={alarm ? '転倒ランプ！' : '赤LED'} />
      </SlotAnimatedMount>
    </group>
  );
};

/** M29: 実寸 KY-026 炎センサー ＋ 揺らめく3Dキャンドル炎 ＋ 連動マブチ換気ファン！ */
const FireFanRig: React.FC<{ active: boolean; has0: boolean; has1: boolean }> = ({
  active,
  has0,
  has1,
}) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const danger = simLevel >= 50;
  const fanOn = active && danger;
  const flameRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!flameRef.current || !danger) return;
    const t = clock.getElapsedTime();
    flameRef.current.scale.set(
      0.85 + Math.sin(t * 17) * 0.14,
      0.85 + Math.cos(t * 21) * 0.22,
      0.85 + Math.sin(t * 15) * 0.14
    );
    // ファンが回ると炎が風で左へ傾く！
    flameRef.current.rotation.z = THREE.MathUtils.lerp(flameRef.current.rotation.z, fanOn ? 0.45 : 0, 0.12);
  });

  return (
    <group>
      <SlotAnimatedMount inserted={has0}>
        <group position={bbSurface(-2.05, -0.35)}>
          <PcbModuleBase width={2.8} depth={1.4} color="#1E293B" pinCount={3} />
          <mesh position={[0, 0.62, -0.5]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.24, 0.24, 0.45, 16]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          {/* 後ろの実験台上に置かれたキャンドル＆ゆらめく3層3D炎 */}
          <group position={[0, 0, -2.1]}>
            <mesh position={[0, 0.45, 0]} castShadow>
              <cylinderGeometry args={[0.42, 0.48, 0.9, 18]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.6} />
            </mesh>
            {danger && (
              <group ref={flameRef} position={[0, 0.95, 0]}>
                <mesh position={[0, 0.6, 0]}>
                  <coneGeometry args={[0.42, 1.35, 16]} />
                  <meshStandardMaterial color="#F97316" emissive="#EF4444" emissiveIntensity={3.2} transparent opacity={0.85} />
                </mesh>
                <mesh position={[0, 0.42, 0]}>
                  <coneGeometry args={[0.24, 0.85, 14]} />
                  <meshStandardMaterial color="#FEF08A" emissive="#FACC15" emissiveIntensity={3.8} />
                </mesh>
                <pointLight position={[0, 0.8, 0]} color="#F97316" intensity={4.0} distance={6.5} />
              </group>
            )}
          </group>
          <LabelBadge pos={[0, 2.6, -0.8]} text={danger ? `炎検知！(${simLevel}%)` : `KY-026 安全 (${simLevel}%)`} alert={danger} />
        </group>
      </SlotAnimatedMount>
      <SlotAnimatedMount inserted={has1}>
        <MabuchiFan3D
          position={bbSurface(2.05, -0.35)}
          speed={fanOn ? 1 : 0}
          label={fanOn ? '換気ファン 全開回転！' : 'FA-130 換気ファン (待機)'}
          showStreamer={false}
          rotationY={-Math.PI / 2}
        />
      </SlotAnimatedMount>
    </group>
  );
};

/** M30: 実寸 Songle SRD-03VDC-SL-C 3.3Vリレーモジュール（43×17×18mm）＋ 高輝度ワークライト！ */
const RelayLampRig: React.FC<{ active: boolean; has0: boolean; has1: boolean }> = ({
  active,
  has0,
  has1,
}) => {
  const simToggle = useLabStore((s) => s.simToggle);
  const relayOn = active && simToggle;
  return (
    <group>
      <SlotAnimatedMount inserted={has0}>
        <group position={bbSurface(-1.55, -0.35)}>
          {/* 43×17mm 基板 */}
          <PcbModuleBase width={4.3} depth={1.8} color="#1E293B" pinCount={3} />
          {/* 特徴的な青いSongleリレーキューブ（19×15×15mm = 1.9×1.5×1.5cm） */}
          <mesh position={[-0.35, 1.16, 0]} castShadow>
            <boxGeometry args={[1.9, 1.5, 1.5]} />
            <meshStandardMaterial color="#0284C7" roughness={0.28} />
          </mesh>
          {/* 緑色の3連ネジ端子台（NO/COM/NC） */}
          <mesh position={[1.45, 0.86, 0]} castShadow>
            <boxGeometry args={[0.92, 0.92, 1.4]} />
            <meshStandardMaterial color="#15803D" roughness={0.45} />
          </mesh>
          {/* 動作インジケータLED */}
          <mesh position={[-1.65, 0.52, 0.35]}>
            <sphereGeometry args={[0.14, 12, 12]} />
            <meshStandardMaterial
              color={relayOn ? '#10B981' : '#334155'}
              emissive={relayOn ? '#10B981' : '#000000'}
              emissiveIntensity={relayOn ? 3.2 : 0}
            />
          </mesh>
          <LabelBadge pos={[0, 2.45, 0]} text={relayOn ? 'Songleリレー ON (カチッ!)' : 'Songle SRD-03V リレー'} active={relayOn} />
        </group>
      </SlotAnimatedMount>
      <SlotAnimatedMount inserted={has1}>
        <DeskLamp3D position={bbSurface(2.25, -0.45)} on={relayOn} tall label={relayOn ? '強力ワークライト 全開点灯！' : '外部ワークライト (待機)'} />
      </SlotAnimatedMount>
    </group>
  );
};

// ============================================================================
// メイン統合 WorkbenchRig（実験台＋パーツ挿し込み＋実寸市販パーツ＋3Dジャンパー配線）
// ============================================================================
export const WorkbenchRig: React.FC = () => {
  const activeMissionId = useLabStore((s) => s.activeMissionId);
  const insertedSlots = useLabStore((s) => s.insertedSlots);
  const wires = useLabStore((s) => s.wires);
  const pendingTerminalId = useLabStore((s) => s.pendingTerminalId);
  const isRunning = useLabStore((s) => s.isRunning);

  const servoAngle = useLabStore((s) => s.servoAngle);
  const servoAutoSweep = useLabStore((s) => s.servoAutoSweep);
  const extButtonPressed = useLabStore((s) => s.extButtonPressed);
  const potValue = useLabStore((s) => s.potValue);
  const simLevel = useLabStore((s) => s.simLevel);

  const [sweepDeg, setSweepDeg] = useState(90);
  useFrame(({ clock }) => {
    if (isRunning && servoAutoSweep) {
      setSweepDeg(90 + Math.sin(clock.getElapsedTime() * 2.4) * 78);
    }
  });

  const mission = useMemo(
    () => WORKBENCH_MISSIONS.find((m) => m.id === activeMissionId) ?? WORKBENCH_MISSIONS[0],
    [activeMissionId]
  );

  const missionSlots = useMemo(() => getMissionBreadboardSlots(mission), [mission]);
  const insertedSet = useMemo(() => new Set(insertedSlots), [insertedSlots]);
  const allSlotsInserted = useMemo(
    () => missionSlots.every((s) => insertedSet.has(s.slotId)),
    [missionSlots, insertedSet]
  );

  const has0 = insertedSet.has('part-0');
  const has1 = insertedSet.has('part-1');
  const has2 = insertedSet.has('part-2');

  const diagnostic = useMemo<CircuitDiagnostic>(() => mission.validate(wires), [mission, wires]);
  const allTerminals = useMemo(() => [...MICROBIT_TERMINALS, ...mission.externalTerminals], [mission]);
  const insertedTerminalIds = useMemo(() => {
    const ids = new Set<string>();
    for (const slot of missionSlots) {
      if (insertedSet.has(slot.slotId)) {
        for (const tid of slot.terminalIds) ids.add(tid);
      }
    }
    return ids;
  }, [missionSlots, insertedSet]);

  // 挿し終わったパーツの端子だけブレッドボード上に表示（micro:bit本体5端子は常時表示）
  const visibleTerminals = useMemo(
    () => [
      ...MICROBIT_TERMINALS,
      ...mission.externalTerminals.filter((t) => insertedTerminalIds.has(t.id)),
    ],
    [mission, insertedTerminalIds]
  );

  const terminalMap = useMemo(() => {
    const map = new Map<string, TerminalNode>();
    for (const t of allTerminals) map.set(t.id, t);
    return map;
  }, [allTerminals]);
  const connectedIds = useMemo(() => {
    const set = new Set<string>();
    for (const w of wires) {
      set.add(w.from);
      set.add(w.to);
    }
    return set;
  }, [wires]);

  const energized = isRunning && allSlotsInserted && diagnostic.canRun;
  const hasDanger = Boolean(diagnostic.shortCircuit || diagnostic.overcurrent);
  const kind = mission.rigKind;

  return (
    <group>
      {/* 1. 実寸 1:1 電子工作実験台（1cm方眼ESDマット＋micro:bit卓上スタンド＋400穴ブレッドボード＋ESDパーツトレイ＋透視X-Ray） */}
      <WorkbenchDesk />

      {/* 2. 未挿入パーツの「ブレッドボード挿入ガイド枠」＆「左手前トレイ上の待機チップ」（クリックで垂直挿し込み！） */}
      {missionSlots
        .filter((slot) => !insertedSet.has(slot.slotId))
        .map((slot, idx) => (
          <UninsertedSlotGuide key={`${mission.id}-${slot.slotId}`} slot={slot} index={idx} />
        ))}

      {/* 3. 全30ミッション別の実寸市販品＆ダイナミック動作リグ（挿し込み完了スロットのみマウント＆下降スナップ） */}
      <group key={mission.id}>
        {kind === 'led-resistor' && (
          <LedResistorRig
            lit={energized}
            overcurrent={Boolean(diagnostic.overcurrent)}
            has0={has0}
            has1={has1}
          />
        )}
        {kind === 'traffic-light' && <TrafficLightRig active={energized} has0={has0} />}
        {kind === 'ext-button-led' && (
          <group>
            <SlotAnimatedMount inserted={has0}>
              <TactSwitch12mm3D position={bbSurface(-1.63, -0.2)} label="オムロン 12mmボタン（押せるよ）" />
            </SlotAnimatedMount>
            <SlotAnimatedMount inserted={has1}>
              <BulletLed3D
                position={bbSurface(1.98, -0.2)}
                color="#10B981"
                offColor="#064E3B"
                intensity={energized && extButtonPressed ? 1 : 0}
                withResistor
                label={energized && extButtonPressed ? 'LED 点灯！' : '5mm 緑LED (待機)'}
              />
            </SlotAnimatedMount>
          </group>
        )}
        {kind === 'parallel-leds' && (
          <group>
            <SlotAnimatedMount inserted={has0}>
              <BulletLed3D position={bbSurface(-1.9, -0.2)} color="#FF3B30" offColor="#4A1818" intensity={energized ? 1 : 0} withResistor label={energized ? '赤LED 点灯！' : '左・5mm赤LED'} />
            </SlotAnimatedMount>
            <SlotAnimatedMount inserted={has1}>
              <BulletLed3D position={bbSurface(1.9, -0.2)} color="#38BDF8" offColor="#1E3A5F" intensity={energized ? 1 : 0} withResistor label={energized ? '青LED 点灯！' : '右・5mm青LED'} />
            </SlotAnimatedMount>
          </group>
        )}
        {kind === 'police-leds' && <PoliceLedsRig active={energized} has0={has0} has1={has1} />}
        {kind === 'buzzer' && (
          <SlotAnimatedMount inserted={has0}>
            <PiezoBuzzer3D position={bbSurface(0, -0.25)} active={energized} label={energized ? '村田 圧電ブザー 鳴動中♪' : '村田 23mm圧電ブザー'} />
          </SlotAnimatedMount>
        )}
        {kind === 'doorbell-buzzer' && (
          <group>
            <SlotAnimatedMount inserted={has0}>
              <TactSwitch12mm3D position={bbSurface(-1.63, -0.2)} label="呼び出しボタン" capColor="#38BDF8" />
            </SlotAnimatedMount>
            <SlotAnimatedMount inserted={has1}>
              <PiezoBuzzer3D position={bbSurface(1.94, -0.25)} active={energized && extButtonPressed} label={energized && extButtonPressed ? 'ピンポーン♪' : 'チャイムブザー'} />
            </SlotAnimatedMount>
          </group>
        )}
        {kind === 'rgb-led' && (
          <SlotAnimatedMount inserted={has0}>
            <RgbLedRig active={energized} />
          </SlotAnimatedMount>
        )}
        {kind === 'neopixel-strip' && (
          <SlotAnimatedMount inserted={has0}>
            <NeoPixelStripRig active={energized} />
          </SlotAnimatedMount>
        )}
        {kind === 'led-bar-meter' && (
          <SlotAnimatedMount inserted={has0}>
            <LedBarMeterRig active={energized} />
          </SlotAnimatedMount>
        )}
        {kind === 'servo' && (
          <SlotAnimatedMount inserted={has0}>
            <Sg90Servo3D
              position={bbSurface(0, -0.35)}
              targetDeg={energized ? (servoAutoSweep ? sweepDeg : servoAngle) : 90}
              active={energized}
              showProtractor
              label={energized ? `SG90 サーボ (${Math.round(servoAutoSweep ? sweepDeg : servoAngle)}°)` : 'TowerPro SG90 (22.5×11.8mm)'}
            />
          </SlotAnimatedMount>
        )}
        {kind === 'servo-gate' && <ServoGateRig active={energized} has0={has0} has1={has1} />}
        {kind === 'dc-fan' && (
          <SlotAnimatedMount inserted={has0}>
            <MabuchiFan3D
              position={bbSurface(0, -0.95)}
              speed={energized ? simLevel / 100 : 0}
              label={energized ? `マブチFA-130 風量 ${simLevel}%` : 'マブチFA-130 ミニ扇風機'}
            />
          </SlotAnimatedMount>
        )}
        {kind === 'vibration-motor' && (
          <SlotAnimatedMount inserted={has0}>
            <VibrationMotorRig active={energized} />
          </SlotAnimatedMount>
        )}
        {kind === 'dual-servo' && (
          <SlotAnimatedMount inserted={has0}>
            <DualServoRig active={energized} />
          </SlotAnimatedMount>
        )}
        {kind === 'light-auto-led' && <LightAutoLedRig active={energized} has0={has0} has1={has1} />}
        {kind === 'pot-dimmer' && (
          <group>
            <SlotAnimatedMount inserted={has0}>
              <RotaryPot3D position={bbSurface(-1.78, -0.25)} value={potValue} label={`RK09K 可変抵抗 (${potValue}%)`} />
            </SlotAnimatedMount>
            <SlotAnimatedMount inserted={has1}>
              <BulletLed3D
                position={bbSurface(2.01, -0.25)}
                color="#38BDF8"
                offColor="#1E3A5F"
                intensity={energized ? potValue / 100 : 0}
                withResistor
                label={energized ? `PWM調光：${potValue}%` : '5mm 調光LED (待機)'}
              />
            </SlotAnimatedMount>
          </group>
        )}
        {kind === 'pot-servo' && (
          <group>
            <SlotAnimatedMount inserted={has0}>
              <RotaryPot3D position={bbSurface(-2.1, -0.25)} value={potValue} label={`操縦つまみ (${Math.round((potValue / 100) * 180)}°)`} />
            </SlotAnimatedMount>
            <SlotAnimatedMount inserted={has1}>
              <Sg90Servo3D
                position={bbSurface(2.1, -0.35)}
                targetDeg={energized ? (potValue / 100) * 180 : 90}
                active={energized}
                showProtractor
                label={energized ? `SG90連動 ${Math.round((potValue / 100) * 180)}°` : 'TowerPro SG90'}
              />
            </SlotAnimatedMount>
          </group>
        )}
        {kind === 'temp-alarm' && <TempAlarmRig active={energized} has0={has0} has1={has1} />}
        {kind === 'sound-sensor-led' && <SoundSensorRig active={energized} has0={has0} has1={has1} />}
        {kind === 'ultrasonic' && (
          <SlotAnimatedMount inserted={has0}>
            <UltrasonicRig active={energized} />
          </SlotAnimatedMount>
        )}
        {kind === 'pir-light' && <PirLightRig active={energized} has0={has0} has1={has1} />}
        {kind === 'reed-door' && <ReedDoorRig active={energized} has0={has0} has1={has1} />}
        {kind === 'touch-lamp' && <TouchLampRig active={energized} has0={has0} has1={has1} />}
        {kind === 'ir-line' && <IrLineRig active={energized} has0={has0} has1={has1} />}
        {kind === 'soil-pump' && <SoilPumpRig active={energized} has0={has0} has1={has1} />}
        {kind === 'rain-servo' && <RainServoRig active={energized} has0={has0} has1={has1} />}
        {kind === 'tilt-alarm' && <TiltAlarmRig active={energized} has0={has0} has1={has1} has2={has2} />}
        {kind === 'fire-fan' && <FireFanRig active={energized} has0={has0} has1={has1} />}
        {kind === 'relay-lamp' && <RelayLampRig active={energized} has0={has0} has1={has1} />}
      </group>

      {/* 4. クリック可能端子（micro:bit 5リング + 挿入済みパーツのブレッドボード上ピン） */}
      {visibleTerminals.map((node) => (
        <TerminalPinMesh
          key={node.id}
          node={node}
          isPending={pendingTerminalId === node.id}
          isConnected={connectedIds.has(node.id)}
        />
      ))}

      {/* 5. 3D ワニ口クリップ付きジャンパーケーブル */}
      {wires.map((wire, idx) => {
        const fromNode = terminalMap.get(wire.from);
        const toNode = terminalMap.get(wire.to);
        if (!fromNode || !toNode) return null;
        return (
          <WireCableMesh
            key={wire.id}
            wire={wire}
            fromPos={fromNode.position}
            toPos={toNode.position}
            fromIsMb={fromNode.owner === 'microbit'}
            toIsMb={toNode.owner === 'microbit'}
            wireIndex={idx}
            energized={energized}
            danger={hasDanger}
          />
        );
      })}
    </group>
  );
};
