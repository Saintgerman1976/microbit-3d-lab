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
      ringRef.current.scale.setScalar(1.15 + Math.sin(clock.getElapsedTime() * 7) * 0.2);
    } else if (hovered || pendingTerminalId) {
      ringRef.current.scale.setScalar(1.02 + Math.sin(clock.getElapsedTime() * 4) * 0.08);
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
        <cylinderGeometry args={[0.085, 0.105, 0.22, 18]} />
        <meshStandardMaterial
          color={isPending ? '#00D084' : hovered ? '#38BDF8' : node.color}
          emissive={isPending ? '#00D084' : hovered ? '#38BDF8' : '#000000'}
          emissiveIntensity={isPending ? 1.2 : hovered ? 0.6 : 0}
          metalness={0.75}
          roughness={0.25}
        />
      </mesh>
      <mesh ref={ringRef} position={[0, 0, 0.12]}>
        <ringGeometry args={[0.125, 0.175, 24]} />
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
    const archZ = Math.max(fromPos[2], toPos[2]) + 0.55 + (wireIndex % 5) * 0.16 + dist * 0.08;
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
    const geo = new THREE.TubeGeometry(c, 36, 0.044, 12, false);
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
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshStandardMaterial color={displayColor} roughness={0.4} />
      </mesh>
      <mesh position={toPos}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshStandardMaterial color={displayColor} roughness={0.4} />
      </mesh>
      {energized && !danger && (
        <>
          <mesh ref={pulse1Ref}>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshBasicMaterial color="#FEF08A" />
          </mesh>
          <mesh ref={pulse2Ref}>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshBasicMaterial color="#67E8F9" />
          </mesh>
        </>
      )}
    </group>
  );
};

// ============================================================================
// 再利用可能な高精細3D電子パーツプリミティブ（30実験で共通活用）
// ============================================================================

