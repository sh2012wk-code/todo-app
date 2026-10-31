# Todo App

JavaScript・Node.js・SQLiteを使用して作成したTodo管理Webアプリです。

フロントエンドからFetch APIでサーバーにHTTPリクエストを送信し、SQLiteでTodoデータを管理。

Todoの追加・一覧表示・編集・削除・完了状態の切り替えに対応。

## 主な機能

- Todoの一覧表示
- Todoの新規追加
- Todoのタイトル編集
- Todoの削除
- チェックボックスによる完了・未完了の切り替え
- 完了したTodoのタイトルに取り消し線を表示
- 入力内容のバリデーション
- APIエラー・通信エラーのメッセージ表示

## 使用技術

### フロントエンド
- HTML
- CSS
- JavaScript
- Fetch API
- Vite

### バックエンド
- Node.js
- Node.js標準のHTTPモジュール(node:http)


### データベース
- SQLite
- Node.js標準のSQLiteモジュール(node:sqlite)

### 開発・バージョン管理
- Visual Studio Code
- npm
- Git / GitHub

## 起動方法

### 必要な環境

- Node.js（動作確認環境：v26.13.0）
- npm（動作確認環境：11.20.0）

### 1. プロジェクトを開く

Visual Studio Codeなどのエディターで `todo-app` フォルダーを開きます。

以降のコマンドは、このフォルダーのターミナルで実行します。

### 2. 必要なパッケージをインストールする

初回、または依存パッケージが変更されたときに実行します。

```bash
npm install
```

### 3. APIサーバーを起動する

```bash
npm start
```

APIサーバーは `http://localhost:3000` で動作します。すでに起動している場合は、再実行する必要はありません。

### 4. フロントエンドを起動する

APIサーバーを起動したまま、別のターミナルで実行します。

```bash
npm run dev
```

ターミナルに表示されたURL（通常は `http://localhost:5173/`）をブラウザーで開きます。

### 5. サーバーを停止する

APIサーバーとViteを起動した各ターミナルで、それぞれ `Ctrl + C` を押します。

### ビルドと動作確認

公開用のファイルを生成します。

```bash
npm run build
```

生成されたファイルは `dist` フォルダーに出力されます。

ビルドした画面を手元で確認するには、次を実行します。

```bash
npm run preview
```

APIサーバーも起動した状態で、表示されたURL（通常は `http://localhost:4173/`）を開きます。プレビューはローカルでの確認用です。



## 開発目的

JavaScript・Node.jsを使ったWebアプリケーション開発の学習を目的として制作しました。

HTTP通信、REST API、データベース操作、入力チェックなど、Web開発に必要な基本的な技術を実践しています。

