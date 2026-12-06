# micro:bit 3D Lab（マイクロビット 3Dラボ）

🌐 **公開ページ（GitHub Pages）:** https://saintgerman1976.github.io/microbit-3d-lab/

**micro:bit V2** をブラウザ上の3D空間で「観察・クイズ・分解組み立て・配線シミュレーション」できる教育用インタラクティブWebアプリケーションです。  
既製の3Dファイル（`.glb`/`.gltf`）や写真を一切使わず、基板形状・配線パターン・シルク印刷・電子部品をすべて Three.js + HTML5 Canvas でプロシージャルに生成しています。

## 主な機能
- **観察モード（Lesson）**：表裏15パーツの3D観察・結論ファーストの解説・用語メモ・実機ギミック（LEDパターン切替、ボタンA/B、タッチロゴ、スピーカーメロディ、マイクLED）
- **部品探しクイズ（Quiz）**：3Dモデルを回転・裏返して部品を探す全10問（自信度チェック・3段階ヒント・リトライ機能）
- **分解・組み立てモード（Assembly）**：3Dパーツトレイから基板のフットプリントへ装着するはんだ付け体験＆完了タイム計測
- **配線シミュレーション（Workbench）**：4つの回路ミッション（LED＋220Ω保護抵抗、SG90サーボ、光センサー＋自動ライト、圧電ブザー）と、ショート・過電流・逆接続の自動安全診断
- **V1 vs V2 比較＆25ピン配置マップ**：進化ポイント比較表と全25ピンインタラクティブ配線リファレンス

## 起動方法（ローカル開発）

```bash
npm install
npm run dev
```

ブラウザで表示されたURL（既定：`http://localhost:5173`）を開いてください。

## 本番ビルド

```bash
npm run typecheck
npm run build
```

ビルド成果物は `dist/` に出力されます。

## 技術スタック
- React 18 / TypeScript / Vite
- Three.js / `@react-three/fiber` / `@react-three/drei`
- Zustand / Tailwind CSS / Framer Motion / Lucide React
