import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useLabStore } from '../../store/useLabStore';
import { MicrobitBoard } from './MicrobitBoard';
import { AssemblyTray } from './AssemblyTray';
import { WorkbenchRig } from './WorkbenchRig';
import { RobotArena } from './RobotArena';
import { WB_BOARD_POS } from '../workbenchLayout';

/** ウィンドウ拡大・縮小・ブラウザズーム時にWebGL解像度とアスペクト比を確実に同期する */
const ViewportResizeSync: React.FC<{
  containerRef: React.RefObject<HTMLDivElement>;
}> = ({ containerRef }) => {
  const { gl, camera, setSize } = useThree();

  useEffect(() => {
    const syncSize = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const w = Math.floor(rect.width);
      const h = Math.floor(rect.height);
      if (w > 0 && h > 0) {
        gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        setSize(w, h);
        if (camera instanceof THREE.PerspectiveCamera) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        }
      }
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    if (containerRef.current) {
      ro.observe(containerRef.current);
    }
    window.addEventListener('resize', syncSize);
    window.visualViewport?.addEventListener('resize', syncSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncSize);
      window.visualViewport?.removeEventListener('resize', syncSize);
    };
  }, [containerRef, gl, camera, setSize]);

  return null;
};

/** カメラ位置＆注視点をスムーズに補間するコントローラー（ユーザー操作時は即座に譲る） */
const CameraController: React.FC = () => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const cameraGoal = useLabStore((s) => s.cameraGoal);
  const autoRotate = useLabStore((s) => s.autoRotate);
  const clearCameraGoal = useLabStore((s) => s.clearCameraGoal);

  const targetPosVec = useRef(new THREE.Vector3());
  const targetLookVec = useRef(new THREE.Vector3());

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (cameraGoal) {
      targetPosVec.current.set(...cameraGoal.position);
      targetLookVec.current.set(...cameraGoal.target);

      const step = 1 - Math.exp(-6.5 * delta);
      camera.position.lerp(targetPosVec.current, step);
      controls.target.lerp(targetLookVec.current, step);
      controls.update();

      if (
        camera.position.distanceTo(targetPosVec.current) < 0.04 &&
        controls.target.distanceTo(targetLookVec.current) < 0.04
      ) {
        camera.position.copy(targetPosVec.current);
        controls.target.copy(targetLookVec.current);
        controls.update();
        clearCameraGoal();
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[0, -0.75, 0]}
      enableDamping
      dampingFactor={0.07}
      minDistance={2.6}
      maxDistance={82}
      autoRotate={autoRotate}
      autoRotateSpeed={1.6}
      onStart={() => {
        if (useLabStore.getState().cameraGoal) {
          clearCameraGoal();
        }
      }}
    />
  );
};

export const MicrobitScene: React.FC = () => {
  const mode = useLabStore((s) => s.mode);
  const cancelPendingTerminal = useLabStore((s) => s.cancelPendingTerminal);
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden select-none bg-[radial-gradient(ellipse_at_center,_#162231_0%,_#0D141D_58%,_#080C12_100%)]"
    >
      <Canvas
        shadows
        dpr={[1, 1.5]}
        resize={{ scroll: false, debounce: { scroll: 50, resize: 0 } }}
        style={{ width: '100%', height: '100%', display: 'block' }}
        camera={{ position: [1.8, 3.4, 11.4], fov: 42, near: 0.1, far: 260 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onPointerMissed={() => {
          if (useLabStore.getState().mode === 'workbench') {
            cancelPendingTerminal();
          }
        }}
      >
        <ViewportResizeSync containerRef={containerRef} />
        {/* スタジオ照明（外部HDRIに依存しない完全自己完結 Environment：frames=1 で初回のみベイク） */}
        <ambientLight intensity={0.48} />
        <hemisphereLight args={['#dceafe', '#1e293b', 0.58]} />
        <directionalLight
          position={[14, 24, 16]}
          intensity={1.55}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={1}
          shadow-camera-far={72}
          shadow-camera-left={-26}
          shadow-camera-right={26}
          shadow-camera-top={26}
          shadow-camera-bottom={-26}
        />
        <directionalLight position={[-7, 3, -8]} intensity={0.9} color="#bae6fd" />
        <pointLight position={[0, 5, -5]} intensity={0.7} color="#fef3c7" />

        <Environment frames={1} resolution={128}>
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#ffffff"
            scale={[10, 4, 1]}
            position={[0, 6, 6]}
            rotation={[Math.PI / 4, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.6}
            color="#e0f2fe"
            scale={[8, 4, 1]}
            position={[-6, 3, -6]}
            rotation={[0, Math.PI / 4, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.4}
            color="#fef3c7"
            scale={[8, 4, 1]}
            position={[6, 2, -5]}
            rotation={[0, -Math.PI / 4, 0]}
          />
          <Lightformer
            form="ring"
            intensity={0.9}
            color="#00d084"
            scale={[6, 6, 1]}
            position={[0, -5, 2]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        </Environment>

        {/* ロボットモードは実寸比 Tiny:bit Plus テストアリーナ、それ以外は micro:bit V2 本体 */}
        {mode === 'robot' ? (
          <RobotArena />
        ) : (
          <group position={mode === 'workbench' ? WB_BOARD_POS : [0, 0, 0]}>
            <MicrobitBoard />
          </group>
        )}

        {/* 分解・組み立てモード時の3Dトレイ＆フットプリント */}
        {mode === 'assembly' && <AssemblyTray />}

        {/* ワークベンチモード時の1:1実寸実験台・市販電子部品＆3D配線ケーブル */}
        {mode === 'workbench' && <WorkbenchRig />}

        {/* 柔らかい接地シャドウ（実験台テーブルを持たない Lesson/Quiz/Assembly のみ軽量ベイク） */}
        {mode !== 'workbench' && mode !== 'robot' && (
          <ContactShadows
            key={mode}
            frames={1}
            resolution={256}
            position={[0, mode === 'assembly' ? -4.1 : -2.65, 0]}
            opacity={0.42}
            scale={12}
            blur={2.2}
            far={6}
          />
        )}

        <CameraController />
      </Canvas>
    </div>
  );
};
