import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useLabStore } from '../../store/useLabStore';

/** 3D上に浮かぶ見やすいバッジ（Header/Modalの下に収まる zIndexRange=[10,0] 厳守） */
export const LabelBadge: React.FC<{
  pos: [number, number, number];
  text: string;
  active?: boolean;
  alert?: boolean;
}> = ({ pos, text, active, alert }) => (
  <Html position={pos} center distanceFactor={11} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
    <div
      className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-extrabold border shadow ${
        alert
          ? 'bg-rose-500 text-white border-amber-300 animate-pulse'
          : active
            ? 'bg-emerald-400 text-slate-950 border-emerald-200'
            : 'bg-slate-900/90 text-slate-100 border-slate-600'
      }`}
    >
      {text}
    </div>
  </Html>
);

/** 実寸 1/4W カーボン抵抗 220Ω（秋月電子 RD25S: φ2.3×6.5mm + フォーミング済みリード足） */
export const AxialResistor3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  label?: string;
}> = ({ position, rotationY = 0, label }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* 両端のスズメッキリード線（ブレッドボード穴へ垂直挿入） */}
    <mesh position={[-0.68, 0.24, 0]}>
      <cylinderGeometry args={[0.028, 0.028, 0.52, 8]} />
      <meshStandardMaterial color="#CBD5E1" metalness={0.92} roughness={0.2} />
    </mesh>
    <mesh position={[0.68, 0.24, 0]}>
      <cylinderGeometry args={[0.028, 0.028, 0.52, 8]} />
      <meshStandardMaterial color="#CBD5E1" metalness={0.92} roughness={0.2} />
    </mesh>
    <mesh position={[0, 0.48, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.028, 0.028, 1.38, 8]} />
      <meshStandardMaterial color="#CBD5E1" metalness={0.92} roughness={0.2} />
    </mesh>
    {/* ベージュ色の抵抗本体（φ2.3mm × 6.5mm → r=0.125, len=0.68） */}
    <mesh position={[0, 0.48, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.125, 0.125, 0.68, 18]} />
      <meshStandardMaterial color="#E6C99E" roughness={0.45} />
    </mesh>
    {/* 220Ω カラーコード帯（赤・赤・茶・金） */}
    {[
      { x: -0.2, color: '#DC2626' },
      { x: -0.07, color: '#DC2626' },
      { x: 0.06, color: '#78350F' },
      { x: 0.21, color: '#EAB308' },
    ].map((b, i) => (
      <mesh key={i} position={[b.x, 0.48, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.13, 0.13, 0.06, 18]} />
        <meshStandardMaterial color={b.color} roughness={0.35} />
      </mesh>
    ))}
    {label && <LabelBadge pos={[0, 0.95, 0]} text={label} />}
  </group>
);

/** 実寸 5mm 砲弾型 LED（OptoSupply OSR5JA5E34B 等: φ5mm × 8.6mm + ブレッドボード挿入リード足） */
export const BulletLed3D: React.FC<{
  position: [number, number, number];
  color: string;
  offColor?: string;
  intensity: number; // 0..1
  label?: string;
  alert?: boolean;
  withResistor?: boolean;
  scale?: number;
}> = ({
  position,
  color,
  offColor = '#475569',
  intensity,
  label,
  alert,
  withResistor = false,
  scale = 1,
}) => {
  const glowRef = useRef<THREE.Mesh>(null);
  const lit = intensity > 0.04;

  useFrame(({ clock }) => {
    if (!glowRef.current || (!lit && !alert)) return;
    const t = clock.getElapsedTime();
    glowRef.current.scale.setScalar(
      alert ? 0.8 + Math.abs(Math.sin(t * 20)) * 0.95 : 0.95 + Math.sin(t * 4.5) * 0.14
    );
  });

  return (
    <group position={position} scale={scale}>
      {/* オプション：LEDモジュール保護抵抗をすぐ横に直列配置 */}
      {withResistor && <AxialResistor3D position={[-0.95, 0, 0]} />}
      {/* アノード(+)・カソード(-) 金属足 */}
      <mesh position={[-0.12, 0.36, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.72, 8]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0.12, 0.36, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.72, 8]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
      </mesh>
      {/* 5mm LED つば（フランジ φ5.8mm） */}
      <mesh position={[0, 0.74, 0]} castShadow>
        <cylinderGeometry args={[0.29, 0.29, 0.1, 22]} />
        <meshStandardMaterial
          color={alert ? '#FF7A00' : lit ? color : offColor}
          emissive={alert ? '#FF4500' : lit ? color : '#000000'}
          emissiveIntensity={alert ? 3.5 : intensity * 2.2}
          transparent
          opacity={0.9}
        />
      </mesh>
      {/* 5mm LED 円筒胴体（φ5.0mm × 5.5mm） */}
      <mesh position={[0, 1.04, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.25, 0.56, 22]} />
        <meshStandardMaterial
          color={alert ? '#FF7A00' : lit ? color : offColor}
          emissive={alert ? '#FF3B30' : lit ? color : '#000000'}
          emissiveIntensity={alert ? 4.4 : intensity * 3.0}
          transparent
          opacity={0.88}
          roughness={0.18}
        />
      </mesh>
      {/* 砲弾型トップ半球ドーム */}
      <mesh position={[0, 1.32, 0]}>
        <sphereGeometry args={[0.25, 22, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color={alert ? '#FEF08A' : lit ? '#FFFFFF' : offColor}
          emissive={alert ? '#FF4500' : lit ? color : '#000000'}
          emissiveIntensity={alert ? 4.8 : intensity * 3.6}
          roughness={0.15}
        />
      </mesh>
      {/* 発光ハロー＆ワークベンチへのリアル照り返し */}
      {(lit || alert) && (
        <>
          <mesh ref={glowRef} position={[0, 1.18, 0]}>
            <sphereGeometry args={[0.62, 18, 18]} />
            <meshBasicMaterial
              color={alert ? '#FF6B00' : color}
              transparent
              opacity={alert ? 0.42 : 0.14 + intensity * 0.28}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <pointLight
            position={[0, 1.45, 0]}
            color={alert ? '#FF6B00' : color}
            intensity={alert ? 4.8 : intensity * 3.2}
            distance={4.8}
          />
        </>
      )}
      {label && <LabelBadge pos={[0, 2.0, 0]} text={label} active={lit && !alert} alert={alert} />}
    </group>
  );
};

/** 実寸 オムロン B3F-4055 12mm大型タクトスイッチ（12×12×12mm = 1.2×1.2×1.2cm） */
export const TactSwitch12mm3D: React.FC<{
  position: [number, number, number];
  label: string;
  capColor?: string;
}> = ({ position, label, capColor = '#FACC15' }) => {
  const pressed = useLabStore((s) => s.extButtonPressed);
  const setPressed = useLabStore((s) => s.setExtButtonPressed);
  const capRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (!capRef.current) return;
    capRef.current.position.y = THREE.MathUtils.lerp(capRef.current.position.y, pressed ? 0.68 : 0.96, 0.35);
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
      {/* スイッチベース筐体（12×12×5mm） */}
      <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.2, 0.52, 1.2]} />
        <meshStandardMaterial color="#181F2A" roughness={0.45} />
      </mesh>
      {/* 4隅のカシメ金属ピン */}
      {[
        [-0.45, -0.45],
        [0.45, -0.45],
        [-0.45, 0.45],
        [0.45, 0.45],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 0.54, pz]}>
          <cylinderGeometry args={[0.07, 0.07, 0.06, 10]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}
      {/* カチッと押し込める大型キートップ（φ11mm） */}
      <mesh ref={capRef} position={[0, 0.96, 0]} castShadow>
        <cylinderGeometry args={[0.52, 0.56, 0.5, 24]} />
        <meshStandardMaterial
          color={pressed ? '#38BDF8' : capColor}
          emissive={pressed ? '#38BDF8' : '#000000'}
          emissiveIntensity={pressed ? 0.9 : 0}
          roughness={0.28}
        />
      </mesh>
      <LabelBadge pos={[0, 1.75, 0]} text={pressed ? 'スイッチ ON！' : label} active={pressed} />
    </group>
  );
};

/** 実寸 村田製作所 PKM13EPYH4000 / φ23mm 圧電スピーカー（振動＋上昇する3D音波リング） */
export const PiezoBuzzer3D: React.FC<{
  position: [number, number, number];
  active: boolean;
  label: string;
  alert?: boolean;
}> = ({ position, active, label, alert }) => {
  const bodyRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (bodyRef.current) {
      bodyRef.current.position.y = active ? Math.sin(t * 75) * 0.025 : 0;
    }
    const rings = [ring1Ref.current, ring2Ref.current, ring3Ref.current];
    rings.forEach((r, idx) => {
      if (!r || !active) return;
      const phase = (t * 1.85 + idx / 3) % 1;
      r.position.y = 1.05 + phase * 1.9;
      r.scale.setScalar(0.55 + phase * 1.85);
      (r.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.85;
    });
  });

  return (
    <group position={position}>
      <group ref={bodyRef}>
        {/* 黒色円筒ケース（φ23mm × 9.5mm → r=1.05, h=0.95） */}
        <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.05, 1.05, 0.95, 28]} />
          <meshStandardMaterial color="#151922" roughness={0.4} metalness={0.12} />
        </mesh>
        {/* 上面放音穴と真鍮圧電振動板 */}
        <mesh position={[0, 0.96, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.28, 22]} />
          <meshStandardMaterial color="#05070A" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.958, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.28, 0.44, 22]} />
          <meshStandardMaterial color="#E5B94C" metalness={0.9} roughness={0.25} />
        </mesh>
        {/* 「＋」極性マーク */}
        <mesh position={[-0.62, 0.96, 0]}>
          <boxGeometry args={[0.22, 0.01, 0.05]} />
          <meshBasicMaterial color="#F8FAFC" />
        </mesh>
        <mesh position={[-0.62, 0.96, 0]}>
          <boxGeometry args={[0.05, 0.01, 0.22]} />
          <meshBasicMaterial color="#F8FAFC" />
        </mesh>
      </group>

      {/* 上空へ広がる立体3D音波リング */}
      {active && (
        <group>
          {[ring1Ref, ring2Ref, ring3Ref].map((ref, idx) => (
            <mesh key={idx} ref={ref} position={[0, 1.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.58, 0.72, 28]} />
              <meshBasicMaterial
                color={alert ? '#FF4D4F' : idx % 2 === 0 ? '#F59E0B' : '#38BDF8'}
                transparent
                opacity={0.8}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
        </group>
      )}
      <LabelBadge pos={[0, 2.2, 0]} text={label} active={active && !alert} alert={alert} />
    </group>
  );
};

/** 実寸 TowerPro SG90 マイクロサーボモーター（22.5×11.8×22.7mm・取付耳32.2mm） */
export const Sg90Servo3D: React.FC<{
  position: [number, number, number];
  targetDeg: number;
  active: boolean;
  label?: string;
  armStyle?: 'flag' | 'gate' | 'roof' | 'none';
  showProtractor?: boolean;
  rotationY?: number;
}> = ({
  position,
  targetDeg,
  active,
  label,
  armStyle = 'flag',
  showProtractor = false,
  rotationY = 0,
}) => {
  const hornRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!hornRef.current) return;
    const rad = ((targetDeg - 90) * Math.PI) / 180;
    if (armStyle === 'gate' || armStyle === 'roof') {
      // 垂直軸ではなく前面回転（遮断機・屋根の上下開閉）
      hornRef.current.rotation.z = THREE.MathUtils.lerp(hornRef.current.rotation.z, rad, 0.16);
    } else {
      // 水平パン回転（分度器フラグがダイナミックに回る！）
      hornRef.current.rotation.y = THREE.MathUtils.lerp(hornRef.current.rotation.y, -rad, 0.16);
    }
  });

  const horizontalMount = armStyle === 'gate' || armStyle === 'roof';

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* 分度器ダイヤル（角度が一目でわかる 0°〜180° アーク） */}
      {showProtractor && (
        <group position={[0, 0.04, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.65, 2.35, 32, 1, 0, Math.PI]} />
            <meshStandardMaterial color="#1E293B" roughness={0.6} side={THREE.DoubleSide} />
          </mesh>
          {[0, 45, 90, 135, 180].map((deg) => {
            const a = ((deg - 90) * Math.PI) / 180;
            return (
              <mesh
                key={deg}
                position={[Math.sin(a) * 2.0, 0.02, -Math.cos(a) * 2.0]}
                rotation={[0, -a, 0]}
              >
                <boxGeometry args={[0.06, 0.02, 0.45]} />
                <meshBasicMaterial color={deg === 90 ? '#10B981' : '#94A3B8'} />
              </mesh>
            );
          })}
        </group>
      )}

      {/* SG90 本体（水平軸 or 垂直軸マウント） */}
      <group
        position={horizontalMount ? [0, 1.15, 0] : [0, 1.14, 0]}
        rotation={horizontalMount ? [Math.PI / 2, 0, 0] : [0, 0, 0]}
      >
        {/* 半透明コバルトブルー筐体（実寸 22.5 × 22.7 × 11.8 mm） */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.25, 2.27, 1.18]} />
          <meshStandardMaterial
            color="#1D4ED8"
            roughness={0.25}
            metalness={0.1}
            transparent
            opacity={0.86}
          />
        </mesh>
        {/* 透けて見える内部ギアとモーター缶 */}
        <mesh position={[-0.45, -0.25, 0]}>
          <cylinderGeometry args={[0.42, 0.42, 1.35, 14]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0.45, 0.45, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 0.5, 14]} />
          <meshStandardMaterial color="#F1F5F9" roughness={0.4} />
        </mesh>
        {/* 取付フランジ耳（実寸 幅 32.2mm × 厚 2.5mm） */}
        <mesh position={[0, 0.46, 0]} castShadow>
          <boxGeometry args={[3.22, 0.24, 1.18]} />
          <meshStandardMaterial color="#2563EB" roughness={0.3} />
        </mesh>
        {/* 上部ギアボックス円筒ボス */}
        <mesh position={[0.52, 1.28, 0]} castShadow>
          <cylinderGeometry args={[0.56, 0.56, 0.36, 22]} />
          <meshStandardMaterial color="#1E40AF" roughness={0.3} />
        </mesh>
        {/* 側面3色リボンケーブル（茶・赤・橙） */}
        {[
          { y: -0.78, c: '#78350F' },
          { y: -0.68, c: '#EF4444' },
          { y: -0.58, c: '#F97316' },
        ].map((w, i) => (
          <mesh key={i} position={[-1.3, w.y, 0]}>
            <boxGeometry args={[0.4, 0.08, 0.25]} />
            <meshStandardMaterial color={w.c} roughness={0.5} />
          </mesh>
        ))}

        {/* 出力ギア軸＆回転するサーボホーン（水平時はY軸回転、遮断機/屋根時はZ軸回転） */}
        <group position={[0.52, 1.56, 0]}>
          {horizontalMount ? (
            <group rotation={[-Math.PI / 2, 0, 0]}>
              <group ref={hornRef}>
                <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <cylinderGeometry args={[0.28, 0.28, 0.22, 18]} />
                  <meshStandardMaterial color="#F8FAFC" roughness={0.28} />
                </mesh>
                {armStyle === 'gate' && (
                  <group position={[0, 2.25, 0.08]}>
                    {/* 長い黄黒ストライプ遮断機バー（実寸 48mm） */}
                    <mesh castShadow>
                      <boxGeometry args={[0.24, 4.5, 0.1]} />
                      <meshStandardMaterial color="#FACC15" roughness={0.35} />
                    </mesh>
                    {[-1.6, -0.8, 0, 0.8, 1.6].map((sy, idx) => (
                      <mesh key={idx} position={[0, sy, 0.06]}>
                        <boxGeometry args={[0.25, 0.36, 0.02]} />
                        <meshStandardMaterial color="#111827" />
                      </mesh>
                    ))}
                    <mesh position={[0, 2.15, 0.06]}>
                      <sphereGeometry args={[0.16, 12, 12]} />
                      <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={active ? 1.8 : 0.2} />
                    </mesh>
                  </group>
                )}
                {armStyle === 'roof' && (
                  <group position={[0, 1.35, 0.1]}>
                    {/* 透明ポリカーボネート自動開閉屋根 */}
                    <mesh castShadow>
                      <boxGeometry args={[2.6, 2.4, 0.1]} />
                      <meshStandardMaterial color="#38BDF8" transparent opacity={0.62} roughness={0.15} />
                    </mesh>
                    <mesh position={[0, 0, 0.06]}>
                      <boxGeometry args={[2.64, 0.14, 0.06]} />
                      <meshStandardMaterial color="#E2E8F0" metalness={0.5} />
                    </mesh>
                  </group>
                )}
              </group>
            </group>
          ) : (
            <group ref={hornRef}>
              <mesh castShadow>
                <cylinderGeometry args={[0.28, 0.28, 0.22, 18]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.28} />
              </mesh>
              {armStyle === 'flag' && (
                <group position={[0, 0.06, -1.05]}>
                  {/* 白色シングルサーボホーン（長さ 21mm） */}
                  <mesh castShadow>
                    <boxGeometry args={[0.36, 0.12, 2.1]} />
                    <meshStandardMaterial color="#F8FAFC" roughness={0.28} />
                  </mesh>
                  {/* 角度がひと目でわかるカラフル指示フラッグ */}
                  <mesh position={[0, 0.36, -0.78]} castShadow>
                    <boxGeometry args={[0.08, 0.65, 0.82]} />
                    <meshStandardMaterial
                      color={active ? '#10B981' : '#F59E0B'}
                      emissive={active ? '#059669' : '#000000'}
                      emissiveIntensity={active ? 0.6 : 0}
                    />
                  </mesh>
                </group>
              )}
            </group>
          )}
        </group>
      </group>

      {label && <LabelBadge pos={[0, horizontalMount ? 3.2 : 3.15, 0]} text={label} active={active} />}
    </group>
  );
};

/** 実寸 秋月電子 RK09K / WH148 ロータリーボリューム 10kΩ（φ17mm + 青白ツマミ） */
export const RotaryPot3D: React.FC<{
  position: [number, number, number];
  value: number;
  label: string;
}> = ({ position, value, label }) => {
  const knobRef = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!knobRef.current) return;
    const targetY = ((50 - value) / 50) * ((135 * Math.PI) / 180);
    knobRef.current.rotation.y = THREE.MathUtils.lerp(knobRef.current.rotation.y, targetY, 0.22);
  });

  return (
    <group position={position}>
      {/* φ17mm 金属ボリューム本体 */}
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.85, 0.85, 0.9, 24]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.28} />
      </mesh>
      {/* ネジ切りブッシング */}
      <mesh position={[0, 1.05, 0]}>
        <cylinderGeometry args={[0.35, 0.35, 0.38, 18]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
      </mesh>
      {/* 回転するフルートツマミ（φ15mm × 14mm） */}
      <group ref={knobRef} position={[0, 1.65, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.68, 0.76, 1.05, 22]} />
          <meshStandardMaterial color="#0284C7" roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.54, 0]}>
          <cylinderGeometry args={[0.56, 0.56, 0.04, 22]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.25} />
        </mesh>
        {/* 角度指針ライン */}
        <mesh position={[0, 0.56, -0.28]}>
          <boxGeometry args={[0.09, 0.05, 0.54]} />
          <meshStandardMaterial color="#F8FAFC" emissive="#F8FAFC" emissiveIntensity={0.4} />
        </mesh>
      </group>
      <LabelBadge pos={[0, 2.75, 0]} text={label} />
    </group>
  );
};

/** 実寸 マブチ FA-130RA DCモーター（25×20×15mm）＋ φ55mm 3枚羽根プロペラ ＋ 動的風流リボン＆吹流し！ */
export const MabuchiFan3D: React.FC<{
  position: [number, number, number];
  speed: number; // 0..1
  label: string;
  showStreamer?: boolean;
  rotationY?: number;
}> = ({ position, speed, label, showStreamer = true, rotationY = 0 }) => {
  const bladesRef = useRef<THREE.Group>(null);
  const windRefs = useRef<Array<THREE.Mesh | null>>([]);
  const streamerRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (bladesRef.current && speed > 0.01) {
      bladesRef.current.rotation.z -= delta * (6 + speed * 32);
    }
    windRefs.current.forEach((m, i) => {
      if (!m) return;
      if (speed <= 0.05) {
        m.visible = false;
        return;
      }
      m.visible = true;
      const p = (t * (1.2 + speed * 2.4) + i * 0.33) % 1;
      m.position.z = 1.65 + p * 3.1;
      m.position.y = 2.05 + Math.sin(t * 7 + i * 2) * 0.22;
      (m.material as THREE.MeshBasicMaterial).opacity = Math.sin(p * Math.PI) * (0.25 + speed * 0.55);
    });
    if (streamerRef.current) {
      // 風速に応じて赤い吹流しリボンが水平にピーンとはためく！
      const liftAngle = speed > 0.05 ? 0.25 + speed * 1.15 + Math.sin(t * (12 + speed * 18)) * (0.12 * speed) : 0.04;
      streamerRef.current.rotation.x = THREE.MathUtils.lerp(streamerRef.current.rotation.x, liftAngle, 0.18);
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* 卓上モーターマウント台座 */}
      <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 1.7, 1.8]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </mesh>
      {/* マブチ FA-130RA シルバー金属缶（25×20×15mm = 2.5×2.0×1.5cm） */}
      <mesh position={[0, 2.05, 0]} castShadow>
        <boxGeometry args={[2.0, 1.5, 2.5]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.86} roughness={0.26} />
      </mesh>
      {/* 後部白色エンドベル */}
      <mesh position={[0, 2.05, -1.32]}>
        <boxGeometry args={[1.9, 1.4, 0.28]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.45} />
      </mesh>
      {/* モーター出力シャフト */}
      <mesh position={[0, 2.05, 1.46]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.45, 12]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.92} roughness={0.18} />
      </mesh>
      {/* φ55mm 3枚羽根プロペラ */}
      <group ref={bladesRef} position={[0, 2.05, 1.68]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.32, 0.36, 0.26, 18]} />
          <meshStandardMaterial color="#0284C7" roughness={0.3} />
        </mesh>
        {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((a, idx) => (
          <group key={idx} rotation={[0, 0, a]}>
            <mesh position={[0, 1.18, 0]} rotation={[0, 0.34, 0]} castShadow>
              <boxGeometry args={[0.52, 2.15, 0.07]} />
              <meshStandardMaterial
                color={speed > 0.05 ? '#38BDF8' : '#64748B'}
                emissive={speed > 0.05 ? '#0284C7' : '#000000'}
                emissiveIntensity={speed * 0.65}
                roughness={0.28}
              />
            </mesh>
          </group>
        ))}
        {/* 高速回転時の半透明ブラー円盤 */}
        {speed > 0.35 && (
          <mesh position={[0, 0, 0.02]}>
            <ringGeometry args={[0.45, 2.25, 32]} />
            <meshBasicMaterial
              color="#7DD3FC"
              transparent
              opacity={(speed - 0.3) * 0.25}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>

      {/* 飛んでいく3D可視化気流ストリーク */}
      {[-0.7, 0, 0.7].map((wx, i) => (
        <mesh
          key={i}
          ref={(el) => {
            windRefs.current[i] = el;
          }}
          position={[wx, 2.05, 2.0]}
          visible={false}
        >
          <boxGeometry args={[0.07, 0.07, 1.15]} />
          <meshBasicMaterial color="#BAE6FD" transparent opacity={0.6} depthWrite={false} />
        </mesh>
      ))}

      {/* 風の強さでダイナミックになびく実験用ペーパー吹流しスタンド */}
      {showStreamer && (
        <group position={[0, 0, 3.65]}>
          <mesh position={[0, 1.3, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.1, 2.6, 10]} />
            <meshStandardMaterial color="#475569" metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.42, 0.48, 0.12, 16]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <group position={[0, 2.52, 0]}>
            <mesh ref={streamerRef} position={[0, 0, 0]}>
              <boxGeometry args={[0.34, 1.45, 0.03]} />
              <meshStandardMaterial color="#F43F5E" roughness={0.65} side={THREE.DoubleSide} />
            </mesh>
          </group>
        </group>
      )}

      <LabelBadge pos={[0, 4.45, 0.4]} text={label} active={speed > 0.05} />
    </group>
  );
};

/** 卓上LEDデスクランプ（M22人感・M24タッチ・M30リレーで机全体をダイナミックに照らす！） */
export const DeskLamp3D: React.FC<{
  position: [number, number, number];
  on: boolean;
  color?: string;
  label: string;
  tall?: boolean;
}> = ({ position, on, color = '#FEF08A', label, tall = false }) => {
  const h = tall ? 3.8 : 2.8;
  return (
    <group position={position}>
      {/* 重厚なベース */}
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.78, 0.92, 0.36, 22]} />
        <meshStandardMaterial color="#1E293B" metalness={0.55} roughness={0.35} />
      </mesh>
      {/* 支柱アーム */}
      <mesh position={[0, h * 0.48, -0.22]} rotation={[0.14, 0, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.11, h, 14]} />
        <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.28} />
      </mesh>
      {/* ランプシェード */}
      <group position={[0, h * 0.92, 0.25]} rotation={[0.42, 0, 0]}>
        <mesh castShadow>
          <coneGeometry args={[0.72, 0.82, 22, 1, true]} />
          <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.35} side={THREE.DoubleSide} />
        </mesh>
        {/* 発光LEDバルブ */}
        <mesh position={[0, -0.18, 0]}>
          <sphereGeometry args={[0.32, 18, 18]} />
          <meshStandardMaterial
            color={on ? color : '#64748B'}
            emissive={on ? color : '#000000'}
            emissiveIntensity={on ? 4.2 : 0}
          />
        </mesh>
        {/* 机上へ落ちるボリューメトリック光円錐＆リアルタイム照明 */}
        {on && (
          <>
            <mesh position={[0, -1.6, 0]}>
              <coneGeometry args={[1.9, 3.0, 24, 1, true]} />
              <meshBasicMaterial
                color={color}
                transparent
                opacity={0.14}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            <pointLight position={[0, -0.6, 0.2]} color={color} intensity={tall ? 6.5 : 4.5} distance={8.5} />
          </>
        )}
      </group>
      <LabelBadge pos={[0, h + 0.85, 0.2]} text={label} active={on} />
    </group>
  );
};

/** モジュール用簡易ミニ基板ベース（実寸mm幅×奥行×厚1.6mm＋ピンヘッダ表現） */
export const PcbModuleBase: React.FC<{
  width: number;
  depth: number;
  color: string;
  pinCount?: number;
}> = ({ width, depth, color, pinCount = 3 }) => {
  const xs = useMemo(() => {
    const arr: number[] = [];
    const span = Math.min(width * 0.65, (pinCount - 1) * 0.254 * 1.4);
    for (let i = 0; i < pinCount; i++) {
      arr.push(pinCount === 1 ? 0 : -span / 2 + (i / (pinCount - 1)) * span);
    }
    return arr;
  }, [width, pinCount]);

  return (
    <group>
      {/* FR-4 基板（厚さ 1.6mm = 0.16） */}
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.16, depth]} />
        <meshStandardMaterial color={color} roughness={0.48} metalness={0.12} />
      </mesh>
      {/* ピンヘッダ（ブレッドボードへ垂直接続） */}
      {xs.map((px, i) => (
        <mesh key={i} position={[px, 0.15, depth * 0.38]}>
          <boxGeometry args={[0.07, 0.32, 0.07]} />
          <meshStandardMaterial color="#E5B94C" metalness={0.9} roughness={0.22} />
        </mesh>
      ))}
    </group>
  );
};
