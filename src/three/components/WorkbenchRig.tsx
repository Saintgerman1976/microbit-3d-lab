import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { MICROBIT_TERMINALS, WORKBENCH_MISSIONS } from '../../data/missions';
import { useLabStore, type TrafficPhase } from '../../store/useLabStore';
import type { CircuitDiagnostic, TerminalNode, WireConnection } from '../../types/microbit';

/** クリック可能な3D端子コネクタピン */
const TerminalPinMesh: React.FC<{
  node: TerminalNode;
  isPending: boolean;
  isConnected: boolean;
}> = ({ node, isPending, isConnected }) => {
  const ringRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const clickTerminal = useLabStore((s) => s.clickTerminal);
  const pendingTerminalId = useLabStore((s) => s.pendingTerminalId);

  useFrame(({ clock }) => {
    if (!ringRef.current) return;
    if (isPending) {
      const s = 1.15 + Math.sin(clock.getElapsedTime() * 7) * 0.2;
      ringRef.current.scale.setScalar(s);
    } else if (hovered || pendingTerminalId) {
      const s = 1.02 + Math.sin(clock.getElapsedTime() * 4) * 0.08;
      ringRef.current.scale.setScalar(s);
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
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.11, 0.22, 18]} />
        <meshStandardMaterial
          color={isPending ? '#00D084' : hovered ? '#38BDF8' : node.color}
          emissive={isPending ? '#00D084' : hovered ? '#38BDF8' : '#000000'}
          emissiveIntensity={isPending ? 1.2 : hovered ? 0.6 : 0}
          metalness={0.75}
          roughness={0.25}
        />
      </mesh>

      <mesh ref={ringRef} position={[0, 0, 0.12]}>
        <ringGeometry args={[0.13, 0.18, 24]} />
        <meshBasicMaterial
          color={isPending ? '#00D084' : hovered ? '#38BDF8' : isConnected ? '#FACC15' : '#94A3B8'}
          transparent
          opacity={isPending || hovered ? 0.95 : 0.65}
          side={THREE.DoubleSide}
        />
      </mesh>

      <Html
        position={[0, node.owner === 'microbit' ? 0.28 : -0.28, 0.14]}
        center
        distanceFactor={9}
        zIndexRange={[10, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div
          className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-extrabold border shadow ${
            isPending
              ? 'bg-emerald-400 text-slate-950 border-emerald-200 scale-110'
              : hovered
                ? 'bg-sky-400 text-slate-950 border-sky-200'
                : 'bg-slate-900/90 text-slate-100 border-slate-600/80'
          }`}
        >
          {node.shortLabel}
        </div>
      </Html>
    </group>
  );
};

/** 3D ジャンパーケーブル（TubeGeometry + 電流フロー粒子） */
const WireCableMesh: React.FC<{
  wire: WireConnection;
  fromPos: [number, number, number];
  toPos: [number, number, number];
  wireIndex: number;
  energized: boolean;
  danger: boolean;
}> = ({ wire, fromPos, toPos, wireIndex, energized, danger }) => {
  const [hovered, setHovered] = useState(false);
  const pulse1Ref = useRef<THREE.Mesh>(null);
  const pulse2Ref = useRef<THREE.Mesh>(null);
  const removeWire = useLabStore((s) => s.removeWire);

  const { curve, tubeGeo } = useMemo(() => {
    const start = new THREE.Vector3(...fromPos);
    const end = new THREE.Vector3(...toPos);
    const dist = start.distanceTo(end);
    const archZ = Math.max(fromPos[2], toPos[2]) + 0.55 + (wireIndex % 4) * 0.18 + dist * 0.08;
    const mid1 = new THREE.Vector3(
      THREE.MathUtils.lerp(start.x, end.x, 0.3),
      THREE.MathUtils.lerp(start.y, end.y, 0.3) - 0.18,
      archZ
    );
    const mid2 = new THREE.Vector3(
      THREE.MathUtils.lerp(start.x, end.x, 0.7),
      THREE.MathUtils.lerp(start.y, end.y, 0.7) - 0.18,
      archZ
    );
    const c = new THREE.CatmullRomCurve3([start, mid1, mid2, end]);
    const geo = new THREE.TubeGeometry(c, 36, 0.046, 12, false);
    return { curve: c, tubeGeo: geo };
  }, [fromPos, toPos, wireIndex]);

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
        castShadow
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
          emissiveIntensity={danger ? 0.9 : energized ? 0.22 : 0}
          roughness={0.38}
          metalness={0.12}
        />
      </mesh>
      <mesh position={fromPos}>
        <sphereGeometry args={[0.082, 14, 14]} />
        <meshStandardMaterial color={displayColor} roughness={0.4} />
      </mesh>
      <mesh position={toPos}>
        <sphereGeometry args={[0.082, 14, 14]} />
        <meshStandardMaterial color={displayColor} roughness={0.4} />
      </mesh>
      {energized && !danger && (
        <>
          <mesh ref={pulse1Ref}>
            <sphereGeometry args={[0.078, 12, 12]} />
            <meshBasicMaterial color="#FEF08A" />
          </mesh>
          <mesh ref={pulse2Ref}>
            <sphereGeometry args={[0.078, 12, 12]} />
            <meshBasicMaterial color="#67E8F9" />
          </mesh>
        </>
      )}
    </group>
  );
};

// ======================== M1: LED + 220Ω RESISTOR ========================
const LedResistorExternalRig: React.FC<{ lit: boolean; overcurrent: boolean }> = ({
  lit,
  overcurrent,
}) => {
  const glowRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (glowRef.current && (lit || overcurrent)) {
      const pulse = overcurrent
        ? 0.5 + Math.abs(Math.sin(clock.getElapsedTime() * 18)) * 0.9
        : 0.9 + Math.sin(clock.getElapsedTime() * 4) * 0.12;
      glowRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group>
      <group position={[-0.95, -2.92, 0.72]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.13, 0.13, 0.72, 20]} />
          <meshStandardMaterial color="#E6C99E" roughness={0.45} />
        </mesh>
        <mesh position={[-0.32, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.15, 0.15, 0.12, 20]} />
          <meshStandardMaterial color="#DFBE8E" roughness={0.45} />
        </mesh>
        <mesh position={[0.32, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.15, 0.15, 0.12, 20]} />
          <meshStandardMaterial color="#DFBE8E" roughness={0.45} />
        </mesh>
        {[
          { x: -0.2, color: '#DC2626' },
          { x: -0.06, color: '#DC2626' },
          { x: 0.08, color: '#78350F' },
          { x: 0.22, color: '#EAB308' },
        ].map((band, idx) => (
          <mesh key={idx} position={[band.x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.134, 0.134, 0.065, 20]} />
            <meshStandardMaterial color={band.color} roughness={0.35} />
          </mesh>
        ))}
        <mesh position={[-0.48, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.025, 0.025, 0.28, 10]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[-0.6, -0.17, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.34, 10]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0.48, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.025, 0.025, 0.28, 10]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0.6, -0.17, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.34, 10]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
        </mesh>
        <Html position={[0, 0.38, 0]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded bg-amber-500/20 border border-amber-400/50 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
            220Ω 抵抗
          </div>
        </Html>
      </group>

      <group position={[1.3, -2.76, 0.72]}>
        <mesh position={[0, -0.1, 0]}>
          <cylinderGeometry args={[0.25, 0.25, 0.07, 24]} />
          <meshStandardMaterial
            color={overcurrent ? '#FF6B00' : lit ? '#FF3B30' : '#7F1D1D'}
            emissive={overcurrent ? '#FF4500' : lit ? '#FF2A1F' : '#000000'}
            emissiveIntensity={overcurrent ? 3.5 : lit ? 2.4 : 0}
            transparent
            opacity={0.9}
          />
        </mesh>
        <mesh position={[0, 0.12, 0]} castShadow>
          <cylinderGeometry args={[0.21, 0.21, 0.38, 24]} />
          <meshStandardMaterial
            color={overcurrent ? '#FF7A00' : lit ? '#FF4D4F' : '#991B1B'}
            emissive={overcurrent ? '#FF3B30' : lit ? '#FF2A1F' : '#000000'}
            emissiveIntensity={overcurrent ? 4.2 : lit ? 2.8 : 0}
            transparent
            opacity={0.86}
          />
        </mesh>
        <mesh position={[0, 0.31, 0]}>
          <sphereGeometry args={[0.21, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial
            color={overcurrent ? '#FEF08A' : lit ? '#FF6B6B' : '#991B1B'}
            emissive={overcurrent ? '#FF4500' : lit ? '#FF3B30' : '#000000'}
            emissiveIntensity={overcurrent ? 4.5 : lit ? 3.2 : 0}
            transparent
            opacity={0.9}
          />
        </mesh>
        {(lit || overcurrent) && (
          <>
            <mesh ref={glowRef} position={[0, 0.22, 0]}>
              <sphereGeometry args={[0.48, 20, 20]} />
              <meshBasicMaterial
                color={overcurrent ? '#FF6B00' : '#FF3B30'}
                transparent
                opacity={overcurrent ? 0.52 : 0.34}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <pointLight
              position={[0, 0.32, 0.2]}
              color={overcurrent ? '#FF6B00' : '#FF3B30'}
              intensity={overcurrent ? 5 : 3.2}
              distance={3.6}
            />
          </>
        )}
        <mesh position={[-0.1, -0.32, 0]}>
          <cylinderGeometry args={[0.024, 0.024, 0.42, 10]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[-0.225, -0.49, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.024, 0.024, 0.25, 10]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0.1, -0.28, 0]}>
          <cylinderGeometry args={[0.024, 0.024, 0.34, 10]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0.225, -0.49, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.024, 0.024, 0.25, 10]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
        </mesh>
        <Html position={[0, 0.65, 0]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold border ${
              overcurrent
                ? 'bg-red-500 text-white border-amber-300 animate-pulse'
                : lit
                  ? 'bg-rose-500/90 text-white border-rose-200'
                  : 'bg-slate-800/90 text-slate-200 border-slate-600'
            }`}
          >
            {overcurrent ? '過電流注意！' : lit ? '赤色LED 点灯中！' : '赤色LED'}
          </div>
        </Html>
      </group>
    </group>
  );
};

// ======================== M2: 3-COLOR TRAFFIC LIGHT ========================
const TrafficLightExternalRig: React.FC<{ active: boolean }> = ({ active }) => {
  const trafficPhase = useLabStore((s) => s.trafficPhase);
  const trafficAuto = useLabStore((s) => s.trafficAuto);
  const [autoPhase, setAutoPhase] = useState<TrafficPhase>('green');
  const lastPhaseRef = useRef<TrafficPhase>('green');

  useFrame(({ clock }) => {
    if (!active || !trafficAuto) return;
    const cycle = clock.getElapsedTime() % 5.0;
    const next: TrafficPhase = cycle < 2.2 ? 'green' : cycle < 3.1 ? 'yellow' : 'red';
    if (next !== lastPhaseRef.current) {
      lastPhaseRef.current = next;
      setAutoPhase(next);
    }
  });

  const currentPhase = active ? (trafficAuto ? autoPhase : trafficPhase) : null;

  const lamps: Array<{
    key: TrafficPhase;
    x: number;
    onColor: string;
    offColor: string;
    label: string;
  }> = [
    { key: 'red', x: -0.9, onColor: '#FF3B30', offColor: '#4A1818', label: '赤' },
    { key: 'yellow', x: 0, onColor: '#FACC15', offColor: '#4A3B12', label: '黄' },
    { key: 'green', x: 0.9, onColor: '#10B981', offColor: '#0F3B2B', label: '青(緑)' },
  ];

  const activeLamp = lamps.find((l) => l.key === currentPhase);

  return (
    <group position={[0, -2.75, 0.74]}>
      {/* 信号機ブラックボディ */}
      <mesh castShadow>
        <boxGeometry args={[2.95, 0.82, 0.34]} />
        <meshStandardMaterial color="#181D26" roughness={0.45} metalness={0.2} />
      </mesh>
      {lamps.map((lamp) => {
        const isLit = currentPhase === lamp.key;
        return (
          <group key={lamp.key} position={[lamp.x, 0, 0.18]}>
            {/* 遮光ひさしフード */}
            <mesh position={[0, 0.06, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.29, 0.29, 0.16, 20, 1, true, -Math.PI * 0.5, Math.PI]} />
              <meshStandardMaterial color="#0F141C" roughness={0.6} side={THREE.DoubleSide} />
            </mesh>
            {/* LED レンズ */}
            <mesh>
              <sphereGeometry args={[0.23, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial
                color={isLit ? lamp.onColor : lamp.offColor}
                emissive={isLit ? lamp.onColor : '#000000'}
                emissiveIntensity={isLit ? 3.2 : 0}
                roughness={0.2}
              />
            </mesh>
            {isLit && (
              <>
                <mesh position={[0, 0, 0.12]}>
                  <sphereGeometry args={[0.42, 16, 16]} />
                  <meshBasicMaterial
                    color={lamp.onColor}
                    transparent
                    opacity={0.32}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                  />
                </mesh>
                <pointLight position={[0, 0, 0.35]} color={lamp.onColor} intensity={3} distance={3.5} />
              </>
            )}
          </group>
        );
      })}
      <Html position={[0, 0.64, 0.1]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div
          className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold border ${
            activeLamp
              ? 'bg-slate-900/95 text-white border-emerald-400'
              : 'bg-slate-800/90 text-slate-300 border-slate-600'
          }`}
        >
          {activeLamp ? `信号機：${activeLamp.label} 点灯中` : '3色 信号機モジュール'}
        </div>
      </Html>
    </group>
  );
};

// ======================== M3: EXTERNAL TACTILE BUTTON + LED ========================
const ExtButtonLedExternalRig: React.FC<{ active: boolean }> = ({ active }) => {
  const extButtonPressed = useLabStore((s) => s.extButtonPressed);
  const setExtButtonPressed = useLabStore((s) => s.setExtButtonPressed);
  const capRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (!capRef.current) return;
    const targetZ = extButtonPressed ? 0.17 : 0.25;
    capRef.current.position.z = THREE.MathUtils.lerp(capRef.current.position.z, targetZ, 0.35);
  });

  const ledOn = active && extButtonPressed;

  return (
    <group>
      {/* 左：外部押しボタンモジュール（3D上でも直接クリック可能！） */}
      <group
        position={[-1.05, -2.8, 0.72]}
        onPointerDown={(e) => {
          e.stopPropagation();
          setExtButtonPressed(true);
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          setExtButtonPressed(false);
        }}
        onPointerOut={() => {
          if (extButtonPressed) setExtButtonPressed(false);
          document.body.style.cursor = 'auto';
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[1.35, 0.78, 0.14]} />
          <meshStandardMaterial color="#1E3A5F" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.12]}>
          <boxGeometry args={[0.64, 0.64, 0.12]} />
          <meshStandardMaterial color="#1E293B" roughness={0.45} />
        </mesh>
        {/* 大きな青い押しボタンキャップ */}
        <mesh ref={capRef} position={[0, 0, 0.25]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.25, 0.27, 0.18, 24]} />
          <meshStandardMaterial
            color={extButtonPressed ? '#38BDF8' : '#0284C7'}
            emissive={extButtonPressed ? '#38BDF8' : '#000000'}
            emissiveIntensity={extButtonPressed ? 0.9 : 0}
            roughness={0.3}
          />
        </mesh>
        <Html position={[0, 0.62, 0.1]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded bg-sky-500/20 border border-sky-400/60 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
            {extButtonPressed ? 'スイッチ ON！' : '外部ボタン（押せるよ）'}
          </div>
        </Html>
      </group>

      {/* 右：LEDモジュール */}
      <group position={[1.28, -2.8, 0.72]}>
        <mesh castShadow>
          <boxGeometry args={[1.15, 0.74, 0.14]} />
          <meshStandardMaterial color="#1E293B" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.04, 0.22]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.21, 0.21, 0.26, 20]} />
          <meshStandardMaterial
            color={ledOn ? '#34D399' : '#064E3B'}
            emissive={ledOn ? '#10B981' : '#000000'}
            emissiveIntensity={ledOn ? 3.2 : 0}
            transparent
            opacity={0.92}
          />
        </mesh>
        {ledOn && (
          <>
            <mesh position={[0, 0.04, 0.34]}>
              <sphereGeometry args={[0.45, 18, 18]} />
              <meshBasicMaterial color="#10B981" transparent opacity={0.36} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <pointLight position={[0, 0.1, 0.5]} color="#10B981" intensity={3.2} distance={3.8} />
          </>
        )}
        <Html position={[0, 0.62, 0.1]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold border ${
              ledOn
                ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                : 'bg-slate-800/90 text-slate-300 border-slate-600'
            }`}
          >
            {ledOn ? 'LED 点灯！' : '外部LED (待機)'}
          </div>
        </Html>
      </group>
    </group>
  );
};

// ======================== M4: PIEZO BUZZER ========================
const BuzzerExternalRig: React.FC<{ active: boolean }> = ({ active }) => {
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!active || !ring1Ref.current || !ring2Ref.current) return;
    const t1 = (clock.getElapsedTime() * 1.9) % 1;
    const t2 = (t1 + 0.5) % 1;
    ring1Ref.current.scale.setScalar(0.5 + t1 * 1.8);
    (ring1Ref.current.material as THREE.MeshBasicMaterial).opacity = (1 - t1) * 0.85;
    ring2Ref.current.scale.setScalar(0.5 + t2 * 1.8);
    (ring2Ref.current.material as THREE.MeshBasicMaterial).opacity = (1 - t2) * 0.85;
  });

  return (
    <group position={[0, -2.8, 0.72]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.52, 0.52, 0.44, 32]} />
        <meshStandardMaterial color="#181C24" roughness={0.42} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0, 0.225]}>
        <circleGeometry args={[0.14, 24]} />
        <meshStandardMaterial color="#05070A" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0, 0.221]}>
        <ringGeometry args={[0.14, 0.24, 24]} />
        <meshStandardMaterial color="#E5B94C" metalness={0.85} roughness={0.3} />
      </mesh>
      {active && (
        <group position={[0, 0, 0.28]}>
          <mesh ref={ring1Ref}>
            <ringGeometry args={[0.42, 0.48, 32]} />
            <meshBasicMaterial color="#F59E0B" transparent opacity={0.8} side={THREE.DoubleSide} />
          </mesh>
          <mesh ref={ring2Ref}>
            <ringGeometry args={[0.42, 0.48, 32]} />
            <meshBasicMaterial color="#38BDF8" transparent opacity={0.8} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
      <Html position={[0, 0.74, 0.2]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div
          className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold border ${
            active
              ? 'bg-amber-400 text-slate-950 border-amber-200'
              : 'bg-slate-800/90 text-slate-200 border-slate-600'
          }`}
        >
          {active ? '圧電ブザー 稼働中♪' : '圧電ブザー'}
        </div>
      </Html>
    </group>
  );
};

// ======================== M5: SG90 SERVO MOTOR ========================
const ServoExternalRig: React.FC<{ active: boolean }> = ({ active }) => {
  const hornRef = useRef<THREE.Group>(null);
  const servoAngle = useLabStore((s) => s.servoAngle);
  const servoAutoSweep = useLabStore((s) => s.servoAutoSweep);

  useFrame(({ clock }) => {
    if (!hornRef.current) return;
    let targetDeg = 90;
    if (active) {
      targetDeg = servoAutoSweep ? 90 + Math.sin(clock.getElapsedTime() * 2.4) * 78 : servoAngle;
    }
    const targetRad = ((targetDeg - 90) * Math.PI) / 180;
    hornRef.current.rotation.z = THREE.MathUtils.lerp(hornRef.current.rotation.z, targetRad, 0.16);
  });

  return (
    <group position={[0, -2.8, 0.72]}>
      <mesh castShadow>
        <boxGeometry args={[1.3, 0.85, 0.62]} />
        <meshStandardMaterial color="#1D4ED8" roughness={0.28} metalness={0.12} transparent opacity={0.92} />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[1.76, 0.14, 0.62]} />
        <meshStandardMaterial color="#2563EB" roughness={0.32} />
      </mesh>
      <mesh position={[0.25, 0.08, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.26, 0.26, 0.16, 24]} />
        <meshStandardMaterial color="#1E40AF" roughness={0.3} />
      </mesh>
      <group ref={hornRef} position={[0.25, 0.08, 0.45]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 0.1, 20]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.42, 0.02]} castShadow>
          <boxGeometry args={[0.16, 0.86, 0.06]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.03, 12]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
      <Html position={[-0.35, 0.68, 0.2]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div
          className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold border ${
            active ? 'bg-emerald-400 text-slate-950 border-emerald-200' : 'bg-slate-800/90 text-slate-200 border-slate-600'
          }`}
        >
          {active ? 'SG90 サーボ稼働中！' : 'SG90 サーボモーター'}
        </div>
      </Html>
    </group>
  );
};

