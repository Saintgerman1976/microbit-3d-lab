import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { SolderBurst } from '../../types/microbit';
import { useLabStore } from '../../store/useLabStore';

interface SparkSpec {
  dir: THREE.Vector3;
  speed: number;
  size: number;
  color: string;
}

const SingleSolderBurst: React.FC<{ burst: SolderBurst }> = ({ burst }) => {
  const ringRef = useRef<THREE.Mesh>(null);
  const flashRef = useRef<THREE.Mesh>(null);
  const sparksRef = useRef<THREE.Group>(null);

  const normalZ = burst.side === 'front' ? 1 : -1;

  const sparks = useMemo<SparkSpec[]>(() => {
    const arr: SparkSpec[] = [];
    const palette = ['#F8FAFC', '#FDE047', '#F59E0B', '#38BDF8', '#00D084'];
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2 + (i % 3) * 0.25;
      const radial = 0.45 + ((i * 19) % 10) * 0.08;
      const zBoost = 0.55 + ((i * 7) % 10) * 0.07;
      arr.push({
        dir: new THREE.Vector3(Math.cos(angle) * radial, Math.sin(angle) * radial, normalZ * zBoost),
        speed: 1.4 + ((i * 13) % 8) * 0.22,
        size: 0.028 + (i % 3) * 0.012,
        color: palette[i % palette.length],
      });
    }
    return arr;
  }, [normalZ]);

  useFrame(() => {
    const elapsed = (performance.now() - burst.createdAt) / 1000;
    const t = Math.min(1, elapsed / 1.15);

    // 溶融はんだの光沢リング拡大
    if (ringRef.current) {
      const s = 0.35 + t * 1.45;
      ringRef.current.scale.set(s, s, 1);
      (ringRef.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - t) * 0.9);
    }

    // はんだ接合部の白いフラッシュ
    if (flashRef.current) {
      const flashT = Math.min(1, elapsed / 0.32);
      const scale = 0.2 + flashT * 0.7;
      flashRef.current.scale.setScalar(scale);
      (flashRef.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - flashT) * 0.85);
    }

    // 火花パーティクルの物理移動
    if (sparksRef.current) {
      sparksRef.current.children.forEach((child, idx) => {
        const sp = sparks[idx];
        if (!sp) return;
        const mesh = child as THREE.Mesh;
        const d = t * sp.speed * (1 - t * 0.38);
        mesh.position.set(
          sp.dir.x * d,
          sp.dir.y * d - t * t * 0.32,
          sp.dir.z * d
        );
        const scale = Math.max(0.01, (1 - t) * 1.15);
        mesh.scale.setScalar(scale);
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, 1 - t * 1.05);
      });
    }
  });

  return (
    <group position={[burst.position[0], burst.position[1], burst.position[2] + normalZ * 0.06]}>
      {/* 溶融銀＋光の輪 */}
      <mesh ref={ringRef} rotation={[0, 0, 0]}>
        <ringGeometry args={[0.32, 0.44, 32]} />
        <meshBasicMaterial
          color="#FDE047"
          transparent
          opacity={0.85}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* 接合点フラッシュ */}
      <mesh ref={flashRef}>
        <sphereGeometry args={[0.32, 16, 16]} />
        <meshBasicMaterial
          color="#E0F2FE"
          transparent
          opacity={0.8}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* 火花パーティクル群 */}
      <group ref={sparksRef}>
        {sparks.map((sp, i) => (
          <mesh key={i}>
            <sphereGeometry args={[sp.size, 8, 8]} />
            <meshBasicMaterial
              color={sp.color}
              transparent
              opacity={1}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
};

export const SolderEffect: React.FC = () => {
  const solderBursts = useLabStore((s) => s.solderBursts);
  const pruneSolderBursts = useLabStore((s) => s.pruneSolderBursts);

  useFrame(() => {
    if (solderBursts.length > 0) {
      pruneSolderBursts(performance.now());
    }
  });

  return (
    <group>
      {solderBursts.map((burst) => (
        <SingleSolderBurst key={burst.id} burst={burst} />
      ))}
    </group>
  );
};
