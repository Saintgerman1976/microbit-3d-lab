import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { MICROBIT_TERMINALS, WORKBENCH_MISSIONS } from '../../data/missions';
import { useLabStore } from '../../store/useLabStore';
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
      {/* 金属ワニ口クリップ接点ポスト */}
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

      {/* 外周ガイドリング */}
      <mesh ref={ringRef} position={[0, 0, 0.12]}>
        <ringGeometry args={[0.13, 0.18, 24]} />
        <meshBasicMaterial
          color={isPending ? '#00D084' : hovered ? '#38BDF8' : isConnected ? '#FACC15' : '#94A3B8'}
          transparent
          opacity={isPending || hovered ? 0.95 : 0.65}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 端子バッジ */}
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

/** 3D ジャンパーケーブル（TubeGeometry + CatmullRomCurve3 + 電流パルス粒子） */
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
    // ケーブル同士が重なりにくいようわずかに前方にたわませる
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
    const geo = new THREE.TubeGeometry(c, 36, 0.048, 12, false);
    return { curve: c, tubeGeo: geo };
  }, [fromPos, toPos, wireIndex]);

  useFrame(({ clock }) => {
    if (!energized) return;
    const t1 = (clock.getElapsedTime() * 0.85 + wireIndex * 0.2) % 1;
    const t2 = (t1 + 0.5) % 1;
    if (pulse1Ref.current) {
      curve.getPointAt(t1, pulse1Ref.current.position);
    }
    if (pulse2Ref.current) {
      curve.getPointAt(t2, pulse2Ref.current.position);
    }
  });

  const displayColor = danger ? '#FF3B30' : hovered ? '#FB7185' : wire.color;

  return (
    <group>
      {/* ケーブル本体（クリックで取り外し可能） */}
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

      {/* 両端の絶縁ブーツ＆ワニ口プラグ */}
      <mesh position={fromPos}>
        <sphereGeometry args={[0.085, 14, 14]} />
        <meshStandardMaterial color={displayColor} roughness={0.4} />
      </mesh>
      <mesh position={toPos}>
        <sphereGeometry args={[0.085, 14, 14]} />
        <meshStandardMaterial color={displayColor} roughness={0.4} />
      </mesh>

      {/* 通電中の電子・電流フロー粒子 */}
      {energized && !danger && (
        <>
          <mesh ref={pulse1Ref}>
            <sphereGeometry args={[0.082, 12, 12]} />
            <meshBasicMaterial color="#FEF08A" />
          </mesh>
          <mesh ref={pulse2Ref}>
            <sphereGeometry args={[0.082, 12, 12]} />
            <meshBasicMaterial color="#67E8F9" />
          </mesh>
        </>
      )}
    </group>
  );
};