const LabelBadge: React.FC<{ pos: [number, number, number]; text: string; active?: boolean; alert?: boolean }> = ({
  pos,
  text,
  active,
  alert,
}) => (
  <Html position={pos} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
    <div
      className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold border shadow ${
        alert
          ? 'bg-rose-500 text-white border-amber-300 animate-pulse'
          : active
            ? 'bg-emerald-400 text-slate-950 border-emerald-200'
            : 'bg-slate-800/90 text-slate-200 border-slate-600'
      }`}
    >
      {text}
    </div>
  </Html>
);

const LedModule3D: React.FC<{
  position: [number, number, number];
  color: string;
  offColor?: string;
  intensity: number; // 0..1
  label: string;
  alert?: boolean;
}> = ({ position, color, offColor = '#1E293B', intensity, label, alert }) => {
  const lit = intensity > 0.04;
  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={[1.08, 0.72, 0.14]} />
        <meshStandardMaterial color="#1E293B" roughness={0.55} />
      </mesh>
      <mesh position={[-0.26, 0, 0.1]}>
        <boxGeometry args={[0.18, 0.09, 0.05]} />
        <meshStandardMaterial color="#0F172A" />
      </mesh>
      <mesh position={[0.1, 0.04, 0.22]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.21, 0.21, 0.26, 22]} />
        <meshStandardMaterial
          color={lit ? color : offColor}
          emissive={lit ? color : '#000000'}
          emissiveIntensity={intensity * 3.4}
          transparent
          opacity={0.92}
        />
      </mesh>
      {lit && (
        <>
          <mesh position={[0.1, 0.04, 0.34]} scale={0.5 + intensity * 0.6}>
            <sphereGeometry args={[0.42, 16, 16]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.14 + intensity * 0.28}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <pointLight position={[0.1, 0.08, 0.52]} color={color} intensity={intensity * 3.2} distance={3.8} />
        </>
      )}
      <LabelBadge pos={[0, 0.62, 0.12]} text={label} active={lit && !alert} alert={alert} />
    </group>
  );
};

const Buzzer3D: React.FC<{
  position: [number, number, number];
  active: boolean;
  label: string;
  alert?: boolean;
}> = ({ position, active, label, alert }) => {
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!active || !ring1Ref.current || !ring2Ref.current) return;
    const t1 = (clock.getElapsedTime() * 2.1) % 1;
    const t2 = (t1 + 0.5) % 1;
    ring1Ref.current.scale.setScalar(0.5 + t1 * 1.7);
    (ring1Ref.current.material as THREE.MeshBasicMaterial).opacity = (1 - t1) * 0.85;
    ring2Ref.current.scale.setScalar(0.5 + t2 * 1.7);
    (ring2Ref.current.material as THREE.MeshBasicMaterial).opacity = (1 - t2) * 0.85;
  });

  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.44, 0.44, 0.4, 28]} />
        <meshStandardMaterial color="#181C24" roughness={0.42} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0, 0.205]}>
        <circleGeometry args={[0.13, 22]} />
        <meshStandardMaterial color="#05070A" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0, 0.201]}>
        <ringGeometry args={[0.13, 0.22, 22]} />
        <meshStandardMaterial color="#E5B94C" metalness={0.85} roughness={0.3} />
      </mesh>
      {active && (
        <group position={[0, 0, 0.26]}>
          <mesh ref={ring1Ref}>
            <ringGeometry args={[0.38, 0.44, 28]} />
            <meshBasicMaterial color={alert ? '#FF4D4F' : '#F59E0B'} transparent opacity={0.8} side={THREE.DoubleSide} />
          </mesh>
          <mesh ref={ring2Ref}>
            <ringGeometry args={[0.38, 0.44, 28]} />
            <meshBasicMaterial color="#38BDF8" transparent opacity={0.8} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
      <LabelBadge pos={[0, 0.68, 0.16]} text={label} active={active && !alert} alert={alert} />
    </group>
  );
};

const PushButton3D: React.FC<{ position: [number, number, number]; label: string }> = ({
  position,
  label,
}) => {
  const pressed = useLabStore((s) => s.extButtonPressed);
  const setPressed = useLabStore((s) => s.setExtButtonPressed);
  const capRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (!capRef.current) return;
    capRef.current.position.z = THREE.MathUtils.lerp(capRef.current.position.z, pressed ? 0.16 : 0.24, 0.35);
  });

  return (
    <group
      position={position}
      onPointerDown={(e) => {
        e.stopPropagation();
        setPressed(true);
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        setPressed(false);
      }}
      onPointerOut={() => {
        if (pressed) setPressed(false);
        document.body.style.cursor = 'auto';
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
    >
      <mesh castShadow>
        <boxGeometry args={[1.3, 0.76, 0.14]} />
        <meshStandardMaterial color="#1E3A5F" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.12]}>
        <boxGeometry args={[0.62, 0.62, 0.12]} />
        <meshStandardMaterial color="#1E293B" roughness={0.45} />
      </mesh>
      <mesh ref={capRef} position={[0, 0, 0.24]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.26, 0.18, 22]} />
        <meshStandardMaterial
          color={pressed ? '#38BDF8' : '#0284C7'}
          emissive={pressed ? '#38BDF8' : '#000000'}
          emissiveIntensity={pressed ? 0.9 : 0}
          roughness={0.3}
        />
      </mesh>
      <LabelBadge pos={[0, 0.62, 0.12]} text={pressed ? 'スイッチ ON！' : label} active={pressed} />
    </group>
  );
};

const Servo3D: React.FC<{
  position: [number, number, number];
  targetDeg: number;
  active: boolean;
  label: string;
  armStyle?: 'standard' | 'gate' | 'roof';
  scale?: number;
}> = ({ position, targetDeg, active, label, armStyle = 'standard', scale = 1 }) => {
  const hornRef = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!hornRef.current) return;
    const rad = ((targetDeg - 90) * Math.PI) / 180;
    hornRef.current.rotation.z = THREE.MathUtils.lerp(hornRef.current.rotation.z, rad, 0.16);
  });

  return (
    <group position={position} scale={scale}>
      <mesh castShadow>
        <boxGeometry args={[1.22, 0.78, 0.56]} />
        <meshStandardMaterial color="#1D4ED8" roughness={0.28} metalness={0.12} transparent opacity={0.92} />
      </mesh>
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[1.64, 0.13, 0.56]} />
        <meshStandardMaterial color="#2563EB" roughness={0.32} />
      </mesh>
      <mesh position={[0.22, 0.08, 0.3]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 0.14, 22]} />
        <meshStandardMaterial color="#1E40AF" roughness={0.3} />
      </mesh>
      <group ref={hornRef} position={[0.22, 0.08, 0.4]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.13, 0.13, 0.1, 18]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
        </mesh>
        {armStyle === 'gate' ? (
          <group position={[0, 0.55, 0.02]}>
            <mesh castShadow>
              <boxGeometry args={[0.12, 1.1, 0.06]} />
              <meshStandardMaterial color="#FACC15" roughness={0.35} />
            </mesh>
            {[-0.35, 0, 0.35].map((y, i) => (
              <mesh key={i} position={[0, y, 0.035]}>
                <boxGeometry args={[0.13, 0.16, 0.015]} />
                <meshStandardMaterial color="#111827" />
              </mesh>
            ))}
          </group>
        ) : armStyle === 'roof' ? (
          <mesh position={[0, 0.42, 0.02]} castShadow>
            <boxGeometry args={[0.72, 0.78, 0.07]} />
            <meshStandardMaterial color="#38BDF8" transparent opacity={0.85} roughness={0.25} />
          </mesh>
        ) : (
          <mesh position={[0, 0.4, 0.02]} castShadow>
            <boxGeometry args={[0.15, 0.82, 0.06]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
          </mesh>
        )}
      </group>
      <LabelBadge pos={[-0.1, 0.72, 0.2]} text={label} active={active} />
    </group>
  );
};

const Potentiometer3D: React.FC<{
  position: [number, number, number];
  value: number;
  label: string;
}> = ({ position, value, label }) => {
  const knobRef = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!knobRef.current) return;
    const targetZ = ((50 - value) / 50) * ((135 * Math.PI) / 180);
    knobRef.current.rotation.z = THREE.MathUtils.lerp(knobRef.current.rotation.z, targetZ, 0.22);
  });
  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={[1.55, 0.76, 0.14]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.04, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.3, 0.32, 0.18, 22]} />
        <meshStandardMaterial color="#0369A1" roughness={0.35} />
      </mesh>
      <group ref={knobRef} position={[0, 0.04, 0.32]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.23, 0.25, 0.22, 22]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.3} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.13, 0.115]}>
          <boxGeometry args={[0.048, 0.17, 0.025]} />
          <meshStandardMaterial color="#F8FAFC" />
        </mesh>
      </group>
      <LabelBadge pos={[0, 0.64, 0.15]} text={label} />
    </group>
  );
};

const DcFan3D: React.FC<{
  position: [number, number, number];
  speed: number; // 0..1
  label: string;
}> = ({ position, speed, label }) => {
  const bladesRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (bladesRef.current && speed > 0.01) {
      bladesRef.current.rotation.z -= delta * (4 + speed * 22);
    }
  });
  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={[1.35, 0.78, 0.16]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </mesh>
      {/* モーター軸 */}
      <mesh position={[0, 0.06, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.22, 20]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.25} />
      </mesh>
      {/* 4枚プロペラ羽根 */}
      <group ref={bladesRef} position={[0, 0.06, 0.31]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.08, 16]} />
          <meshStandardMaterial color="#0EA5E9" />
        </mesh>
        {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((a, idx) => (
          <group key={idx} rotation={[0, 0, a]}>
            <mesh position={[0, 0.34, 0]} rotation={[0, 0.25, 0]} castShadow>
              <boxGeometry args={[0.16, 0.56, 0.035]} />
              <meshStandardMaterial
                color={speed > 0.05 ? '#38BDF8' : '#64748B'}
                emissive={speed > 0.05 ? '#0284C7' : '#000000'}
                emissiveIntensity={speed * 0.7}
              />
            </mesh>
          </group>
        ))}
      </group>
      <LabelBadge pos={[0, 0.72, 0.2]} text={label} active={speed > 0.05} />
    </group>
  );
};

// ============================================================================
// 専用3Dリグ（個別ハードウェア造形）
// ============================================================================

const LedResistorRig: React.FC<{ lit: boolean; overcurrent: boolean }> = ({ lit, overcurrent }) => {
  const glowRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (glowRef.current && (lit || overcurrent)) {
      glowRef.current.scale.setScalar(
        overcurrent ? 0.5 + Math.abs(Math.sin(clock.getElapsedTime() * 18)) * 0.9 : 0.9 + Math.sin(clock.getElapsedTime() * 4) * 0.12
      );
    }
  });
  return (
    <group>
      <group position={[-0.95, -2.92, 0.72]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.13, 0.13, 0.72, 20]} />
          <meshStandardMaterial color="#E6C99E" roughness={0.45} />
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
        <LabelBadge pos={[0, 0.38, 0]} text="220Ω 抵抗" />
      </group>

      <group position={[1.3, -2.76, 0.72]}>
        <mesh position={[0, 0.12, 0]} castShadow>
          <cylinderGeometry args={[0.21, 0.21, 0.38, 22]} />
          <meshStandardMaterial
            color={overcurrent ? '#FF7A00' : lit ? '#FF4D4F' : '#991B1B'}
            emissive={overcurrent ? '#FF3B30' : lit ? '#FF2A1F' : '#000000'}
            emissiveIntensity={overcurrent ? 4.2 : lit ? 2.8 : 0}
            transparent
            opacity={0.88}
          />
        </mesh>
        <mesh position={[0, 0.31, 0]}>
          <sphereGeometry args={[0.21, 22, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial
            color={overcurrent ? '#FEF08A' : lit ? '#FF6B6B' : '#991B1B'}
            emissive={overcurrent ? '#FF4500' : lit ? '#FF3B30' : '#000000'}
            emissiveIntensity={overcurrent ? 4.5 : lit ? 3.2 : 0}
          />
        </mesh>
        {(lit || overcurrent) && (
          <>
            <mesh ref={glowRef} position={[0, 0.22, 0]}>
              <sphereGeometry args={[0.48, 18, 18]} />
              <meshBasicMaterial color={overcurrent ? '#FF6B00' : '#FF3B30'} transparent opacity={0.38} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <pointLight position={[0, 0.32, 0.2]} color={overcurrent ? '#FF6B00' : '#FF3B30'} intensity={overcurrent ? 5 : 3.2} distance={3.6} />
          </>
        )}
        <LabelBadge pos={[0, 0.65, 0]} text={overcurrent ? '過電流注意！' : lit ? '赤色LED 点灯中！' : '赤色LED'} active={lit && !overcurrent} alert={overcurrent} />
      </group>
    </group>
  );
};

const TrafficLightRig: React.FC<{ active: boolean }> = ({ active }) => {
  const trafficPhase = useLabStore((s) => s.trafficPhase);
  const trafficAuto = useLabStore((s) => s.trafficAuto);
  const [autoPhase, setAutoPhase] = useState<TrafficPhase>('green');
  const lastRef = useRef<TrafficPhase>('green');

  useFrame(({ clock }) => {
    if (!active || !trafficAuto) return;
    const c = clock.getElapsedTime() % 5.0;
    const next: TrafficPhase = c < 2.2 ? 'green' : c < 3.1 ? 'yellow' : 'red';
    if (next !== lastRef.current) {
      lastRef.current = next;
      setAutoPhase(next);
    }
  });

  const cur = active ? (trafficAuto ? autoPhase : trafficPhase) : null;
  const lamps: Array<{ key: TrafficPhase; x: number; on: string; off: string; label: string }> = [
    { key: 'red', x: -0.9, on: '#FF3B30', off: '#4A1818', label: '赤' },
    { key: 'yellow', x: 0, on: '#FACC15', off: '#4A3B12', label: '黄' },
    { key: 'green', x: 0.9, on: '#10B981', off: '#0F3B2B', label: '青(緑)' },
  ];
  const litLamp = lamps.find((l) => l.key === cur);

  return (
    <group position={[0, -2.75, 0.74]}>
      <mesh castShadow>
        <boxGeometry args={[2.95, 0.82, 0.34]} />
        <meshStandardMaterial color="#181D26" roughness={0.45} metalness={0.2} />
      </mesh>
      {lamps.map((lamp) => {
        const isLit = cur === lamp.key;
        return (
          <group key={lamp.key} position={[lamp.x, 0, 0.18]}>
            <mesh>
              <sphereGeometry args={[0.23, 22, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={isLit ? lamp.on : lamp.off} emissive={isLit ? lamp.on : '#000000'} emissiveIntensity={isLit ? 3.2 : 0} />
            </mesh>
            {isLit && <pointLight position={[0, 0, 0.35]} color={lamp.on} intensity={3} distance={3.5} />}
          </group>
        );
      })}
      <LabelBadge pos={[0, 0.64, 0.1]} text={litLamp ? `信号機：${litLamp.label} 点灯中` : '3色 信号機'} active={Boolean(litLamp)} />
    </group>
  );
};

const PoliceLedsRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const [phase, setPhase] = useState(0);
  const lastRef = useRef(0);
  useFrame(({ clock }) => {
    if (!active) return;
    const hz = 2 + (simLevel / 100) * 8;
    const p = Math.floor(clock.getElapsedTime() * hz) % 2;
    if (p !== lastRef.current) {
      lastRef.current = p;
      setPhase(p);
    }
  });
  return (
    <group>
      <LedModule3D position={[-1.22, -2.8, 0.72]} color="#FF3B30" offColor="#4A1818" intensity={active && phase === 0 ? 1 : 0} label={active && phase === 0 ? '赤 FLASH!' : '赤パトランプ'} />
      <LedModule3D position={[1.22, -2.8, 0.72]} color="#3B82F6" offColor="#172554" intensity={active && phase === 1 ? 1 : 0} label={active && phase === 1 ? '青 FLASH!' : '青パトランプ'} />
    </group>
  );
};

const NeoPixelStripRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simMode = useLabStore((s) => s.simMode); // 0=rainbow, 1=chase, 2=solid emerald
  const meshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    for (let i = 0; i < 5; i++) {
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
        tmpColor.setHSL((t * 0.35 + i * 0.18) % 1, 0.95, 0.55);
        mat.color.copy(tmpColor);
        mat.emissive.copy(tmpColor);
        mat.emissiveIntensity = 2.6;
      } else if (simMode === 1) {
        const idx = Math.floor(t * 5) % 5;
        const on = idx === i;
        mat.color.set(on ? '#FF3B30' : '#3F1D23');
        mat.emissive.set(on ? '#FF3B30' : '#000000');
        mat.emissiveIntensity = on ? 3.2 : 0;
      } else {
        mat.color.set('#00D084');
        mat.emissive.set('#00D084');
        mat.emissiveIntensity = 2.4;
      }
    }
  });

  return (
    <group position={[0, -2.78, 0.72]}>
      <mesh castShadow>
        <boxGeometry args={[3.4, 0.62, 0.14]} />
        <meshStandardMaterial color="#111827" roughness={0.45} />
      </mesh>
      {[-1.2, -0.6, 0, 0.6, 1.2].map((x, idx) => (
        <group key={idx} position={[x, 0, 0.1]}>
          <mesh>
            <boxGeometry args={[0.36, 0.36, 0.08]} />
            <meshStandardMaterial color="#F1F5F9" roughness={0.3} />
          </mesh>
          <mesh
            ref={(el) => {
              meshRefs.current[idx] = el;
            }}
            position={[0, 0, 0.05]}
          >
            <cylinderGeometry args={[0.13, 0.13, 0.04, 18]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        </group>
      ))}
      <LabelBadge
        pos={[0, 0.58, 0.14]}
        text={active ? (simMode === 0 ? 'NeoPixel：虹色ウェーブ♪' : simMode === 1 ? 'NeoPixel：ナイトライダー' : 'NeoPixel：エメラルド点灯') : 'NeoPixel 5連LEDテープ'}
        active={active}
      />
    </group>
  );
};

const LedBarMeterRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const lv = !active ? 0 : simLevel >= 70 ? 3 : simLevel >= 35 ? 2 : simLevel >= 10 ? 1 : 0;
  const bars = [
    { x: -0.9, on: lv >= 1, color: '#10B981', off: '#0F3B2B', h: 0.42 },
    { x: 0, on: lv >= 2, color: '#FACC15', off: '#4A3B12', h: 0.62 },
    { x: 0.9, on: lv >= 3, color: '#FF3B30', off: '#4A1818', h: 0.82 },
  ];
  return (
    <group position={[0, -2.76, 0.72]}>
      <mesh castShadow>
        <boxGeometry args={[2.9, 0.78, 0.18]} />
        <meshStandardMaterial color="#181F2B" roughness={0.5} />
      </mesh>
      {bars.map((b, i) => (
        <mesh key={i} position={[b.x, -0.32 + b.h / 2, 0.18]} castShadow>
          <boxGeometry args={[0.56, b.h, 0.18]} />
          <meshStandardMaterial color={b.on ? b.color : b.off} emissive={b.on ? b.color : '#000000'} emissiveIntensity={b.on ? 2.6 : 0} />
        </mesh>
      ))}
      <LabelBadge pos={[0, 0.68, 0.18]} text={active ? `レベルメーター：Lv ${lv} / 3` : '3段階LEDレベルメーター'} active={lv > 0} alert={lv === 3} />
    </group>
  );
};

const VibrationMotorRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simToggle = useLabStore((s) => s.simToggle);
  const discRef = useRef<THREE.Group>(null);
  const vibrating = active && simToggle;

  useFrame(({ clock }) => {
    if (!discRef.current) return;
    if (vibrating) {
      const t = clock.getElapsedTime() * 65;
      discRef.current.position.x = Math.sin(t) * 0.06;
      discRef.current.position.y = -2.78 + Math.cos(t * 1.3) * 0.05;
    } else {
      discRef.current.position.set(0, -2.78, 0.72);
    }
  });

  return (
    <group ref={discRef} position={[0, -2.78, 0.72]}>
      <mesh castShadow>
        <boxGeometry args={[1.6, 0.78, 0.14]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.02, 0.16]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.38, 0.16, 28]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.92} roughness={0.2} />
      </mesh>
      {vibrating && (
        <mesh position={[0, 0.02, 0.25]}>
          <ringGeometry args={[0.42, 0.5, 28]} />
          <meshBasicMaterial color="#F59E0B" transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      )}
      <LabelBadge pos={[0, 0.64, 0.16]} text={vibrating ? 'ブルブル振動中！' : 'コイン型 振動モーター'} active={vibrating} />
    </group>
  );
};

const DualServoRig: React.FC<{ active: boolean }> = ({ active }) => {
  const servoAngle = useLabStore((s) => s.servoAngle);
  const servoAngle2 = useLabStore((s) => s.servoAngle2);
  const servoAutoSweep = useLabStore((s) => s.servoAutoSweep);
  const [autoA, setAutoA] = useState(90);
  const [autoB, setAutoB] = useState(90);
  useFrame(({ clock }) => {
    if (!active || !servoAutoSweep) return;
    const t = clock.getElapsedTime();
    setAutoA(90 + Math.sin(t * 1.8) * 65);
    setAutoB(90 + Math.cos(t * 1.4) * 45);
  });
  return (
    <group>
      <Servo3D position={[-1.05, -2.8, 0.72]} targetDeg={active ? (servoAutoSweep ? autoA : servoAngle) : 90} active={active} label="左右サーボ (PAN)" scale={0.85} />
      <Servo3D position={[1.05, -2.8, 0.72]} targetDeg={active ? (servoAutoSweep ? autoB : servoAngle2) : 90} active={active} label="上下サーボ (TILT)" scale={0.85} />
    </group>
  );
};

const RgbLedRig: React.FC<{ active: boolean }> = ({ active }) => {
  const rgbState = useLabStore((s) => s.rgbState);
  const r = active && rgbState.r ? 255 : 0;
  const g = active && rgbState.g ? 255 : 0;
  const b = active && rgbState.b ? 255 : 0;
  const lit = r > 0 || g > 0 || b > 0;
  const hex = lit ? `rgb(${r}, ${g}, ${b})` : '#334155';
  const name = !active ? 'RGB LED (待機)' : !lit ? '消灯' : r && g && b ? '白（R+G+B）' : r && g ? 'きいろ（R+G）' : g && b ? '水色（G+B）' : r && b ? 'ピンク（R+B）' : r ? '赤（R）' : g ? '緑（G）' : '青（B）';

  return (
    <group position={[0, -2.76, 0.72]}>
      <mesh castShadow>
        <boxGeometry args={[2.8, 0.8, 0.14]} />
        <meshStandardMaterial color="#1A2230" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.08, 0.24]} castShadow>
        <sphereGeometry args={[0.36, 26, 20]} />
        <meshStandardMaterial color={hex} emissive={lit ? hex : '#000000'} emissiveIntensity={lit ? 2.4 : 0} roughness={0.22} />
      </mesh>
      {lit && <pointLight position={[0, 0.15, 0.65]} color={hex} intensity={3.8} distance={4.5} />}
      <LabelBadge pos={[0, 0.72, 0.2]} text={name} active={lit} />
    </group>
  );
};

const UltrasonicRig: React.FC<{ active: boolean }> = ({ active }) => {
  const distanceCm = useLabStore((s) => s.distanceCm);
  const blockRef = useRef<THREE.Mesh>(null);
  const waveRef = useRef<THREE.Mesh>(null);
  const tooClose = active && distanceCm < 20;

  useFrame(({ clock }) => {
    if (blockRef.current) {
      blockRef.current.position.z = THREE.MathUtils.lerp(blockRef.current.position.z, 0.55 + (distanceCm / 100) * 1.65, 0.2);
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
      <mesh castShadow>
        <boxGeometry args={[2.9, 0.92, 0.14]} />
        <meshStandardMaterial color="#1D4ED8" roughness={0.45} />
      </mesh>
      {[-0.78, 0.78].map((tx, idx) => (
        <group key={idx} position={[tx, 0.04, 0.22]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.36, 0.36, 0.36, 26]} />
            <meshStandardMaterial color="#D6DDE6" metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0, 0.185]}>
            <circleGeometry args={[0.29, 22]} />
            <meshStandardMaterial color="#1E293B" roughness={0.85} />
          </mesh>
        </group>
      ))}
      {active && (
        <mesh ref={waveRef} position={[0, 0.04, 0.4]}>
          <ringGeometry args={[0.25, 0.32, 22]} />
          <meshBasicMaterial color={tooClose ? '#FF4D4F' : '#38BDF8'} transparent opacity={0.7} side={THREE.DoubleSide} />
        </mesh>
      )}
      <mesh ref={blockRef} position={[0, 0.05, 1.25]} castShadow>
        <boxGeometry args={[0.72, 0.72, 0.16]} />
        <meshStandardMaterial color={tooClose ? '#EF4444' : '#F59E0B'} emissive={tooClose ? '#EF4444' : '#000000'} emissiveIntensity={tooClose ? 0.6 : 0} />
      </mesh>
      <LabelBadge pos={[0, 0.72, 0.2]} text={tooClose ? `接近警告！ ${distanceCm}cm` : active ? `距離：${distanceCm}cm` : '超音波距離センサー'} active={active && !tooClose} alert={tooClose} />
    </group>
  );
};

const SoilPumpRig: React.FC<{ active: boolean }> = ({ active }) => {
  const soilMoisture = useLabStore((s) => s.soilMoisture);
  const rotorRef = useRef<THREE.Group>(null);
  const pumpOn = active && soilMoisture < 35;

  useFrame((_, delta) => {
    if (rotorRef.current && pumpOn) rotorRef.current.rotation.z -= delta * 14;
  });

  const soilColor = useMemo(() => `#${new THREE.Color('#9C7248').lerp(new THREE.Color('#2E1F14'), soilMoisture / 100).getHexString()}`, [soilMoisture]);

  return (
    <group>
      <group position={[-1.15, -2.8, 0.72]}>
        <mesh position={[0, -0.1, 0.05]} castShadow>
          <boxGeometry args={[1.55, 0.56, 0.34]} />
          <meshStandardMaterial color={soilColor} roughness={0.92} />
        </mesh>
        <mesh position={[-0.2, 0, 0.14]}>
          <boxGeometry args={[0.14, 0.52, 0.05]} />
          <meshStandardMaterial color="#E5B94C" metalness={0.88} roughness={0.25} />
        </mesh>
        <mesh position={[0.2, 0, 0.14]}>
          <boxGeometry args={[0.14, 0.52, 0.05]} />
          <meshStandardMaterial color="#E5B94C" metalness={0.88} roughness={0.25} />
        </mesh>
        <LabelBadge pos={[0, 0.64, 0.15]} text={`土の水分 (${soilMoisture}%)`} />
      </group>
      <group position={[1.3, -2.8, 0.72]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.42, 0.42, 0.36, 24]} />
          <meshStandardMaterial color={pumpOn ? '#38BDF8' : '#334155'} transparent opacity={0.42} />
        </mesh>
        <group ref={rotorRef} position={[0, 0, 0.05]}>
          <mesh>
            <boxGeometry args={[0.62, 0.1, 0.12]} />
            <meshStandardMaterial color={pumpOn ? '#38BDF8' : '#94A3B8'} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <boxGeometry args={[0.62, 0.1, 0.12]} />
            <meshStandardMaterial color={pumpOn ? '#38BDF8' : '#94A3B8'} />
          </mesh>
        </group>
        <LabelBadge pos={[0, 0.68, 0.15]} text={pumpOn ? '乾燥検知：ポンプ回転中！' : '水やりポンプ (待機)'} active={pumpOn} />
      </group>
    </group>
  );
};

