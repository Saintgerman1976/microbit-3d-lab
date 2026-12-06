import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { ASSEMBLEABLE_PART_IDS, PARTS_BY_ID } from '../../data/parts';
import { useLabStore } from '../../store/useLabStore';
import { ProceduralPartModel } from './PartMesh';
import type { PartId } from '../../types/microbit';

/** トレイから基板のフットプリントへ放物線で飛んでいくアニメーション部品 */
const FlyingPartMesh: React.FC<{ partId: PartId; startedAt: number }> = ({
  partId,
  startedAt,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const completeFlyIn = useLabStore((s) => s.completeFlyIn);
  const finishedRef = useRef(false);

  const part = PARTS_BY_ID[partId];
  const startPos = part.trayPosition ?? [0, -3.25, 0.45];
  const endPos = part.position;
  const startRotX = part.side === 'front' ? -Math.PI / 2 : Math.PI / 2;
  const endRotX = 0;
  const endRotZ = part.rotationZ ?? 0;

  useFrame(() => {
    if (!groupRef.current || finishedRef.current) return;
    const duration = 640; // ms
    const raw = (performance.now() - startedAt) / duration;
    const t = Math.min(1, Math.max(0, raw));
    // easeOutCubic
    const ease = 1 - Math.pow(1 - t, 3);

    const x = THREE.MathUtils.lerp(startPos[0], endPos[0], ease);
    const y = THREE.MathUtils.lerp(startPos[1], endPos[1], ease) + Math.sin(t * Math.PI) * 0.75;
    const arcZ = part.side === 'front' ? 1.4 : -1.4;
    const z = THREE.MathUtils.lerp(startPos[2], endPos[2], ease) + Math.sin(t * Math.PI) * arcZ;

    groupRef.current.position.set(x, y, z);
    groupRef.current.rotation.set(
      THREE.MathUtils.lerp(startRotX, endRotX, ease),
      0,
      THREE.MathUtils.lerp(0, endRotZ, ease)
    );

    if (t >= 1) {
      finishedRef.current = true;
      completeFlyIn(partId);
    }
  });

  return (
    <group ref={groupRef} position={startPos} rotation={[startRotX, 0, 0]}>
      <ProceduralPartModel partId={partId} />
    </group>
  );
};

/** 基板上の未実装フットプリント強調表示 */
const BoardFootprintTarget: React.FC<{ partId: PartId; isPicked: boolean }> = ({
  partId,
  isPicked,
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const placePartOnBoard = useLabStore((s) => s.placePartOnBoard);
  const part = PARTS_BY_ID[partId];
  const zNudge = part.side === 'front' ? 0.025 : -0.025;

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const mat = meshRef.current.material as THREE.MeshBasicMaterial;
    if (isPicked) {
      mat.opacity = 0.45 + Math.sin(clock.getElapsedTime() * 6) * 0.3;
    } else {
      mat.opacity = 0.14;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    placePartOnBoard(partId);
  };

  return (
    <group
      position={[part.position[0], part.position[1], part.position[2] + zNudge]}
      rotation={[0, 0, part.rotationZ ?? 0]}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = isPicked ? 'pointer' : 'not-allowed';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* 光るターゲットパッド面 */}
      <mesh ref={meshRef}>
        <planeGeometry args={[part.footprintSize[0] + 0.1, part.footprintSize[1] + 0.1]} />
        <meshBasicMaterial
          color={isPicked ? '#00D084' : '#64748B'}
          transparent
          opacity={isPicked ? 0.55 : 0.14}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* 外周ワイヤー枠 */}
      <mesh>
        <boxGeometry args={[part.footprintSize[0] + 0.14, part.footprintSize[1] + 0.14, 0.04]} />
        <meshBasicMaterial
          color={isPicked ? '#FDE047' : '#475569'}
          wireframe
          transparent
          opacity={isPicked ? 0.95 : 0.35}
        />
      </mesh>

      {/* 選択中パーツの行き先バッジ */}
      {isPicked && (
        <Html
          position={[0, 0, part.side === 'front' ? 0.25 : -0.25]}
          center
          distanceFactor={8.5}
          zIndexRange={[10, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded-full bg-emerald-400 px-2.5 py-1 text-[11px] font-extrabold text-slate-950 shadow-lg ring-2 ring-amber-300 animate-bounce">
            ここにはんだ付け！
          </div>
        </Html>
      )}
    </group>
  );
};

/** トレイ上に並ぶ個別部品 */
const TraySlotItem: React.FC<{ partId: PartId; isPicked: boolean }> = ({ partId, isPicked }) => {
  const itemRef = useRef<THREE.Group>(null);
  const pickTrayPart = useLabStore((s) => s.pickTrayPart);
  const part = PARTS_BY_ID[partId];
  const basePos = part.trayPosition ?? [0, -3.25, 0.45];

  // トレイの上で部品が見やすい向きに寝かせる（表パーツは上向き、裏パーツは+Zを上に反転）
  const rotX = part.side === 'front' ? -Math.PI / 2 : Math.PI / 2;

  useFrame(({ clock }) => {
    if (!itemRef.current) return;
    const lift = isPicked ? 0.22 + Math.sin(clock.getElapsedTime() * 4.5) * 0.05 : 0.06;
    itemRef.current.position.y = THREE.MathUtils.lerp(
      itemRef.current.position.y,
      basePos[1] + lift,
      0.2
    );
  });

  const scale = part.id === 'led-matrix' ? 0.56 : 0.9;

  return (
    <group>
      {/* トレイ上の選択リング */}
      <mesh position={[basePos[0], basePos[1] - 0.03, basePos[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.38, 0.45, 28]} />
        <meshBasicMaterial
          color={isPicked ? '#00D084' : '#334155'}
          transparent
          opacity={isPicked ? 0.92 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 3D部品本体（クリックでピック） */}
      <group
        ref={itemRef}
        position={[basePos[0], basePos[1] + 0.06, basePos[2]]}
        rotation={[rotX, 0, 0]}
        scale={scale}
        onClick={(e) => {
          e.stopPropagation();
          pickTrayPart(partId);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <ProceduralPartModel partId={partId} isTrayPreview />
      </group>

      {/* 部品名ラベル */}
      <Html
        position={[basePos[0], basePos[1] - 0.16, basePos[2] + 0.34]}
        center
        distanceFactor={9.5}
        zIndexRange={[10, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div
          className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold border ${
            isPicked
              ? 'bg-emerald-400 text-slate-950 border-emerald-200 shadow'
              : 'bg-slate-900/90 text-slate-300 border-slate-700'
          }`}
        >
          {part.shortName}
        </div>
      </Html>
    </group>
  );
};

export const AssemblyTray: React.FC = () => {
  const installedParts = useLabStore((s) => s.installedParts);
  const pickedTrayPartId = useLabStore((s) => s.pickedTrayPartId);
  const flyingPart = useLabStore((s) => s.flyingPart);

  const uninstalledIds = ASSEMBLEABLE_PART_IDS.filter(
    (id) => !installedParts.includes(id) && flyingPart?.partId !== id
  );

  return (
    <group>
      {/* 基板上の未実装フットプリント強調表示 */}
      {uninstalledIds.map((id) => (
        <BoardFootprintTarget key={id} partId={id} isPicked={pickedTrayPartId === id} />
      ))}

      {/* 飛翔アニメーション中の部品 */}
      {flyingPart && (
        <FlyingPartMesh partId={flyingPart.partId} startedAt={flyingPart.startedAt} />
      )}

      {/* 静電気防止（ESD）3Dパーツトレイ本体 */}
      <group position={[0, -3.38, -0.05]}>
        {/* メインベース */}
        <mesh receiveShadow castShadow>
          <boxGeometry args={[6.1, 0.16, 2.25]} />
          <meshStandardMaterial color="#16202E" roughness={0.62} metalness={0.25} />
        </mesh>
        {/* マット内底面 */}
        <mesh position={[0, 0.082, 0]} receiveShadow>
          <boxGeometry args={[5.82, 0.012, 1.98]} />
          <meshStandardMaterial color="#0F1722" roughness={0.85} />
        </mesh>
        {/* トレイ周囲のエメラルドLEDライン */}
        <mesh position={[0, 0.088, 1.09]}>
          <boxGeometry args={[5.9, 0.022, 0.035]} />
          <meshStandardMaterial
            color="#00D084"
            emissive="#00D084"
            emissiveIntensity={1.1}
          />
        </mesh>
        {/* 前後区切りバー */}
        <mesh position={[0, 0.095, -0.04]}>
          <boxGeometry args={[5.76, 0.025, 0.04]} />
          <meshStandardMaterial color="#253449" roughness={0.5} />
        </mesh>
      </group>

      {/* トレイ上の未実装部品 */}
      {uninstalledIds.map((id) => (
        <TraySlotItem key={id} partId={id} isPicked={pickedTrayPartId === id} />
      ))}
    </group>
  );
};