// ======================== M6: LIGHT SENSOR + AUTO LED ========================
const LightAutoLedExternalRig: React.FC<{ active: boolean }> = ({ active }) => {
  const ambientLight = useLabStore((s) => s.ambientLight);
  const autoLedOn = active && ambientLight < 50;

  return (
    <group>
      <group position={[-1.15, -2.82, 0.72]}>
        <mesh castShadow>
          <boxGeometry args={[1.65, 0.72, 0.14]} />
          <meshStandardMaterial color="#0F5132" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.08, 0.11]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.23, 0.23, 0.1, 24]} />
          <meshStandardMaterial color="#D97706" roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.08, 0.165]}>
          <circleGeometry args={[0.18, 24]} />
          <meshStandardMaterial
            color="#FDE68A"
            emissive="#F59E0B"
            emissiveIntensity={(ambientLight / 100) * 1.4}
            roughness={0.3}
          />
        </mesh>
        <Html position={[0, 0.6, 0.1]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded bg-sky-500/20 border border-sky-400/50 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
            光センサー ({ambientLight}%)
          </div>
        </Html>
      </group>

      <group position={[1.3, -2.82, 0.72]}>
        <mesh castShadow>
          <boxGeometry args={[1.15, 0.72, 0.14]} />
          <meshStandardMaterial color="#1E293B" roughness={0.55} />
        </mesh>
        <mesh position={[-0.28, 0, 0.1]}>
          <boxGeometry args={[0.2, 0.1, 0.06]} />
          <meshStandardMaterial color="#0F172A" />
        </mesh>
        <mesh position={[0.14, 0.06, 0.22]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.26, 20]} />
          <meshStandardMaterial
            color={autoLedOn ? '#34D399' : '#064E3B'}
            emissive={autoLedOn ? '#10B981' : '#000000'}
            emissiveIntensity={autoLedOn ? 3.2 : 0}
            transparent
            opacity={0.9}
          />
        </mesh>
        {autoLedOn && (
          <>
            <mesh position={[0.14, 0.06, 0.34]}>
              <sphereGeometry args={[0.45, 18, 18]} />
              <meshBasicMaterial color="#10B981" transparent opacity={0.34} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <pointLight position={[0.14, 0.1, 0.5]} color="#10B981" intensity={3.2} distance={3.8} />
          </>
        )}
        <Html position={[0, 0.6, 0.1]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold border ${
              autoLedOn ? 'bg-emerald-400 text-slate-950 border-emerald-200' : 'bg-slate-800/90 text-slate-300 border-slate-600'
            }`}
          >
            {autoLedOn ? '暗さを検知：自動点灯！' : 'LEDモジュール (待機)'}
          </div>
        </Html>
      </group>
    </group>
  );
};

// ======================== M7: POTENTIOMETER PWM DIMMER ========================
const PotDimmerExternalRig: React.FC<{ active: boolean }> = ({ active }) => {
  const potValue = useLabStore((s) => s.potValue);
  const knobRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!knobRef.current) return;
    // 0% = +135deg, 100% = -135deg (時計回り)
    const targetZ = ((50 - potValue) / 50) * ((135 * Math.PI) / 180);
    knobRef.current.rotation.z = THREE.MathUtils.lerp(knobRef.current.rotation.z, targetZ, 0.22);
  });

  const level = active ? potValue / 100 : 0;

  return (
    <group>
      {/* 左：回転式可変抵抗（ダイヤルつまみ） */}
      <group position={[-1.15, -2.8, 0.72]}>
        <mesh castShadow>
          <boxGeometry args={[1.65, 0.78, 0.14]} />
          <meshStandardMaterial color="#1E293B" roughness={0.5} />
        </mesh>
        {/* 青いポテンショメータ本体 */}
        <mesh position={[0, 0.04, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.32, 0.34, 0.2, 24]} />
          <meshStandardMaterial color="#0369A1" roughness={0.35} />
        </mesh>
        {/* 回転ダイヤルつまみ＋白い目印ライン */}
        <group ref={knobRef} position={[0, 0.04, 0.34]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.26, 0.24, 24]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.3} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.14, 0.125]}>
            <boxGeometry args={[0.05, 0.18, 0.025]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
        </group>
        <Html position={[0, 0.64, 0.15]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded bg-amber-500/20 border border-amber-400/50 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
            可変抵抗 ({potValue}%)
          </div>
        </Html>
      </group>

      {/* 右：PWM 調光LEDモジュール */}
      <group position={[1.3, -2.8, 0.72]}>
        <mesh castShadow>
          <boxGeometry args={[1.15, 0.74, 0.14]} />
          <meshStandardMaterial color="#1E293B" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.05, 0.24]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.28, 22]} />
          <meshStandardMaterial
            color={level > 0.03 ? '#7DD3FC' : '#1E3A5F'}
            emissive="#38BDF8"
            emissiveIntensity={level * 3.8}
            transparent
            opacity={0.92}
          />
        </mesh>
        {level > 0.04 && (
          <>
            <mesh position={[0, 0.05, 0.34]} scale={0.45 + level * 0.75}>
              <sphereGeometry args={[0.45, 18, 18]} />
              <meshBasicMaterial
                color="#38BDF8"
                transparent
                opacity={0.12 + level * 0.32}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <pointLight position={[0, 0.1, 0.5]} color="#38BDF8" intensity={level * 4.2} distance={4.2} />
          </>
        )}
        <Html position={[0, 0.64, 0.15]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold border ${
              level > 0.05 ? 'bg-sky-400 text-slate-950 border-sky-200' : 'bg-slate-800/90 text-slate-300 border-slate-600'
            }`}
          >
            {active ? `PWM調光：${potValue}%` : '調光LED (待機)'}
          </div>
        </Html>
      </group>
    </group>
  );
};

