# 遊戯倶楽部 - 将棋道場 VRM版

Google AI Studio Build とローカル環境で扱うためのプロジェクトです。

## プロジェクトのアップロード

このリポジトリには、元のZIPに含まれる全ファイルをルート構成を保ったまま追加してください。特に index.html、public/assets/（hero.vrm と aistudio/）、server/、src/、server.ts、vite.config.ts、package.json、bun.lock、tsconfig.json が必要です。

## Google AI Studio

1. https://aistudio.google.com/ の Build を開きます。
2. Import from GitHub からこのリポジトリを選択します。
3. インポート後、依存関係のインストールとプレビュー起動を確認します。
4. 必要な場合のみ Secrets に GEMINI_API_KEY を設定します。APIキーをGitHubへコミットしないでください。

## ローカル起動

Node.js 20 以降を推奨します。

```bash
npm install
npm run dev
```

本番ビルド・サーバー起動:

```bash
npm run build
npm start
```

インポート後は AI_STUDIO_CHECK_PROMPT.md の指示に従い、既存画面・オンライン対局・ランキング・VRMアセットを保持したまま、起動とビルドを確認してください。

注意: このREADMEだけではアプリ本体は完成しません。ZIP内のプロジェクトファイル一式がリポジトリに追加されていることを確認してください。