// ============================================================================
// 新規センサー＆IoTリグ群（M19, M20, M22, M23, M24, M25, M27, M28, M29, M30）
// ============================================================================

const TempAlarmRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const tempC = Math.round((simLevel / 100) * 45);
  const hot = active && tempC >= 30;
  return (
    <group>
      <group position={[-1.15, -2.8, 0.72]}>
        <mesh castShadow>
          <boxGeometry args={[1.55, 0.74, 0.14]} />
          <meshStandardMaterial color="#1E293B" roughness={0.5} />
        </mesh>
        {/* TMP36 半円柱 TO-92 パッケージ */}
        <mesh position={[0, 0.08, 0.22]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.28, 18, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#111827" roughness={0.4} />
        </mesh>
        {/* 温度インジケータバー */}
        <mesh position={[0, -0.18, 0.1]}>
          <boxGeometry args={[Math.max(0.12, (simLevel / 100) * 1.1), 0.1, 0.04]} />
          <meshStandardMaterial color={tempC >= 30 ? '#EF4444' : '#38BDF8'} emissive={tempC >= 30 ? '#EF4444' : '#0284C7'} emissiveIntensity={1.2} />
        </mesh>
        <LabelBadge pos={[0, 0.62, 0.14]} text={`TMP36 気温：${tempC}℃`} alert={hot} />
      </group>
      <LedModule3D position={[1.3, -2.8, 0.72]} color="#FF3B30" offColor="#4A1818" intensity={hot ? 1 : 0} label={hot ? '熱中症 警告！' : '警告LED (待機)'} alert={hot} />
    </group>
  );
};

const SoundSensorRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const loud = active && simLevel >= 60;
  return (
    <group>
      <group position={[-1.15, -2.8, 0.72]}>
        <mesh castShadow>
          <boxGeometry args={[1.55, 0.74, 0.14]} />
          <meshStandardMaterial color="#7F1D1D" roughness={0.5} />
        </mesh>
        {/* エレクトレットコンデンサマイク銀カプセル */}
        <mesh position={[-0.25, 0.04, 0.22]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.24, 22]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* 青い感度ボリュームポッド */}
        <mesh position={[0.32, 0.04, 0.16]}>
          <boxGeometry args={[0.34, 0.34, 0.18]} />
          <meshStandardMaterial color="#0284C7" roughness={0.4} />
        </mesh>
        <LabelBadge pos={[0, 0.62, 0.14]} text={`音センサー (${simLevel}%)`} active={loud} />
      </group>
      <LedModule3D position={[1.3, -2.8, 0.72]} color="#10B981" offColor="#064E3B" intensity={loud ? 1 : 0} label={loud ? '拍手検知：点灯！' : 'LED (待機)'} />
    </group>
  );
};

const PirLightRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simToggle = useLabStore((s) => s.simToggle);
  const detected = active && simToggle;
  return (
    <group>
      <group position={[-1.15, -2.8, 0.72]}>
        <mesh castShadow>
          <boxGeometry args={[1.55, 0.78, 0.14]} />
          <meshStandardMaterial color="#0F5132" roughness={0.55} />
        </mesh>
        {/* PIR 象徴の白い多面体フレネルレンズドーム */}
        <mesh position={[0, 0.04, 0.12]} castShadow>
          <icosahedronGeometry args={[0.38, 1]} />
          <meshStandardMaterial
            color="#F8FAFC"
            emissive={detected ? '#38BDF8' : '#000000'}
            emissiveIntensity={detected ? 0.6 : 0}
            roughness={0.35}
          />
        </mesh>
        <LabelBadge pos={[0, 0.66, 0.18]} text={detected ? '人を検知中！' : 'PIR 人感センサー'} active={detected} />
      </group>
      <LedModule3D position={[1.3, -2.8, 0.72]} color="#FACC15" offColor="#42330F" intensity={detected ? 1 : 0} label={detected ? '玄関ライト 点灯！' : '玄関ライト (消灯)'} />
    </group>
  );
};

const ReedDoorRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simLevel = useLabStore((s) => s.simLevel); // 0=密着(閉), 100=離れる(開)
  const magnetRef = useRef<THREE.Group>(null);
  const doorOpen = simLevel >= 40;
  const alarm = active && doorOpen;

  useFrame(() => {
    if (magnetRef.current) {
      magnetRef.current.position.y = THREE.MathUtils.lerp(magnetRef.current.position.y, -2.35 + (simLevel / 100) * 0.7, 0.2);
    }
  });

  return (
    <group>
      <group position={[-1.05, -2.85, 0.72]}>
        <mesh castShadow>
          <boxGeometry args={[1.45, 0.62, 0.14]} />
          <meshStandardMaterial color="#1E293B" roughness={0.5} />
        </mesh>
        {/* 透明ガラス管リードスイッチ */}
        <mesh position={[0, 0, 0.16]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.12, 0.12, 0.85, 16]} />
          <meshStandardMaterial color="#BAE6FD" transparent opacity={0.45} roughness={0.15} />
        </mesh>
        <mesh position={[0, 0, 0.16]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 0.75, 10]} />
          <meshStandardMaterial color="#E5B94C" metalness={0.9} roughness={0.2} />
        </mesh>
        <LabelBadge pos={[0, 0.64, 0.16]} text={doorOpen ? 'ドア開放（磁石なし）' : 'ドア閉（磁石密着）'} alert={alarm} />
      </group>
      {/* 動くN/S棒磁石 */}
      <group ref={magnetRef} position={[-1.05, -2.1, 0.92]}>
        <mesh position={[-0.22, 0, 0]} castShadow>
          <boxGeometry args={[0.44, 0.22, 0.16]} />
          <meshStandardMaterial color="#EF4444" roughness={0.35} />
        </mesh>
        <mesh position={[0.22, 0, 0]} castShadow>
          <boxGeometry args={[0.44, 0.22, 0.16]} />
          <meshStandardMaterial color="#3B82F6" roughness={0.35} />
        </mesh>
      </group>
      <Buzzer3D position={[1.25, -2.8, 0.72]} active={alarm} label={alarm ? '防犯警報 鳴動中！' : '防犯ブザー (待機)'} alert={alarm} />
    </group>
  );
};

const TouchLampRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simToggle = useLabStore((s) => s.simToggle);
  const setSimToggle = useLabStore((s) => s.setSimToggle);
  const lampOn = active && simToggle;
  return (
    <group>
      <group
        position={[-1.15, -2.8, 0.72]}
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
        <mesh castShadow>
          <boxGeometry args={[1.5, 0.78, 0.14]} />
          <meshStandardMaterial color="#991B1B" roughness={0.45} />
        </mesh>
        {/* TTP223 静電容量タッチリング */}
        <mesh position={[0, 0.04, 0.09]}>
          <ringGeometry args={[0.14, 0.28, 24]} />
          <meshStandardMaterial color={lampOn ? '#38BDF8' : '#E2E8F0'} emissive={lampOn ? '#38BDF8' : '#000000'} emissiveIntensity={lampOn ? 1.5 : 0} />
        </mesh>
        <LabelBadge pos={[0, 0.62, 0.14]} text={lampOn ? 'タッチ ON（押せるよ）' : 'TTP223 タッチパッド'} active={lampOn} />
      </group>
      <LedModule3D position={[1.3, -2.8, 0.72]} color="#FDE047" offColor="#3B3415" intensity={lampOn ? 1 : 0} label={lampOn ? '卓上ランプ 点灯！' : '卓上ランプ (OFF)'} />
    </group>
  );
};

const IrLineRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const onBlackLine = simLevel >= 35 && simLevel <= 65;
  const detected = active && onBlackLine;
  const sensorX = -1.15 + ((simLevel - 50) / 50) * 0.45;

  return (
    <group>
      {/* 白い床と中央の黒いビニールテープ */}
      <group position={[-1.15, -2.92, 0.74]}>
        <mesh>
          <boxGeometry args={[1.6, 0.62, 0.06]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0, 0.035]}>
          <boxGeometry args={[0.42, 0.62, 0.02]} />
          <meshStandardMaterial color="#0F172A" roughness={0.9} />
        </mesh>
      </group>
      {/* 移動するTCRT5000赤外線センサーヘッド */}
      <group position={[sensorX, -2.62, 0.92]}>
        <mesh castShadow>
          <boxGeometry args={[0.66, 0.36, 0.2]} />
          <meshStandardMaterial color="#1E3A8A" roughness={0.45} />
        </mesh>
        <mesh position={[-0.14, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.1, 14]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
        <mesh position={[0.14, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.1, 14]} />
          <meshStandardMaterial color="#93C5FD" transparent opacity={0.85} />
        </mesh>
        <LabelBadge pos={[0, 0.48, 0.1]} text={onBlackLine ? '黒ライン上！' : '白い床の上'} active={detected} />
      </group>
      <LedModule3D position={[1.3, -2.8, 0.72]} color="#10B981" offColor="#064E3B" intensity={detected ? 1 : 0} label={detected ? '黒線検知 LED点灯！' : '検知LED (待機)'} />
    </group>
  );
};

const RainServoRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const raining = simLevel >= 50;
  return (
    <group>
      <group position={[-1.35, -2.8, 0.72]}>
        <mesh castShadow>
          <boxGeometry args={[1.45, 0.76, 0.12]} />
          <meshStandardMaterial color="#1E293B" roughness={0.5} />
        </mesh>
        {/* くし形金メッキ雨滴パターン */}
        {[-0.45, -0.22, 0, 0.22, 0.45].map((x, idx) => (
          <mesh key={idx} position={[x, 0, 0.075]}>
            <boxGeometry args={[0.08, 0.56, 0.02]} />
            <meshStandardMaterial color="#E5B94C" metalness={0.9} roughness={0.22} />
          </mesh>
        ))}
        {/* 雨粒表示 */}
        {raining &&
          [-0.25, 0.15, 0.32].map((rx, i) => (
            <mesh key={i} position={[rx, (i - 1) * 0.15, 0.12]}>
              <sphereGeometry args={[0.08, 12, 12]} />
              <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={1.2} transparent opacity={0.85} />
            </mesh>
          ))}
        <LabelBadge pos={[0, 0.62, 0.14]} text={raining ? `雨を検知 (${simLevel}%)` : `晴れ (${simLevel}%)`} active={raining} />
      </group>
      <Servo3D
        position={[1.35, -2.8, 0.72]}
        targetDeg={active ? (raining ? 10 : 90) : 90}
        active={active}
        label={active && raining ? '雨検知：屋根クローズ！' : '自動屋根サーボ (開)'}
        armStyle="roof"
        scale={0.85}
      />
    </group>
  );
};

const TiltAlarmRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const tiltDeg = Math.round((simLevel / 100) * 90);
  const tipped = tiltDeg >= 45;
  const alarm = active && tipped;
  return (
    <group>
      <group position={[-1.7, -2.8, 0.72]} rotation={[0, 0, -(tiltDeg * Math.PI) / 180]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.72, 18]} />
          <meshStandardMaterial color="#D4AF37" metalness={0.88} roughness={0.25} />
        </mesh>
        <LabelBadge pos={[0, 0.58, 0.12]} text={`傾き ${tiltDeg}°`} alert={alarm} />
      </group>
      <Buzzer3D position={[0, -2.8, 0.72]} active={alarm} label={alarm ? '転倒ブザー！' : '警報ブザー'} alert={alarm} />
      <LedModule3D position={[1.7, -2.8, 0.72]} color="#FF3B30" offColor="#4A1818" intensity={alarm ? 1 : 0} label={alarm ? '転倒ランプ！' : '赤LED'} alert={alarm} />
    </group>
  );
};

const FireFanRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simLevel = useLabStore((s) => s.simLevel);
  const danger = simLevel >= 50;
  const fanOn = active && danger;
  return (
    <group>
      <group position={[-1.35, -2.8, 0.72]}>
        <mesh castShadow>
          <boxGeometry args={[1.45, 0.76, 0.14]} />
          <meshStandardMaterial color="#1E293B" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.2, 16]} />
          <meshStandardMaterial color="#0F172A" />
        </mesh>
        {danger && (
          <mesh position={[0, 0.12, 0.34]}>
            <coneGeometry args={[0.24, 0.56, 16]} />
            <meshStandardMaterial color="#F97316" emissive="#EF4444" emissiveIntensity={3} transparent opacity={0.85} />
          </mesh>
        )}
        <LabelBadge pos={[0, 0.64, 0.16]} text={danger ? `炎検知！(${simLevel}%)` : `安全 (${simLevel}%)`} alert={danger} />
      </group>
      <DcFan3D position={[1.35, -2.8, 0.72]} speed={fanOn ? 1 : 0} label={fanOn ? '換気ファン 全開回転！' : '換気ファン (待機)'} />
    </group>
  );
};

const RelayLampRig: React.FC<{ active: boolean }> = ({ active }) => {
  const simToggle = useLabStore((s) => s.simToggle);
  const relayOn = active && simToggle;
  return (
    <group>
      {/* Songle風 青色リレーモジュール */}
      <group position={[-0.95, -2.76, 0.72]}>
        <mesh castShadow>
          <boxGeometry args={[1.75, 0.85, 0.14]} />
          <meshStandardMaterial color="#1E293B" roughness={0.5} />
        </mesh>
        <mesh position={[-0.1, 0.02, 0.3]} castShadow>
          <boxGeometry args={[0.92, 0.66, 0.5]} />
          <meshStandardMaterial color="#0284C7" roughness={0.32} />
        </mesh>
        {/* 接点状態インジケーターLED */}
        <mesh position={[0.62, 0.18, 0.12]}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshStandardMaterial
            color={relayOn ? '#10B981' : '#334155'}
            emissive={relayOn ? '#10B981' : '#000000'}
            emissiveIntensity={relayOn ? 2.8 : 0}
          />
        </mesh>
        <LabelBadge pos={[0, 0.7, 0.25]} text={relayOn ? 'リレー接点 ON (カチッ!)' : '電磁リレー (OFF)'} active={relayOn} />
      </group>
      {/* 外部別電源・高輝度ワークライト */}
      <group position={[1.3, -2.74, 0.72]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.42, 0.5, 0.24, 24]} />
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <sphereGeometry args={[0.4, 24, 18]} />
          <meshStandardMaterial
            color={relayOn ? '#FEF9C3' : '#475569'}
            emissive={relayOn ? '#FDE047' : '#000000'}
            emissiveIntensity={relayOn ? 3.4 : 0}
          />
        </mesh>
        {relayOn && <pointLight position={[0, 0.35, 0.4]} color="#FEF08A" intensity={4.5} distance={5} />}
        <LabelBadge pos={[0, 0.84, 0.1]} text={relayOn ? '強力ライト 点灯中！' : '外部ワークライト'} active={relayOn} />
      </group>
    </group>
  );
};

