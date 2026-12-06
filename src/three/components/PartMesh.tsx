import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type { LedPatternId, MicrobitPart, PartId } from '../../types/microbit';
import { useLabStore } from '../../store/useLabStore';

/** 5×5 LED マトリクスパターン (row 0 = top, col 0 = left) */
const LED_PATTERNS: Record<LedPatternId, number[][]> = {
  heart: [
    [0, 1, 0, 1, 0],
    [1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1],
    [0, 1, 1, 1, 0],
    [0, 0, 1, 0, 0],
  ],
  smile: [
    [0, 1, 0, 1, 0],
    [0, 1, 0, 1, 0],
    [0, 0, 0, 0, 0],
    [1, 0, 0, 0, 1],
    [0, 1, 1, 1, 0],
  ],
  arrow: [
    [0, 0, 1, 0, 0],
    [0, 1, 1, 1, 0],
    [1, 0, 1, 0, 1],
    [0, 0, 1, 0, 0],
    [0, 0, 1, 0, 0],
  ],
  music: [
    [0, 0, 1, 1, 1],
    [0, 0, 1, 0, 1],
    [0, 0, 1, 0, 0],
    [0, 1, 1, 0, 0],
    [0, 1, 1, 0, 0],
  ],
  sun: [
    [1, 0, 1, 0, 1],
    [0, 1, 1, 1, 0],
    [1, 1, 1, 1, 1],
    [0, 1, 1, 1, 0],
    [1, 0, 1, 0, 1],
  ],
  moon: [
    [0, 0, 1, 1, 0],
    [0, 1, 1, 0, 0],
    [0, 1, 1, 0, 0],
    [0, 1, 1, 0, 0],
    [0, 0, 1, 1, 0],
  ],
  alert: [
    [0, 0, 1, 0, 0],
    [0, 0, 1, 0, 0],
    [0, 0, 1, 0, 0],
    [0, 0, 0, 0, 0],
    [0, 0, 1, 0, 0],
  ],
  off: [
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0],
  ],
};

/** micro:bit の金色タッチロゴ形状（2つの目の穴付きスタジアム型） */
function createTouchLogoGeometry(): THREE.ExtrudeGeometry {
  const w = 1.06;
  const h = 0.42;
  const r = h / 2;
  const halfStraight = w / 2 - r;

  const shape = new THREE.Shape();
  shape.moveTo(-halfStraight, -r);
  shape.lineTo(halfStraight, -r);
  shape.absarc(halfStraight, 0, r, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(-halfStraight, r);
  shape.absarc(-halfStraight, 0, r, Math.PI / 2, (3 * Math.PI) / 2, false);

  // 2つの目の抜き穴
  const leftEye = new THREE.Path();
  leftEye.absarc(-0.22, 0, 0.085, 0, Math.PI * 2, true);
  shape.holes.push(leftEye);

  const rightEye = new THREE.Path();
  rightEye.absarc(0.22, 0, 0.085, 0, Math.PI * 2, true);
  shape.holes.push(rightEye);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 24,
  });
  return geo;
}

/** スピーカーの八角形（角を落としたひし形）ジオメトリ */
function createSpeakerGeometry(): THREE.ExtrudeGeometry {
  const s = 0.44;
  const c = 0.14;
  const shape = new THREE.Shape();
  shape.moveTo(-s + c, -s);
  shape.lineTo(s - c, -s);
  shape.lineTo(s, -s + c);
  shape.lineTo(s, s - c);
  shape.lineTo(s - c, s);
  shape.lineTo(-s + c, s);
  shape.lineTo(-s, s - c);
  shape.lineTo(-s, -s + c);
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
}

interface PartGeometryProps {
  partId: PartId;
  activePattern?: LedPatternId;
  pressed?: boolean;
  logoTouched?: boolean;
  micActive?: boolean;
  speakerPlaying?: boolean;
  isTrayPreview?: boolean;
}