/** ミッション1：220Ω抵抗 ＋ 5mm赤色LED */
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
      {/* ---- 220Ω 保護抵抗 (赤・赤・茶・金) ---- */}
      <group position={[-0.95, -2.92, 0.72]}>
        {/* 抵抗本体（ベージュ） */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.13, 0.13, 0.72, 20]} />
          <meshStandardMaterial color="#E6C99E" roughness={0.45} />
        </mesh>
        {/* 両端膨らみ */}
        <mesh position={[-0.32, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.15, 0.15, 0.12, 20]} />
          <meshStandardMaterial color="#DFBE8E" roughness={0.45} />
        </mesh>
        <mesh position={[0.32, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.15, 0.15, 0.12, 20]} />
          <meshStandardMaterial color="#DFBE8E" roughness={0.45} />
        </mesh>
        {/* カラーコード帯: 赤(2) 赤(2) 茶(×10) 金(±5%) = 220Ω */}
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
        {/* 左右の曲がった銅スズめっきリード足 */}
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

      {/* ---- 5mm 赤色LED（左=アノード長い足、右=カソード短い足） ---- */}
      <group position={[1.3, -2.76, 0.72]}>
        {/* LED 下部フランジ */}
        <mesh position={[0, -0.1, 0]}>
          <cylinderGeometry args={[0.25, 0.25, 0.07, 24]} />
          <meshStandardMaterial
            color={overcurrent ? '#FF6B00' : lit ? '#FF3B30' : '#7F1D1D'}
            emissive={overcurrent ? '#FF4500' : lit ? '#FF2A1F' : '#000000'}
            emissiveIntensity={overcurrent ? 3.5 : lit ? 2.4 : 0}
            transparent
            opacity={0.9}
            roughness={0.18}
          />
        </mesh>
        {/* LED 円筒ボディ */}
        <mesh position={[0, 0.12, 0]} castShadow>
          <cylinderGeometry args={[0.21, 0.21, 0.38, 24]} />
          <meshStandardMaterial
            color={overcurrent ? '#FF7A00' : lit ? '#FF4D4F' : '#991B1B'}
            emissive={overcurrent ? '#FF3B30' : lit ? '#FF2A1F' : '#000000'}
            emissiveIntensity={overcurrent ? 4.2 : lit ? 2.8 : 0}
            transparent
            opacity={0.86}
            roughness={0.15}
          />
        </mesh>
        {/* LED 丸ドーム先端 */}
        <mesh position={[0, 0.31, 0]}>
          <sphereGeometry args={[0.21, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial
            color={overcurrent ? '#FEF08A' : lit ? '#FF6B6B' : '#991B1B'}
            emissive={overcurrent ? '#FF4500' : lit ? '#FF3B30' : '#000000'}
            emissiveIntensity={overcurrent ? 4.5 : lit ? 3.2 : 0}
            transparent
            opacity={0.9}
            roughness={0.12}
          />
        </mesh>
        {/* 点灯ハロー＆ポイントライト */}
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
        {/* アノード（＋ 長い足）→ led-pos (x=0.95 -> local -0.35) */}
        <mesh position={[-0.1, -0.32, 0]}>
          <cylinderGeometry args={[0.024, 0.024, 0.42, 10]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[-0.225, -0.49, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.024, 0.024, 0.25, 10]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* カソード（− 短い足）→ led-neg (x=1.65 -> local +0.35) */}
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

/** ミッション2：SG90 マイクロサーボモーター（アーム可動） */
const ServoExternalRig: React.FC<{ active: boolean }> = ({ active }) => {
  const hornRef = useRef<THREE.Group>(null);
  const servoAngle = useLabStore((s) => s.servoAngle);
  const servoAutoSweep = useLabStore((s) => s.servoAutoSweep);

  useFrame(({ clock }) => {
    if (!hornRef.current) return;
    let targetDeg = 90;
    if (active) {
      targetDeg = servoAutoSweep
        ? 90 + Math.sin(clock.getElapsedTime() * 2.4) * 78
        : servoAngle;
    }
    const targetRad = ((targetDeg - 90) * Math.PI) / 180;
    hornRef.current.rotation.z = THREE.MathUtils.lerp(hornRef.current.rotation.z, targetRad, 0.16);
  });

  return (
    <group position={[0, -2.8, 0.72]}>
      {/* 半透明ブルーのサーボ本体 */}
      <mesh castShadow>
        <boxGeometry args={[1.3, 0.85, 0.62]} />
        <meshStandardMaterial
          color="#1D4ED8"
          roughness={0.28}
          metalness={0.12}
          transparent
          opacity={0.92}
        />
      </mesh>
      {/* 取付フランジ耳 */}
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[1.76, 0.14, 0.62]} />
        <meshStandardMaterial color="#2563EB" roughness={0.32} />
      </mesh>
      {/* ギア出力軸の円筒ボス */}
      <mesh position={[0.25, 0.08, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.26, 0.26, 0.16, 24]} />
        <meshStandardMaterial color="#1E40AF" roughness={0.3} />
      </mesh>
      {/* 白い回転サーボホーン（アーム） */}
      <group ref={hornRef} position={[0.25, 0.08, 0.45]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 0.1, 20]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.42, 0.02]} castShadow>
          <boxGeometry args={[0.16, 0.86, 0.06]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
        </mesh>
        {/* ネジ頭 */}
        <mesh position={[0, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.03, 12]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
      <Html position={[-0.35, 0.68, 0.2]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div
          className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold border ${
            active
              ? 'bg-emerald-400 text-slate-950 border-emerald-200'
              : 'bg-slate-800/90 text-slate-200 border-slate-600'
          }`}
        >
          {active ? 'SG90 サーボ稼働中！' : 'SG90 サーボモーター'}
        </div>
      </Html>
    </group>
  );
};

/** ミッション3：光センサーモジュール ＋ 自動点灯LEDモジュール */
const LightAutoLedExternalRig: React.FC<{ active: boolean }> = ({ active }) => {
  const ambientLight = useLabStore((s) => s.ambientLight);
  const autoLedOn = active && ambientLight < 50;

  return (
    <group>
      {/* ---- 左: 光センサーモジュール ---- */}
      <group position={[-1.15, -2.82, 0.72]}>
        {/* グリーンミニ基板 */}
        <mesh castShadow>
          <boxGeometry args={[1.65, 0.72, 0.14]} />
          <meshStandardMaterial color="#0F5132" roughness={0.55} />
        </mesh>
        {/* CdS 光センサーセル */}
        <mesh position={[0, 0.08, 0.11]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.23, 0.23, 0.1, 24]} />
          <meshStandardMaterial color="#D97706" roughness={0.25} />
        </mesh>
        {/* セル表面のジグザグ電極 */}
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

      {/* ---- 右: 抵抗内蔵 自動ライトLEDモジュール ---- */}
      <group position={[1.3, -2.82, 0.72]}>
        <mesh castShadow>
          <boxGeometry args={[1.15, 0.72, 0.14]} />
          <meshStandardMaterial color="#1E293B" roughness={0.55} />
        </mesh>
        {/* 抵抗内蔵チップ */}
        <mesh position={[-0.28, 0, 0.1]}>
          <boxGeometry args={[0.2, 0.1, 0.06]} />
          <meshStandardMaterial color="#0F172A" />
        </mesh>
        {/* エメラルド/ウォームLEDドーム */}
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
              <meshBasicMaterial
                color="#10B981"
                transparent
                opacity={0.34}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <pointLight position={[0.14, 0.1, 0.5]} color="#10B981" intensity={3.2} distance={3.8} />
          </>
        )}
        <Html position={[0, 0.6, 0.1]} center distanceFactor={9.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold border ${
              autoLedOn
                ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                : 'bg-slate-800/90 text-slate-300 border-slate-600'
            }`}
          >
            {autoLedOn ? '暗さを検知：自動点灯！' : 'LEDモジュール (待機)'}
          </div>
        </Html>
      </group>
    </group>
  );
};

/** ミッション4：外部パッシブ圧電ブザー */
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
      {/* 黒い円筒型ブザー筐体 */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.52, 0.52, 0.44, 32]} />
        <meshStandardMaterial color="#181C24" roughness={0.42} metalness={0.12} />
      </mesh>
      {/* 中央の音出し穴 */}
      <mesh position={[0, 0, 0.225]}>
        <circleGeometry args={[0.14, 24]} />
        <meshStandardMaterial color="#05070A" roughness={0.9} />
      </mesh>
      {/* 金色圧電プレートが奥に見える */}
      <mesh position={[0, 0, 0.221]}>
        <ringGeometry args={[0.14, 0.24, 24]} />
        <meshStandardMaterial color="#E5B94C" metalness={0.85} roughness={0.3} />
      </mesh>
      {/* 音波リングエフェクト */}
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
          {active ? '圧電ブザー メロディ再生中♪' : '圧電ブザー'}
        </div>
      </Html>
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
      {/* 1. ワークベンチ用プロシージャル ブレッドボード台座 */}
      <group position={[0, -3.1, 0.56]}>
        {/* クリームホワイトのブレッドボード本体 */}
        <mesh receiveShadow castShadow>
          <boxGeometry args={[5.4, 1.38, 0.24]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.62} />
        </mesh>
        {/* ダークアルミ製の実験ベースプレート */}
        <mesh position={[0, -0.04, -0.14]} receiveShadow>
          <boxGeometry args={[5.76, 1.62, 0.1]} />
          <meshStandardMaterial color="#182230" roughness={0.5} metalness={0.35} />
        </mesh>
        {/* ブレッドボードの赤(+)/青(-)電源レールライン */}
        <mesh position={[0, 0.55, 0.125]}>
          <boxGeometry args={[5.0, 0.032, 0.01]} />
          <meshBasicMaterial color="#EF4444" />
        </mesh>
        <mesh position={[0, -0.55, 0.125]}>
          <boxGeometry args={[5.0, 0.032, 0.01]} />
          <meshBasicMaterial color="#3B82F6" />
        </mesh>
        {/* 中央ディバイダー溝 */}
        <mesh position={[0, 0, 0.122]}>
          <boxGeometry args={[5.05, 0.07, 0.015]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.8} />
        </mesh>
      </group>

      {/* 2. ミッション別の外部パーツ3Dモデル */}
      {mission.rigKind === 'led-resistor' && (
        <LedResistorExternalRig lit={circuitEnergized} overcurrent={Boolean(diagnostic.overcurrent)} />
      )}
      {mission.rigKind === 'servo' && <ServoExternalRig active={circuitEnergized} />}
      {mission.rigKind === 'light-auto-led' && <LightAutoLedExternalRig active={circuitEnergized} />}
      {mission.rigKind === 'buzzer' && <BuzzerExternalRig active={circuitEnergized} />}

      {/* 3. 全クリック可能端子（micro:bit 5端子 + 外部パーツ端子） */}
      {allTerminals.map((node) => (
        <TerminalPinMesh
          key={node.id}
          node={node}
          isPending={pendingTerminalId === node.id}
          isConnected={connectedTerminalIds.has(node.id)}
        />
      ))}

      {/* 4. 3Dジャンパーケーブル（TubeGeometry） */}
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
