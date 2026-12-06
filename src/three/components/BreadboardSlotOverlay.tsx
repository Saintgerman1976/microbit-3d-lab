import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { bbSurface, PARTS_TRAY_POS } from '../workbenchLayout';
import type { BreadboardPartSlot } from '../../data/breadboardSlots';
import { useLabStore } from '../../store/useLabStore';

/**
 * パーツをブレッドボードへ挿し込む瞬間の垂直スナップ下降アニメーションラッパー
 */
export const SlotAnimatedMount: React.FC<{
  inserted: boolean;
  children: React.ReactNode;
}> = ({ inserted, children }) => {
  const groupRef = useRef<THREE.Group>(null);
  const progressRef = useRef(0);

  useFrame((_, rawDelta) => {
    if (!inserted || !groupRef.current) return;
    if (progressRef.current < 1) {
      progressRef.current = Math.min(1, progressRef.current + Math.min(0.05, rawDelta) * 4.2);
      const easeOut = 1 - Math.pow(1 - progressRef.current, 3);
      groupRef.current.position.y = (1 - easeOut) * 1.55;
    } else if (groupRef.current.position.y !== 0) {
      groupRef.current.position.y = 0;
    }
  });

  if (!inserted) {
    progressRef.current = 0;
    return null;
  }

  return (
    <group ref={groupRef} position={[0, 1.55, 0]}>
      {children}
    </group>
  );
};

/**
 * 未挿入パーツのための：
 * 1) ブレッドボード上の光る挿入ガイド枠＋上下に弾む下向き矢印（クリックで即挿入）
 * 2) 左手前 ESD パーツトレイ上で待機する3Dパーツチップ（こちらもクリックで即挿入）
 */
export const UninsertedSlotGuide: React.FC<{
  slot: BreadboardPartSlot;
  index: number;
}> = ({ slot, index }) => {
  const insertBreadboardSlot = useLabStore((s) => s.insertBreadboardSlot);
  const [hovered, setHovered] = useState(false);
  const arrowRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (arrowRef.current) {
      arrowRef.current.position.y = 0.85 + Math.sin(t * 4.5 + index) * 0.18;
    }
    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = hovered ? 0.65 : 0.25 + Math.sin(t * 4 + index) * 0.14;
    }
  });

  const targetPos = bbSurface(slot.bbPos[0], slot.bbPos[1]);
  const trayPos: [number, number, number] = [
    PARTS_TRAY_POS[0] + slot.trayOffset[0],
    PARTS_TRAY_POS[1] + 0.28,
    PARTS_TRAY_POS[2] + slot.trayOffset[1],
  ];

  const handleInsert = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    document.body.style.cursor = 'auto';
    insertBreadboardSlot(slot.slotId);
  };

  return (
    <group>
      {/* 1. ブレッドボード上の光る挿入ターゲット枠 */}
      <group
        position={targetPos}
        onClick={handleInsert}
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
        {/* 半透明グロー挿入パッド */}
        <mesh ref={ringRef} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[slot.footprint[0], slot.footprint[1]]} />
          <meshBasicMaterial color={hovered ? '#38BDF8' : '#00D084'} transparent opacity={0.34} side={THREE.DoubleSide} />
        </mesh>
        {/* ワイヤーフレーム枠 */}
        <mesh position={[0, 0.14, 0]}>
          <boxGeometry args={[slot.footprint[0], 0.24, slot.footprint[1]]} />
          <meshBasicMaterial color={hovered ? '#38BDF8' : '#00D084'} wireframe transparent opacity={0.85} />
        </mesh>
        {/* 弾む下向き3D矢印 */}
        <group ref={arrowRef} position={[0, 0.85, 0]}>
          <mesh position={[0, 0.26, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.42, 12]} />
            <meshStandardMaterial color={hovered ? '#38BDF8' : '#00D084'} emissive={hovered ? '#38BDF8' : '#00D084'} emissiveIntensity={1.1} />
          </mesh>
          <mesh position={[0, -0.04, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.2, 0.34, 14]} />
            <meshStandardMaterial color={hovered ? '#38BDF8' : '#00D084'} emissive={hovered ? '#38BDF8' : '#00D084'} emissiveIntensity={1.2} />
          </mesh>
        </group>
        <Html position={[0, 1.55, 0]} center distanceFactor={10.5} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className={`whitespace-nowrap rounded-lg px-2 py-0.5 text-[10px] font-extrabold border shadow-lg ${
              hovered
                ? 'bg-sky-400 text-slate-950 border-white scale-105'
                : 'bg-emerald-500/95 text-slate-950 border-emerald-200'
            }`}
          >
            ↓ クリックして挿す：{slot.shortName}
          </div>
        </Html>
      </group>

      {/* 2. 左手前 ESD パーツトレイ上の待機パーツパッケージ（ここをクリックしても挿せる！） */}
      <group
        position={trayPos}
        onClick={handleInsert}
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
        <mesh position={[0, 0.18, 0]} castShadow>
          <boxGeometry args={[1.15, 0.32, 0.78]} />
          <meshStandardMaterial
            color={slot.accentColor}
            emissive={hovered ? slot.accentColor : '#000000'}
            emissiveIntensity={hovered ? 0.65 : 0.12}
            roughness={0.38}
            metalness={0.15}
          />
        </mesh>
        {/* 金属リード足（2本） */}
        {[-0.28, 0.28].map((lx, i) => (
          <mesh key={i} position={[lx, 0.04, 0.44]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.028, 0.028, 0.36, 8]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
          </mesh>
        ))}
        <Html position={[0, 0.68, 0]} center distanceFactor={11} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded bg-slate-900/92 border border-slate-600 px-1.5 py-0.5 text-[9px] font-bold text-slate-200 shadow">
            {slot.shortName}
          </div>
        </Html>
      </group>
    </group>
  );
};