/** 各電子部品の純プロシージャル3D造形（座標系: パーツ自身の取付面が z=0, 表パーツは +Z方向, 裏パーツは -Z方向へ生える） */
export const ProceduralPartModel: React.FC<PartGeometryProps> = ({
  partId,
  activePattern = 'heart',
  pressed = false,
  logoTouched = false,
  micActive = false,
  speakerPlaying = false,
  isTrayPreview = false,
}) => {
  const plungerRef = useRef<THREE.Mesh>(null);
  const wave1Ref = useRef<THREE.Mesh>(null);
  const wave2Ref = useRef<THREE.Mesh>(null);

  const touchLogoGeo = useMemo(
    () => (partId === 'touch-logo' ? createTouchLogoGeometry() : null),
    [partId]
  );
  const speakerGeo = useMemo(
    () => (partId === 'speaker' ? createSpeakerGeometry() : null),
    [partId]
  );

  useFrame(({ clock }) => {
    // ボタン押し込みアニメーション
    if (plungerRef.current) {
      const targetZ = pressed ? 0.08 : 0.135;
      plungerRef.current.position.z = THREE.MathUtils.lerp(
        plungerRef.current.position.z,
        targetZ,
        0.35
      );
    }
    // スピーカー音波リング演出
    if (speakerPlaying && wave1Ref.current && wave2Ref.current) {
      const t = (clock.getElapsedTime() * 2.2) % 1;
      const t2 = (t + 0.5) % 1;
      wave1Ref.current.scale.setScalar(0.6 + t * 1.3);
      (wave1Ref.current.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.75;
      wave2Ref.current.scale.setScalar(0.6 + t2 * 1.3);
      (wave2Ref.current.material as THREE.MeshBasicMaterial).opacity = (1 - t2) * 0.75;
    }
  });

  switch (partId) {
    // ---------------- 5x5 LED MATRIX ----------------
    case 'led-matrix': {
      const grid = isTrayPreview ? LED_PATTERNS.heart : LED_PATTERNS[activePattern];
      const pitch = 0.34;
      const items: Array<{ key: string; x: number; y: number; lit: boolean }> = [];
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 5; col++) {
          items.push({
            key: `${row}-${col}`,
            x: (col - 2) * pitch,
            y: (2 - row) * pitch,
            lit: grid[row][col] === 1,
          });
        }
      }
      return (
        <group>
          {/* トレイ上ではLEDアレイをまとめる透明キャリア枠を表示 */}
          {isTrayPreview && (
            <mesh position={[0, 0, 0.01]}>
              <boxGeometry args={[1.65, 1.65, 0.02]} />
              <meshStandardMaterial color="#1f2937" roughness={0.6} transparent opacity={0.85} />
            </mesh>
          )}
          {items.map((led) => (
            <group key={led.key} position={[led.x, led.y, 0]}>
              {/* 白セラミックSMD本体 */}
              <mesh position={[0, 0, 0.018]} castShadow>
                <boxGeometry args={[0.135, 0.088, 0.036]} />
                <meshStandardMaterial color="#e5e7eb" roughness={0.35} metalness={0.05} />
              </mesh>
              {/* 両端の銀はんだ端子 */}
              <mesh position={[-0.068, 0, 0.014]}>
                <boxGeometry args={[0.022, 0.082, 0.028]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
              </mesh>
              <mesh position={[0.068, 0, 0.014]}>
                <boxGeometry args={[0.022, 0.082, 0.028]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
              </mesh>
              {/* 発光レンズ */}
              <mesh position={[0, 0, 0.044]}>
                <boxGeometry args={[0.082, 0.066, 0.026]} />
                <meshStandardMaterial
                  color={led.lit ? '#ff3b30' : '#4a1c22'}
                  emissive={led.lit ? '#ff2a1f' : '#000000'}
                  emissiveIntensity={led.lit ? 2.6 : 0}
                  roughness={0.2}
                />
              </mesh>
              {/* 点灯時のソフトハロー */}
              {led.lit && !isTrayPreview && (
                <mesh position={[0, 0, 0.062]}>
                  <circleGeometry args={[0.115, 16]} />
                  <meshBasicMaterial
                    color="#ff4d4f"
                    transparent
                    opacity={0.28}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                  />
                </mesh>
              )}
            </group>
          ))}
        </group>
      );
    }

    // ---------------- BUTTON A / BUTTON B ----------------
    case 'button-a':
    case 'button-b': {
      return (
        <group>
          {/* ダークプラスチックベース */}
          <mesh position={[0, 0, 0.035]} castShadow>
            <boxGeometry args={[0.52, 0.52, 0.07]} />
            <meshStandardMaterial color="#1f242c" roughness={0.55} />
          </mesh>
          {/* 銀色ステンレスカバープレート */}
          <mesh position={[0, 0, 0.078]} castShadow>
            <boxGeometry args={[0.48, 0.48, 0.028]} />
            <meshStandardMaterial color="#d4dce6" metalness={0.88} roughness={0.22} />
          </mesh>
          {/* 四隅のかしめドット */}
          {[
            [-0.18, -0.18],
            [0.18, -0.18],
            [-0.18, 0.18],
            [0.18, 0.18],
          ].map(([cx, cy], idx) => (
            <mesh key={idx} position={[cx, cy, 0.095]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.028, 0.028, 0.015, 12]} />
              <meshStandardMaterial color="#272f3a" roughness={0.5} />
            </mesh>
          ))}
          {/* 4本のガルウィングはんだ足 */}
          {[
            [-0.29, -0.16],
            [0.29, -0.16],
            [-0.29, 0.16],
            [0.29, 0.16],
          ].map(([lx, ly], idx) => (
            <mesh key={idx} position={[lx, ly, 0.018]}>
              <boxGeometry args={[0.09, 0.065, 0.025]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
          {/* 黒い押しボタンプランジャー（押すと凹む！） */}
          <mesh
            ref={plungerRef}
            position={[0, 0, 0.135]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          >
            <cylinderGeometry args={[0.145, 0.155, 0.11, 24]} />
            <meshStandardMaterial color="#171b22" roughness={0.38} metalness={0.08} />
          </mesh>
        </group>
      );
    }

    // ---------------- GOLD TOUCH LOGO ----------------
    case 'touch-logo': {
      return (
        <group>
          {touchLogoGeo && (
            <mesh geometry={touchLogoGeo} position={[0, 0, 0.004]} castShadow>
              <meshStandardMaterial
                color="#efc655"
                emissive={logoTouched ? '#00d084' : '#000000'}
                emissiveIntensity={logoTouched ? 0.9 : 0}
                metalness={0.92}
                roughness={0.2}
              />
            </mesh>
          )}
        </group>
      );
    }

    // ---------------- FRONT MIC LED & SOUND PORT ----------------
    case 'mic-indicator': {
      return (
        <group>
          {/* 小さなSMDインジケーターLED */}
          <mesh position={[-0.02, 0.04, 0.022]}>
            <boxGeometry args={[0.11, 0.065, 0.032]} />
            <meshStandardMaterial
              color={micActive ? '#ff3b30' : '#64748b'}
              emissive={micActive ? '#ff2a1f' : '#000000'}
              emissiveIntensity={micActive ? 2.8 : 0}
              roughness={0.25}
            />
          </mesh>
          {/* 集音穴の金色ベゼル */}
          <mesh position={[0.12, 0, 0.012]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.04, 0.012, 10, 20]} />
            <meshStandardMaterial color="#e5b94c" metalness={0.9} roughness={0.25} />
          </mesh>
        </group>
      );
    }

    // ---------------- EDGE CONNECTOR (SELECTION HITBOX) ----------------
    case 'edge-connector': {
      return (
        <group>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[4.85, 0.92, 0.2]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      );
    }

    // ---------------- MAIN CPU (nRF52833) - BACK (-Z) ----------------
    case 'cpu-nrf52833': {
      const side = 0.7;
      const pins = [-0.26, -0.195, -0.13, -0.065, 0, 0.065, 0.13, 0.195, 0.26];
      return (
        <group>
          {/* QFNエポキシ樹脂パッケージ */}
          <mesh position={[0, 0, -0.045]} castShadow>
            <boxGeometry args={[side, side, 0.085]} />
            <meshStandardMaterial color="#1c2129" roughness={0.48} metalness={0.12} />
          </mesh>
          {/* 微細な表面レーザー刻印プレート */}
          <mesh position={[0, 0, -0.089]}>
            <planeGeometry args={[0.42, 0.42]} />
            <meshStandardMaterial color="#2a323e" roughness={0.6} side={THREE.DoubleSide} />
          </mesh>
          {/* Pin 1 マーカー */}
          <mesh position={[-0.24, 0.24, -0.09]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.008, 12]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.4} />
          </mesh>
          {/* 4辺の銀はんだフィレット */}
          {pins.map((p, idx) => (
            <React.Fragment key={idx}>
              <mesh position={[p, side / 2 + 0.01, -0.02]}>
                <boxGeometry args={[0.032, 0.035, 0.03]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
              </mesh>
              <mesh position={[p, -side / 2 - 0.01, -0.02]}>
                <boxGeometry args={[0.032, 0.035, 0.03]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
              </mesh>
              <mesh position={[side / 2 + 0.01, p, -0.02]}>
                <boxGeometry args={[0.035, 0.032, 0.03]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
              </mesh>
              <mesh position={[-side / 2 - 0.01, p, -0.02]}>
                <boxGeometry args={[0.035, 0.032, 0.03]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
              </mesh>
            </React.Fragment>
          ))}
        </group>
      );
    }

    // ---------------- ON-BOARD SPEAKER (V2) - BACK (-Z) ----------------
    case 'speaker': {
      return (
        <group>
          {/* 八角形プラスチック筐体（-Z方向に押し出し） */}
          {speakerGeo && (
            <mesh geometry={speakerGeo} position={[0, 0, -0.3]} castShadow>
              <meshStandardMaterial color="#1b2028" roughness={0.42} metalness={0.1} />
            </mesh>
          )}
          {/* 上面の金属リング＆音出しスロット */}
          <mesh position={[0, 0, -0.322]} rotation={[Math.PI, 0, 0]}>
            <ringGeometry args={[0.14, 0.24, 24]} />
            <meshStandardMaterial color="#3b4554" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, -0.324]} rotation={[Math.PI, 0, 0]}>
            <circleGeometry args={[0.13, 24]} />
            <meshStandardMaterial color="#0b0f14" roughness={0.9} />
          </mesh>
          {/* 両側の銀色SMD端子 */}
          <mesh position={[-0.45, 0, -0.04]}>
            <boxGeometry args={[0.06, 0.16, 0.06]} />
            <meshStandardMaterial color="#d8e1eb" metalness={0.92} roughness={0.2} />
          </mesh>
          <mesh position={[0.45, 0, -0.04]}>
            <boxGeometry args={[0.06, 0.16, 0.06]} />
            <meshStandardMaterial color="#d8e1eb" metalness={0.92} roughness={0.2} />
          </mesh>
          {/* 音再生中の音波リング */}
          {speakerPlaying && (
            <group position={[0, 0, -0.36]} rotation={[Math.PI, 0, 0]}>
              <mesh ref={wave1Ref}>
                <ringGeometry args={[0.38, 0.43, 32]} />
                <meshBasicMaterial color="#00d084" transparent opacity={0.7} side={THREE.DoubleSide} />
              </mesh>
              <mesh ref={wave2Ref}>
                <ringGeometry args={[0.38, 0.43, 32]} />
                <meshBasicMaterial color="#38bdf8" transparent opacity={0.7} side={THREE.DoubleSide} />
              </mesh>
            </group>
          )}
        </group>
      );
    }

    // ---------------- MEMS MICROPHONE (V2) - BACK (-Z) ----------------
    case 'microphone': {
      return (
        <group>
          {/* 基板接触部の金フレーム */}
          <mesh position={[0, 0, -0.015]}>
            <boxGeometry args={[0.4, 0.3, 0.025]} />
            <meshStandardMaterial color="#d4af37" metalness={0.88} roughness={0.25} />
          </mesh>
          {/* ニッケル銀色の金属ケース */}
          <mesh position={[0, 0, -0.068]} castShadow>
            <boxGeometry args={[0.36, 0.26, 0.095]} />
            <meshStandardMaterial color="#d6dde6" metalness={0.92} roughness={0.18} />
          </mesh>
          {/* 天面アクセント溝 */}
          <mesh position={[0.06, 0, -0.117]} rotation={[Math.PI, 0, 0]}>
            <ringGeometry args={[0.035, 0.055, 20]} />
            <meshStandardMaterial color="#8b97a8" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      );
    }

    // ---------------- MOTION SENSOR (ACCEL & COMPASS) - BACK (-Z) ----------------
    case 'motion-sensor': {
      return (
        <group>
          <mesh position={[0, 0, -0.036]} castShadow>
            <boxGeometry args={[0.27, 0.27, 0.068]} />
            <meshStandardMaterial color="#1f2630" roughness={0.45} metalness={0.18} />
          </mesh>
          {/* 極小ピン1マーク */}
          <mesh position={[-0.08, 0.08, -0.072]}>
            <boxGeometry args={[0.04, 0.04, 0.008]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
          {/* 左右の銀フィレット */}
          {[-0.08, 0, 0.08].map((y, idx) => (
            <React.Fragment key={idx}>
              <mesh position={[-0.145, y, -0.018]}>
                <boxGeometry args={[0.028, 0.036, 0.025]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
              </mesh>
              <mesh position={[0.145, y, -0.018]}>
                <boxGeometry args={[0.028, 0.036, 0.025]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
              </mesh>
            </React.Fragment>
          ))}
        </group>
      );
    }

    // ---------------- BLE ANTENNA - BACK (-Z) ----------------
    case 'ble-antenna': {
      return (
        <group>
          {/* PCB上のアンテナ領域のホバー・クリック対象透明プレート */}
          <mesh position={[0, 0, -0.015]}>
            <boxGeometry args={[1.05, 0.78, 0.03]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      );
    }

    // ---------------- MICRO-USB PORT - BACK (-Z) ----------------
    case 'usb-port': {
      return (
        <group>
          {/* ステンレス金属シェル（基板上端から少し飛び出す） */}
          <mesh position={[0, 0.06, -0.14]} castShadow>
            <boxGeometry args={[0.76, 0.54, 0.26]} />
            <meshStandardMaterial color="#cfd8e3" metalness={0.92} roughness={0.2} />
          </mesh>
          {/* 差し込み口内部（暗い空洞） */}
          <mesh position={[0, 0.335, -0.14]}>
            <boxGeometry args={[0.64, 0.03, 0.17]} />
            <meshStandardMaterial color="#0b0f14" roughness={0.9} />
          </mesh>
          {/* USB内部の黒タング（基板舌） */}
          <mesh position={[0, 0.31, -0.155]}>
            <boxGeometry args={[0.46, 0.08, 0.045]} />
            <meshStandardMaterial color="#1f2937" roughness={0.5} />
          </mesh>
          {/* USB 5本の金メッキ接点 */}
          {[-0.16, -0.08, 0, 0.08, 0.16].map((gx, i) => (
            <mesh key={i} position={[gx, 0.32, -0.125]}>
              <boxGeometry args={[0.03, 0.05, 0.015]} />
              <meshStandardMaterial color="#eab308" metalness={0.92} roughness={0.2} />
            </mesh>
          ))}
          {/* 両脇の状態LED（左:+X=赤電源LED、右:-X=黄USB通信LED） */}
          {!isTrayPreview && (
            <>
              <mesh position={[0.56, -0.06, -0.025]}>
                <boxGeometry args={[0.1, 0.06, 0.035]} />
                <meshStandardMaterial
                  color="#ff3b30"
                  emissive="#ff2a1f"
                  emissiveIntensity={2.0}
                />
              </mesh>
              <mesh position={[-0.56, -0.06, -0.025]}>
                <boxGeometry args={[0.1, 0.06, 0.035]} />
                <meshStandardMaterial
                  color="#facc15"
                  emissive="#f59e0b"
                  emissiveIntensity={1.5}
                />
              </mesh>
            </>
          )}
        </group>
      );
    }

    // ---------------- JST-PH 2-PIN BATTERY CONNECTOR - BACK (-Z) ----------------
    case 'battery-jst': {
      return (
        <group>
          {/* 白プラスチックのJSTハウジング */}
          <mesh position={[0, 0.04, -0.21]} castShadow>
            <boxGeometry args={[0.7, 0.56, 0.4]} />
            <meshStandardMaterial color="#eef2f6" roughness={0.35} metalness={0.04} />
          </mesh>
          {/* プラグ差し込み口（上向き開口部の凹み） */}
          <mesh position={[0, 0.325, -0.21]}>
            <boxGeometry args={[0.56, 0.04, 0.28]} />
            <meshStandardMaterial color="#1f2937" roughness={0.85} />
          </mesh>
          {/* 内部の2本の真鍮ピン */}
          <mesh position={[-0.12, 0.3, -0.21]}>
            <boxGeometry args={[0.05, 0.12, 0.05]} />
            <meshStandardMaterial color="#e5c158" metalness={0.92} roughness={0.2} />
          </mesh>
          <mesh position={[0.12, 0.3, -0.21]}>
            <boxGeometry args={[0.05, 0.12, 0.05]} />
            <meshStandardMaterial color="#e5c158" metalness={0.92} roughness={0.2} />
          </mesh>
          {/* はんだ固定耳 */}
          <mesh position={[-0.37, -0.05, -0.04]}>
            <boxGeometry args={[0.06, 0.2, 0.06]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0.37, -0.05, -0.04]}>
            <boxGeometry args={[0.06, 0.2, 0.06]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      );
    }

    // ---------------- RESET & POWER BUTTON - BACK (-Z) ----------------
    case 'reset-button': {
      return (
        <group>
          <mesh position={[0, 0, -0.04]} castShadow>
            <boxGeometry args={[0.42, 0.3, 0.08]} />
            <meshStandardMaterial color="#252c36" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, -0.085]} castShadow>
            <boxGeometry args={[0.38, 0.26, 0.025]} />
            <meshStandardMaterial color="#d4dce6" metalness={0.88} roughness={0.22} />
          </mesh>
          {/* 小さな黒プランジャー */}
          <mesh position={[0, 0, -0.13]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.085, 0.095, 0.085, 18]} />
            <meshStandardMaterial color="#14181f" roughness={0.4} />
          </mesh>
        </group>
      );
    }

    // ---------------- USB INTERFACE CHIP - BACK (-Z) ----------------
    case 'interface-chip': {
      const s = 0.48;
      return (
        <group>
          <mesh position={[0, 0, -0.04]} castShadow>
            <boxGeometry args={[s, s, 0.075]} />
            <meshStandardMaterial color="#1e242d" roughness={0.46} metalness={0.14} />
          </mesh>
          <mesh position={[-0.15, 0.15, -0.08]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.008, 12]} />
            <meshStandardMaterial color="#94a3b8" />
          </mesh>
          {[-0.16, -0.08, 0, 0.08, 0.16].map((p, idx) => (
            <React.Fragment key={idx}>
              <mesh position={[p, s / 2 + 0.01, -0.018]}>
                <boxGeometry args={[0.03, 0.032, 0.026]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
              </mesh>
              <mesh position={[p, -s / 2 - 0.01, -0.018]}>
                <boxGeometry args={[0.03, 0.032, 0.026]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
              </mesh>
            </React.Fragment>
          ))}
        </group>
      );
    }
  }
};

interface PartMeshProps {
  part: MicrobitPart;
  cameraOnFront: boolean;
  effectiveLedPattern: LedPatternId;
}

export const PartMesh: React.FC<PartMeshProps> = ({
  part,
  cameraOnFront,
  effectiveLedPattern,
}) => {
  const mode = useLabStore((s) => s.mode);
  const selectedPartId = useLabStore((s) => s.selectedPartId);
  const hoveredPartId = useLabStore((s) => s.hoveredPartId);
  const showLabels = useLabStore((s) => s.showLabels);
  const quizFeedback = useLabStore((s) => s.quizFeedback);
  const buttonAPressed = useLabStore((s) => s.buttonAPressed);
  const buttonBPressed = useLabStore((s) => s.buttonBPressed);
  const logoTouched = useLabStore((s) => s.logoTouched);
  const micActive = useLabStore((s) => s.micActive);
  const speakerPlaying = useLabStore((s) => s.speakerPlaying);

  const selectPart = useLabStore((s) => s.selectPart);
  const setHoveredPart = useLabStore((s) => s.setHoveredPart);
  const answerQuizPart = useLabStore((s) => s.answerQuizPart);
  const triggerHardwareAction = useLabStore((s) => s.triggerHardwareAction);

  const ringRef = useRef<THREE.Mesh>(null);

  const isSelected = mode === 'lesson' && selectedPartId === part.id;
  const isHovered = hoveredPartId === part.id && (mode === 'lesson' || mode === 'quiz');
  const isQuizCorrect =
    mode === 'quiz' &&
    quizFeedback.status === 'correct' &&
    quizFeedback.clickedPartId === part.id;
  const isQuizWrong =
    mode === 'quiz' &&
    quizFeedback.status === 'wrong' &&
    quizFeedback.clickedPartId === part.id;

  const highlightColor = isQuizCorrect
    ? '#00D084'
    : isQuizWrong
      ? '#FF4D4F'
      : isSelected
        ? '#38BDF8'
        : isHovered
          ? '#00D084'
          : null;

  useFrame(({ clock }) => {
    if (ringRef.current && highlightColor) {
      const pulse = 0.55 + Math.sin(clock.getElapsedTime() * 5) * 0.25;
      (ringRef.current.material as THREE.MeshBasicMaterial).opacity = pulse;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (mode === 'workbench' || mode === 'assembly') return;
    e.stopPropagation();
    if (mode === 'quiz') {
      answerQuizPart(part.id);
    } else if (mode === 'lesson') {
      selectPart(part.id);
      if (part.id === 'button-a') triggerHardwareAction('button-a');
      if (part.id === 'button-b') triggerHardwareAction('button-b');
      if (part.id === 'touch-logo') triggerHardwareAction('touch-logo');
    }
  };

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (mode !== 'lesson' && mode !== 'quiz') return;
    e.stopPropagation();
    setHoveredPart(part.id);
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    if (mode !== 'lesson' && mode !== 'quiz') return;
    e.stopPropagation();
    if (useLabStore.getState().hoveredPartId === part.id) {
      setHoveredPart(null);
    }
    document.body.style.cursor = 'auto';
  };

  const sideVisible = (part.side === 'front' && cameraOnFront) || (part.side === 'back' && !cameraOnFront);
  const shouldShowLabel =
    showLabels &&
    sideVisible &&
    (mode === 'lesson' || (mode === 'quiz' && isQuizCorrect));

  const zOffset = part.side === 'front' ? 0.015 : -0.015;
  const labelZ = part.side === 'front' ? part.footprintSize[2] + 0.16 : -(part.footprintSize[2] + 0.16);
  const labelOffsetXY: [number, number] =
    part.id === 'touch-logo'
      ? [-0.32, 0.28]
      : part.id === 'mic-indicator'
        ? [0.46, 0.12]
        : part.id === 'usb-port'
          ? [0, 0.34]
          : part.id === 'reset-button'
            ? [-0.12, -0.26]
            : [0, 0];

  return (
    <group
      position={part.position}
      rotation={[0, 0, part.rotationZ ?? 0]}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      <ProceduralPartModel
        partId={part.id}
        activePattern={effectiveLedPattern}
        pressed={
          (part.id === 'button-a' && buttonAPressed) ||
          (part.id === 'button-b' && buttonBPressed)
        }
        logoTouched={logoTouched}
        micActive={micActive}
        speakerPlaying={speakerPlaying}
      />

      {/* ホバー／選択／クイズ正解・不正解ハイライト枠 */}
      {highlightColor && (
        <mesh ref={ringRef} position={[0, 0, zOffset]}>
          <boxGeometry
            args={[
              part.footprintSize[0] + 0.12,
              part.footprintSize[1] + 0.12,
              Math.max(0.06, part.footprintSize[2] + 0.06),
            ]}
          />
          <meshBasicMaterial
            color={highlightColor}
            wireframe
            transparent
            opacity={0.75}
          />
        </mesh>
      )}

      {/* 面を向いているときだけ表示するクリーンな3Dラベル */}
      {shouldShowLabel && (
        <Html
          position={[labelOffsetXY[0], labelOffsetXY[1], labelZ]}
          center
          distanceFactor={8.5}
          zIndexRange={[10, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div
            className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold tracking-tight shadow-lg border backdrop-blur-sm transition-all ${
              isSelected || isQuizCorrect
                ? 'bg-emerald-500/95 text-slate-950 border-emerald-200 scale-110'
                : isHovered
                  ? 'bg-sky-500/95 text-slate-950 border-sky-200 scale-105'
                  : 'bg-slate-900/85 text-slate-100 border-slate-600/70'
            }`}
          >
            {part.shortName}
            {part.isV2New && (
              <span className="ml-1 rounded bg-amber-400 px-1 py-0 text-[9px] font-extrabold text-slate-950">
                V2
              </span>
            )}
          </div>
        </Html>
      )}
    </group>
  );
};