// ============================================================================
// メイン統合 WorkbenchRig
// ============================================================================
export const WorkbenchRig: React.FC = () => {
  const activeMissionId = useLabStore((s) => s.activeMissionId);
  const wires = useLabStore((s) => s.wires);
  const pendingTerminalId = useLabStore((s) => s.pendingTerminalId);
  const isRunning = useLabStore((s) => s.isRunning);

  const servoAngle = useLabStore((s) => s.servoAngle);
  const servoAutoSweep = useLabStore((s) => s.servoAutoSweep);
  const ambientLight = useLabStore((s) => s.ambientLight);
  const extButtonPressed = useLabStore((s) => s.extButtonPressed);
  const potValue = useLabStore((s) => s.potValue);
  const simLevel = useLabStore((s) => s.simLevel);
  const simToggle = useLabStore((s) => s.simToggle);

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

  const diagnostic = useMemo<CircuitDiagnostic>(() => mission.validate(wires), [mission, wires]);
  const allTerminals = useMemo(() => [...MICROBIT_TERMINALS, ...mission.externalTerminals], [mission]);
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

  const energized = isRunning && diagnostic.canRun;
  const hasDanger = Boolean(diagnostic.shortCircuit || diagnostic.overcurrent);
  const kind = mission.rigKind;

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

      {/* 2. 全30ミッション別の3Dハードウェアモデル */}
      {kind === 'led-resistor' && <LedResistorRig lit={energized} overcurrent={Boolean(diagnostic.overcurrent)} />}
      {kind === 'traffic-light' && <TrafficLightRig active={energized} />}
      {kind === 'ext-button-led' && (
        <group>
          <PushButton3D position={[-1.05, -2.8, 0.72]} label="外部ボタン（押せるよ）" />
          <LedModule3D position={[1.28, -2.8, 0.72]} color="#10B981" offColor="#064E3B" intensity={energized && extButtonPressed ? 1 : 0} label={energized && extButtonPressed ? 'LED 点灯！' : '外部LED (待機)'} />
        </group>
      )}
      {kind === 'parallel-leds' && (
        <group>
          <LedModule3D position={[-1.22, -2.8, 0.72]} color="#FF3B30" offColor="#4A1818" intensity={energized ? 1 : 0} label={energized ? '赤LED 点灯！' : '左・赤LED'} />
          <LedModule3D position={[1.22, -2.8, 0.72]} color="#38BDF8" offColor="#1E3A5F" intensity={energized ? 1 : 0} label={energized ? '青LED 点灯！' : '右・青LED'} />
        </group>
      )}
      {kind === 'police-leds' && <PoliceLedsRig active={energized} />}
      {kind === 'buzzer' && <Buzzer3D position={[0, -2.8, 0.72]} active={energized} label={energized ? '圧電ブザー 稼働中♪' : '圧電ブザー'} />}
      {kind === 'doorbell-buzzer' && (
        <group>
          <PushButton3D position={[-1.05, -2.8, 0.72]} label="呼び出しボタン" />
          <Buzzer3D position={[1.25, -2.8, 0.72]} active={energized && extButtonPressed} label={energized && extButtonPressed ? 'ピンポーン♪' : 'チャイムブザー'} />
        </group>
      )}
      {kind === 'rgb-led' && <RgbLedRig active={energized} />}
      {kind === 'neopixel-strip' && <NeoPixelStripRig active={energized} />}
      {kind === 'led-bar-meter' && <LedBarMeterRig active={energized} />}
      {kind === 'servo' && <Servo3D position={[0, -2.8, 0.72]} targetDeg={energized ? (servoAutoSweep ? sweepDeg : servoAngle) : 90} active={energized} label={energized ? 'SG90 サーボ稼働中！' : 'SG90 サーボモーター'} />}
      {kind === 'servo-gate' && (
        <group>
          <Servo3D position={[-1.15, -2.8, 0.72]} targetDeg={energized ? (simToggle ? 0 : 90) : 90} active={energized} label={energized && simToggle ? '遮断機：閉鎖中' : '遮断機サーボ (開)'} armStyle="gate" scale={0.85} />
          <LedModule3D position={[1.3, -2.8, 0.72]} color="#FF3B30" offColor="#4A1818" intensity={energized && simToggle ? 1 : 0} label={energized && simToggle ? '警報ランプ 点滅！' : '踏切警報LED'} alert={energized && simToggle} />
        </group>
      )}
      {kind === 'dc-fan' && <DcFan3D position={[0, -2.8, 0.72]} speed={energized ? simLevel / 100 : 0} label={energized ? `DCファン 風量 ${simLevel}%` : 'ミニDC扇風機'} />}
      {kind === 'vibration-motor' && <VibrationMotorRig active={energized} />}
      {kind === 'dual-servo' && <DualServoRig active={energized} />}
      {kind === 'light-auto-led' && (
        <group>
          <group position={[-1.15, -2.82, 0.72]}>
            <mesh castShadow>
              <boxGeometry args={[1.65, 0.72, 0.14]} />
              <meshStandardMaterial color="#0F5132" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.08, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.23, 0.23, 0.12, 22]} />
              <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={(ambientLight / 100) * 1.4} />
            </mesh>
            <LabelBadge pos={[0, 0.6, 0.1]} text={`光センサー (${ambientLight}%)`} />
          </group>
          <LedModule3D position={[1.3, -2.82, 0.72]} color="#10B981" offColor="#064E3B" intensity={energized && ambientLight < 50 ? 1 : 0} label={energized && ambientLight < 50 ? '暗さ検知：自動点灯！' : 'LEDモジュール (待機)'} />
        </group>
      )}
      {kind === 'pot-dimmer' && (
        <group>
          <Potentiometer3D position={[-1.15, -2.8, 0.72]} value={potValue} label={`可変抵抗 (${potValue}%)`} />
          <LedModule3D position={[1.3, -2.8, 0.72]} color="#38BDF8" offColor="#1E3A5F" intensity={energized ? potValue / 100 : 0} label={energized ? `PWM調光：${potValue}%` : '調光LED (待機)'} />
        </group>
      )}
      {kind === 'pot-servo' && (
        <group>
          <Potentiometer3D position={[-1.35, -2.8, 0.72]} value={potValue} label={`操縦つまみ (${Math.round((potValue / 100) * 180)}°)`} />
          <Servo3D position={[1.35, -2.8, 0.72]} targetDeg={energized ? (potValue / 100) * 180 : 90} active={energized} label={energized ? `連動角度 ${Math.round((potValue / 100) * 180)}°` : '連動サーボ'} scale={0.85} />
        </group>
      )}
      {kind === 'temp-alarm' && <TempAlarmRig active={energized} />}
      {kind === 'sound-sensor-led' && <SoundSensorRig active={energized} />}
      {kind === 'ultrasonic' && <UltrasonicRig active={energized} />}
      {kind === 'pir-light' && <PirLightRig active={energized} />}
      {kind === 'reed-door' && <ReedDoorRig active={energized} />}
      {kind === 'touch-lamp' && <TouchLampRig active={energized} />}
      {kind === 'ir-line' && <IrLineRig active={energized} />}
      {kind === 'soil-pump' && <SoilPumpRig active={energized} />}
      {kind === 'rain-servo' && <RainServoRig active={energized} />}
      {kind === 'tilt-alarm' && <TiltAlarmRig active={energized} />}
      {kind === 'fire-fan' && <FireFanRig active={energized} />}
      {kind === 'relay-lamp' && <RelayLampRig active={energized} />}

      {/* 3. 全クリック可能端子 */}
      {allTerminals.map((node) => (
        <TerminalPinMesh
          key={node.id}
          node={node}
          isPending={pendingTerminalId === node.id}
          isConnected={connectedIds.has(node.id)}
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
            energized={energized}
            danger={hasDanger}
          />
        );
      })}
    </group>
  );
};