// ======================== M8: FULL-COLOR RGB LED ========================
const RgbLedExternalRig: React.FC<{ active: boolean }> = ({ active }) => {
  const rgbState = useLabStore((s) => s.rgbState);

  const r = active && rgbState.r ? 255 : 0;
  const g = active && rgbState.g ? 255 : 0;
  const b = active && rgbState.b ? 255 : 0;
  const isLit = r > 0 || g > 0 || b > 0;
  const hex = isLit
    ? `rgb(${r}, ${g}, ${b})`
    : '#334155';

  const colorName = !active
    ? 'RGB LED (待機)'
    : !isLit
      ? '消灯（黒）'
      : r && g && b
        ? '白（赤+緑+青）'
        : r && g
          ? 'きいろ（赤+緑）'
          : g && b
            ? '水色（緑+青）'
            : r && b
              ? 'ピンク（赤+青）'
              : r
                ? '赤（R）'
                : g
                  ? '緑（G）'
                  : '青（B）';

  return (
    <group position={[0, -2.76, 0.72]}>
      {/* モジュール基板 */}
      <mesh castShadow>
        <boxGeometry args={[2.8, 0.8, 0.14]} />
        <meshStandardMaterial color="#1A2230" roughness={0.5} />
      </mesh>
      {/* 3つの内蔵保護抵抗 */}
      {[-0.8, 0, 0.8].map((rx, idx) => (
        <mesh key={idx} position={[rx, -0.22, 0.1]}>
          <boxGeometry args={[0.24, 0.1, 0.05]} />
          <meshStandardMaterial color="#0F172A" />
        </mesh>
      ))}
      {/* 大きな乳白色ディフューザーRGBドーム */}
      <mesh position={[0, 0.08, 0.24]} castShadow>
        <sphereGeometry args={[0.36, 28, 20]} />
        <meshStandardMaterial
          color={hex}
          emissive={isLit ? hex : '#000000'}
          emissiveIntensity={isLit ? 2.4 : 0}
          roughness={0.22}
          transparent
          opacity={0.95}
        />
      </mesh>
      {isLit && (
        <>
          <mesh position={[0, 0.08, 0.34]}>
            <sphereGeometry args={[0.64, 20, 20]} />
            <meshBasicMaterial
              color={hex}
              transparent
              opacity={0.34}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <pointLight position={[0, 0.15, 0.65]} color={hex} intensity={3.8} distance={4.5} />
        </>
      )}
      <Html position={[0, 0.72, 0.2]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap rounded bg-slate-900/95 border border-slate-500 px-2 py-0.5 text-[10px] font-bold text-white shadow">
          {colorName}
        </div>
      </Html>
    </group>
  );
};

// ======================== M9: ULTRASONIC DISTANCE SENSOR ========================
const UltrasonicExternalRig: React.FC<{ active: boolean }> = ({ active }) => {
  const distanceCm = useLabStore((s) => s.distanceCm);
  const blockRef = useRef<THREE.Mesh>(null);
  const waveRef = useRef<THREE.Mesh>(null);
  const tooClose = active && distanceCm < 20;

  useFrame(({ clock }) => {
    if (blockRef.current) {
      // 5cm -> z=0.65, 100cm -> z=2.2
      const targetZ = 0.55 + (distanceCm / 100) * 1.65;
      blockRef.current.position.z = THREE.MathUtils.lerp(blockRef.current.position.z, targetZ, 0.2);
    }
    if (waveRef.current && active) {
      const t = (clock.getElapsedTime() * 2.4) % 1;
      waveRef.current.position.z = 0.36 + t * (0.25 + (distanceCm / 100) * 1.35);
      waveRef.current.scale.setScalar(0.5 + t * 1.2);
      (waveRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.7;
    }
  });

  return (
    <group position={[0, -2.76, 0.72]}>
      {/* HC-SR04P 青色基板 */}
      <mesh castShadow>
        <boxGeometry args={[2.9, 0.92, 0.14]} />
        <meshStandardMaterial color="#1D4ED8" roughness={0.45} />
      </mesh>
      {/* 左右2つの銀色超音波トランスデューサ筒 (T / R) */}
      {[-0.78, 0.78].map((tx, idx) => (
        <group key={idx} position={[tx, 0.04, 0.22]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.36, 0.36, 0.36, 28]} />
            <meshStandardMaterial color="#D6DDE6" metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0, 0.185]}>
            <circleGeometry args={[0.29, 24]} />
            <meshStandardMaterial color="#1E293B" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0, 0.19]}>
            <ringGeometry args={[0.1, 0.22, 20]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      ))}
      {/* 中央の水晶発振子＆警告LED */}
      <mesh position={[0, 0.18, 0.14]}>
        <boxGeometry args={[0.28, 0.14, 0.12]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, -0.15, 0.12]}>
        <sphereGeometry args={[0.1, 14, 14]} />
        <meshStandardMaterial
          color={tooClose ? '#FF3B30' : active ? '#10B981' : '#334155'}
          emissive={tooClose ? '#FF2A1F' : active ? '#10B981' : '#000000'}
          emissiveIntensity={tooClose ? 3.5 : active ? 1.5 : 0}
        />
      </mesh>

      {/* 超音波パルスリング */}
      {active && (
        <mesh ref={waveRef} position={[0, 0.04, 0.4]}>
          <ringGeometry args={[0.25, 0.32, 24]} />
          <meshBasicMaterial
            color={tooClose ? '#FF4D4F' : '#38BDF8'}
            transparent
            opacity={0.7}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* 動く3D障害物ブロック（距離スライダーに連動！） */}
      <mesh ref={blockRef} position={[0, 0.05, 1.25]} castShadow>
        <boxGeometry args={[0.72, 0.72, 0.16]} />
        <meshStandardMaterial
          color={tooClose ? '#EF4444' : '#F59E0B'}
          emissive={tooClose ? '#EF4444' : '#000000'}
          emissiveIntensity={tooClose ? 0.6 : 0}
          roughness={0.4}
        />
      </mesh>

      <Html position={[0, 0.72, 0.2]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div
          className={`whitespace-nowrap rounded px-2 py-0.5 text-[10px] font-bold border ${
            tooClose
              ? 'bg-rose-500 text-white border-amber-300 animate-pulse'
              : active
                ? 'bg-sky-500/90 text-slate-950 border-sky-200'
                : 'bg-slate-800/90 text-slate-200 border-slate-600'
          }`}
        >
          {tooClose ? `接近警告！ ${distanceCm}cm` : active ? `距離：${distanceCm}cm` : '超音波距離センサー'}
        </div>
      </Html>
    </group>
  );
};

