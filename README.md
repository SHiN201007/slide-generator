# Slide Generator

HTML で作成したスライドをブラウザ上でプレビューし、複数枚をまとめて 1 つの PDF に変換・出力できる Web アプリケーションです。

AI などで生成した HTML スライド（1 ファイル = 1 スライド）を、資料として配布できる PDF に変換するユースケースを想定しています。

## サービス概要

| 機能 | 説明 |
| --- | --- |
| HTML 読み込み | `.html` ファイルをドラッグ＆ドロップ（または選択）で複数枚まとめて追加 |
| プレビュー | 選択したスライドを実際のアスペクト比でレンダリング表示 |
| 並べ替え | スライド一覧をドラッグ＆ドロップで自由に並べ替え（PDF のページ順に反映） |
| アスペクト比 | `16:9` / `4:3` / `A4 縦` / `A4 横` から選択 |
| PDF 出力 | サーバーサイドの Puppeteer で各スライドをレンダリングし、pdf-lib で 1 つの PDF に結合してダウンロード |

### 技術スタック

- **フレームワーク**: Next.js 16 (App Router) / React 19 / TypeScript
- **スタイリング**: Tailwind CSS
- **D&D**: dnd-kit / react-dropzone
- **PDF 生成**: Puppeteer（HTML → PDF レンダリング） + pdf-lib（ページ結合）

### 仕組み

1. ブラウザで追加した HTML ファイルをテキストとして読み込み、`/api/export` に POST
2. サーバー側で Puppeteer（ヘッドレス Chrome）が各 HTML を 1920×1080 のビューポートでレンダリング
3. 選択したアスペクト比の用紙サイズで 1 枚ずつ PDF 化し、pdf-lib で 1 ファイルに結合
4. ブラウザに PDF を返却し、保存ダイアログ（Chrome/Edge はネイティブダイアログ）でダウンロード

## ディレクトリ構成

```
slide-generator/
├── project/              # Next.js アプリ本体
│   └── src/
│       ├── app/
│       │   ├── page.tsx             # メイン画面
│       │   └── api/export/route.ts  # PDF 生成 API
│       ├── components/
│       │   ├── DropZone.tsx         # HTML ファイルのドロップゾーン
│       │   ├── SlideQueue.tsx       # スライド一覧（並べ替え・削除）
│       │   ├── SlidePreview.tsx     # プレビュー表示
│       │   └── ExportPanel.tsx      # エクスポート設定パネル
│       └── types/index.ts           # 型定義・アスペクト比定義
└── references/           # 参照資料（Git 管理外）
```

## 実行手順

### 必要環境

- Node.js 20 以上
- npm

> PDF 生成に Puppeteer を使用するため、`npm install` 時に Chromium が自動ダウンロードされます。

### セットアップ & 起動

```bash
cd project

# 依存パッケージのインストール
npm install

# 開発サーバーの起動
npm run dev
```

起動後、ブラウザで http://localhost:3000 を開きます。

### 本番ビルド

```bash
cd project
npm run build
npm run start
```

## 使い方

1. **HTML ファイルを追加する**
   左パネルのドロップゾーンに `.html` ファイルをドラッグ＆ドロップします（複数可）。ファイルは名前順に追加され、同名ファイルはスキップされます。

2. **プレビューを確認する**
   左パネルの一覧からスライドをクリックすると中央にプレビューが表示されます。`←` `→`（または `↑` `↓`）キーでスライドを切り替えられます。

3. **ページ順を調整する**
   左パネルの一覧をドラッグ＆ドロップして並べ替えると、その順番が PDF のページ順になります。不要なスライドは個別削除・全削除も可能です。

4. **エクスポート設定をする**
   右パネルでアスペクト比（`16:9` / `4:3` / `A4 縦` / `A4 横`）と出力ファイル名を設定します。

5. **PDF を出力する**
   「PDF エクスポート」ボタンを押すと、全スライドが 1 つの PDF に結合されてダウンロードされます。Chrome / Edge では保存先を選ぶネイティブダイアログが表示されます。

### HTML スライドの作り方のヒント

- 1 ファイル = 1 スライド（= PDF の 1 ページ）として扱われます
- 1920×1080 のビューポートでレンダリングされるため、このサイズを前提にデザインすると 16:9 できれいに出力されます
- Google Fonts などの外部リソースは読み込み完了を待ってから PDF 化されます（最大 10 秒）
- 一度にエクスポートできるのは最大 100 枚です

## Vercel へのデプロイ

Next.js アプリがリポジトリ直下ではなく `project/` 配下にあるため、**Vercel の Project Settings で Root Directory を `project` に設定する必要があります**。未設定の場合、Vercel が Next.js を検出できず以下のエラーになります。

> No Output Directory named "public" found after the Build completed.

### 設定手順

1. Vercel ダッシュボード → 対象プロジェクト → **Settings** → **Build and Deployment**
2. **Root Directory** に `project` を入力して保存
3. 再デプロイ

### PDF 生成（Puppeteer）について

Vercel のサーバーレス環境ではフル版 Chromium が使えないため、`VERCEL` 環境変数の有無で自動的に切り替わります。

- **ローカル**: フル版 `puppeteer` 同梱の Chrome を使用
- **Vercel**: `puppeteer-core` + `@sparticuz/chromium`（サーバーレス用軽量 Chromium）を使用

API ルートの `maxDuration` は 60 秒に設定しています。スライド枚数が多い場合は Hobby プランの実行時間上限に注意してください。

## npm スクリプト（`project/` 内で実行）

| コマンド | 説明 |
| --- | --- |
| `npm run dev` | 開発サーバー起動（Turbopack） |
| `npm run build` | 本番ビルド |
| `npm run start` | 本番サーバー起動 |
| `npm run lint` | Lint 実行 |
