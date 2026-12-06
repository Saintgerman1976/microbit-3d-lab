import { FRONT_Z, RING_PIN_X, RING_PIN_Y } from '../data/parts';

/**
 * 実験台（Workbench）実寸 1:1 座標定数（1.0 unit = 10mm = 1.0cm）
 * BBC micro:bit V2 (52mm × 42mm × 1.6mm = 5.2 × 4.2 × 0.16) に全パーツの実寸を統一
 */
export const DESK_Y = -2.28;

/** ワークベンチモード時の micro:bit V2 本体中心座標（左奥の卓上エッジスタンド上に直立） */
export const WB_BOARD_POS: [number, number, number] = [-2.55, 0.52, -2.45];

/** 400穴ブレッドボード（実寸 82mm × 55mm × 8.5mm = 8.2 × 5.5 × 0.85） */
export const BB_WIDTH = 8.2;
export const BB_DEPTH = 5.5;
export const BB_HEIGHT = 0.85;
export const BB_POS: [number, number, number] = [1.05, DESK_Y + BB_HEIGHT / 2, 0.95];
export const BB_TOP_Y = DESK_Y + BB_HEIGHT; // -1.43

/** ワークベンチ右奥の大型実験装置ステージ基準座標（机上面 DESK_Y） */
export const STAGE_RIGHT_X = 3.2;
export const STAGE_BACK_Z = -3.1;

/** ワークベンチ左手前の ESD パーツトレイ基準座標（未挿入パーツ待機場所） */
export const PARTS_TRAY_POS: [number, number, number] = [-5.0, DESK_Y, 1.75];

/** micro:bit の 5つの大型リング端子のワークベンチワールド座標を返す */
export function mbWorkbenchPin(pin: keyof typeof RING_PIN_X): [number, number, number] {
  return [
    WB_BOARD_POS[0] + RING_PIN_X[pin],
    WB_BOARD_POS[1] + RING_PIN_Y,
    WB_BOARD_POS[2] + FRONT_Z + 0.14,
  ];
}

/**
 * 400穴ブレッドボード上面の端子ピン座標を返す
 * @param dx ブレッドボード中心からの左右オフセット (cm, 範囲 -3.7 .. +3.7)
 * @param dz ブレッドボード中心からの前後オフセット (cm, 範囲 -2.3 .. +2.3, 正が手前)
 */
export function bbPin(dx: number, dz = 1.85): [number, number, number] {
  return [BB_POS[0] + dx, BB_TOP_Y + 0.12, BB_POS[2] + dz];
}

/**
 * 400穴ブレッドボード上面のモジュール配置座標を返す（底面が BB_TOP_Y に接地）
 */
export function bbSurface(dx: number, dz = -0.15): [number, number, number] {
  return [BB_POS[0] + dx, BB_TOP_Y, BB_POS[2] + dz];
}

/**
 * 実験台ESDマット上面の装置配置座標を返す（底面が DESK_Y に接地）
 */
export function deskSurface(x: number, z: number): [number, number, number] {
  return [x, DESK_Y, z];
}