// ======================== M10: SOIL MOISTURE + AUTO-WATERING PUMP ========================
const SoilPumpExternalRig: React.FC<{ active: boolean }> = ({ active }) => {
  const soilMoisture = useLabStore((s) => s.soilMoisture);
  const rotorRef = useRef<THREE.Group>(null);
  const dropsRef = useRef<THREE.Group>(null);
  const pumpOn = active && soilMoisture < 35;

  useFrame(({ clock }, delta) => {
    if (rotorRef.current && pumpOn) {
      rotorRef.current.rotation.z -= delta * 14;
    }
    if (dropsRef.current && pumpOn) {
      const t = clock.getElapsedTime() * 2.5;
      dropsRef.current.children.forEach((c, i) => {
        const phase = (t + i * 0.33) % 1;
        c.position.y = 0.25 + phase * 0.55;
        c.position.x = Math.sin(phase * Math.PI) * (i - 1) * 0.14;
      });
    }
  });

  // 乾いた土(薄茶) ↔ 湿った土(こげ茶)
  const soilColor = useMemo(() => {
    const c = new THREE.Color('#9C7248').lerp(new THREE.Color('#2E1F14'), soilMoisture / 100);
    return `#${c.getHexString()}`;
  }, [soilMoisture]);

  return (
    <group>
      {/* 左：土壌水分センサー（二股の金色プローブ＋鉢植えの土） */}
      <group position={[-1.15, -2.8, 0.72]}>
        {/* 土鉢キューブ */}
        <mesh position={[0, -0.1, 0.05]} castShadow>
          <boxGeometry args={[1.55, 0.56, 0.34]} />
          <meshStandardMaterial color={soilColor} roughness={0.92} />
        </mesh>
        {/* 2本フォーク金色センサープローブ */}
        <mesh position={[0, 0.28, 0.12]} castShadow>
          <boxGeometry args={[0.72, 0.22, 0.08]} />
          <meshStandardMaterial color="#1E293B" roughness={0.5} />
        </mesh>
        <mesh position={[-0.2, -0.02, 0.14]}>
          <boxGeometry args={[0.14, 0.52, 0.05]} />
          <meshStandardMaterial color="#E5B94C" metalness={0.88} roughness={0.25} />
        </mesh>
        <mesh position={[0.2, -0.02, 0.14]}>
          <boxGeometry args={[0.14, 0.52, 0.05]} />
          <meshStandardMaterial color="#E5B94C" metalness={0.88} roughness={0.25} />
        </mesh>
        <Html position={[0, 0.64, 0.15]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded bg-amber-500/20 border border-amber-400/50 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
            土の水分 ({soilMoisture}%)
          </div>
        </Html>
      </group>

      {/* 右：透明ハウジング水やりポンプ（インペラ回転＋水しぶき！） */}
      <group position={[1.3, -2.8, 0.72]}>
        {/* 透明円筒ポンプ筐体 */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.42, 0.42, 0.36, 26]} />
          <meshStandardMaterial
            color={pumpOn ? '#38BDF8' : '#334155'}
            transparent
            opacity={0.42}
            roughness={0.18}
          />
        </mesh>
        {/* 内部4枚羽根インペラローター */}
        <group ref={rotorRef} position={[0, 0, 0.05]}>
          <mesh>
            <boxGeometry args={[0.62, 0.1, 0.12]} />
            <meshStandardMaterial color={pumpOn ? '#38BDF8' : '#94A3B8'} emissive={pumpOn ? '#0284C7' : '#000000'} emissiveIntensity={pumpOn ? 1.2 : 0} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <boxGeometry args={[0.62, 0.1, 0.12]} />
            <meshStandardMaterial color={pumpOn ? '#38BDF8' : '#94A3B8'} emissive={pumpOn ? '#0284C7' : '#000000'} emissiveIntensity={pumpOn ? 1.2 : 0} />
          </mesh>
        </group>
        {/* 水やり中の青い水滴パーティクル */}
        {pumpOn && (
          <group ref={dropsRef} position={[0, 0.2, 0.08]}>
            {[0, 1, 2].map((i) => (
              <mesh key={i}>
                <sphereGeometry args={[0.075, 10, 10]} />
                <meshBasicMaterial color="#38BDF8" />
              </mesh>
            ))}
          </group>
        )}
        <Html position={[0, 0.68, 0.15]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold border ${
              pumpOn ? 'bg-sky-400 text-slate-950 border-sky-200' : 'bg-slate-800/90 text-slate-300 border-slate-600'
            }`}
          >
            {pumpOn ? '乾燥検知：水やりポンプ回転中！' : '水やりポンプ (待機)'}
          </div>
        </Html>
      </group>
    </group>
  );
};

export const WorkbenchRig: React.FC = () => {
  const activeMissionId = useLabStore((s) => s.activeMissionId);
  const wires = useLabStore((s) => s.wires);
  const pendingTerminalId = useLabStore((s) => s.pendingTerminalId);
  const isRunning = useLabStore((s) => s.isRunning);

  const mission = useMemo(
    () => WORKBENCH_MISSIONS.find((m) => m.id === activeMissionId) ?? WORKBENCH_MISSIONS[0],
    [activeMissionId]
  );

  const diagnostic = useMemo<CircuitDiagnostic>(() => mission.validate(wires), [mission, wires]);

  const allTerminals = useMemo(
    () => [...MICROBIT_TERMINALS, ...mission.externalTerminals],
    [mission]
  );

  const terminalMap = useMemo(() => {
    const map = new Map<string, TerminalNode>();
    for (const t of allTerminals) map.set(t.id, t);
    return map;
  }, [allTerminals]);

  const connectedTerminalIds = useMemo(() => {
    const set = new Set<string>();
    for (const w of wires) {
      set.add(w.from);
      set.add(w.to);
    }
    return set;
  }, [wires]);

  const circuitEnergized = isRunning && diagnostic.canRun;
  const hasDanger = Boolean(diagnostic.shortCircuit || diagnostic.overcurrent);

  return (
    <group>
      {/* 1. ブレッドボード台座 */}
      <group position={[0, -3.1, 0.56]}>
        <mesh receiveShadow castShadow>
          <boxGeometry args={[5.4, 1.38, 0.24]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.62} />
        </mesh>
        <mesh position={[0, -0.04, -0.14]} receiveShadow>
          <boxGeometry args={[5.76, 1.62, 0.1]} />
          <meshStandardMaterial color="#182230" roughness={0.5} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.55, 0.125]}>
          <boxGeometry args={[5.0, 0.032, 0.01]} />
          <meshBasicMaterial color="#EF4444" />
        </mesh>
        <mesh position={[0, -0.55, 0.125]}>
          <boxGeometry args={[5.0, 0.032, 0.01]} />
          <meshBasicMaterial color="#3B82F6" />
        </mesh>
        <mesh position={[0, 0, 0.122]}>
          <boxGeometry args={[5.05, 0.07, 0.015]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.8} />
        </mesh>
      </group>

      {/* 2. 全10ミッション別の外部パーツ3Dモデル */}
      {mission.rigKind === 'led-resistor' && (
        <LedResistorExternalRig lit={circuitEnergized} overcurrent={Boolean(diagnostic.overcurrent)} />
      )}
      {mission.rigKind === 'traffic-light' && <TrafficLightExternalRig active={circuitEnergized} />}
      {mission.rigKind === 'ext-button-led' && <ExtButtonLedExternalRig active={circuitEnergized} />}
      {mission.rigKind === 'buzzer' && <BuzzerExternalRig active={circuitEnergized} />}
      {mission.rigKind === 'servo' && <ServoExternalRig active={circuitEnergized} />}
      {mission.rigKind === 'light-auto-led' && <LightAutoLedExternalRig active={circuitEnergized} />}
      {mission.rigKind === 'pot-dimmer' && <PotDimmerExternalRig active={circuitEnergized} />}
      {mission.rigKind === 'rgb-led' && <RgbLedExternalRig active={circuitEnergized} />}
      {mission.rigKind === 'ultrasonic' && <UltrasonicExternalRig active={circuitEnergized} />}
      {mission.rigKind === 'soil-pump' && <SoilPumpExternalRig active={circuitEnergized} />}

      {/* 3. 全クリック可能端子 */}
      {allTerminals.map((node) => (
        <TerminalPinMesh
          key={node.id}
          node={node}
          isPending={pendingTerminalId === node.id}
          isConnected={connectedTerminalIds.has(node.id)}
        />
      ))}

      {/* 4. 3Dジャンパーケーブル */}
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
            wireIndex={idx}
            energized={circuitEnergized}
            danger={hasDanger}
          />
        );
      })}
    </group>
  );
};
