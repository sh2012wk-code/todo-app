# Todo App

JavaScript・Node.js・SQLiteを使用したTodo管理Webアプリケーションです。

Todoの登録・一覧表示・編集・削除・完了状態の切り替えに対応しています。

**開発状況：主要機能実装済み**

基本機能の実装、自動テスト、CI、デプロイ時の動作確認まで完了しています。

## 開発目的

Webアプリケーションの基本的な仕組みを理解することを目的として制作しました。

特に、ブラウザからのHTTPリクエスト、APIによる処理、データベース操作、レスポンスの返却、画面への反映という一連の流れの理解を重視しています。

また、自動テスト・CI・デプロイを導入し、実装から品質管理、公開環境での動作確認までの開発工程を実践しました。

## 画面イメージ

![Todoアプリの操作画面](docs/images/todo-main.png)

Todoの登録・編集・削除・完了状態の切り替えが可能です。

## 主な機能

- Todoの一覧表示・新規登録
- Todoのタイトル編集・削除
- 完了・未完了状態の切り替え
- 完了したTodoの取り消し線表示
- 入力内容のバリデーション
- APIエラー・通信エラーのメッセージ表示

## 使用技術

| 分類 | 使用技術 |
|---|---|
| フロントエンド | HTML / CSS / JavaScript / Fetch API |
| フロントエンド開発環境 | Vite |
| バックエンド | Node.js / node:http |
| データベース | SQLite / node:sqlite |
| テスト | node:test / node:assert/strict |
| CI | GitHub Actions |
| デプロイ | Railway |
| バージョン管理 | Git / GitHub |
| 開発環境 | Visual Studio Code / npm |

## システム構成

```mermaid
flowchart TD
    A["ブラウザ / HTML・CSS・JavaScript"]
    B["HTTPサーバー / appServer.js"]
    C["API処理 / todoHandlers.js"]
    D["入力値検証 / todoValidation.js"]
    E["DB操作 / todoRepository.js"]
    F[("SQLite")]

    A <-->|HTTP / JSON| B
    B <--> C
    C <--> D
    C <--> E
    E <--> F
```

### ディレクトリ構成（主要ファイル）

```text
todo-app/
├── .github/workflows/
│   └── ci.yml
├── index.html
├── style.css
├── script.js
├── server.js
├── appServer.js
├── todoHandlers.js
├── todoRepository.js
├── todoValidation.js
├── dbInit.js
├── dbInit.test.js
├── todoApi.test.js
├── todoRepository.test.js
├── todoValidation.test.js
├── vite.config.mjs
├── package.json
└── README.md
```

## 技術的な工夫

### 1. HTTP通信とREST APIの実装

Webフレームワークを使用せず、Node.js標準のHTTPモジュールを用いてAPIを構築しました。

GET・POST・PUT・PATCH・DELETEの使い分けや、HTTPステータスコード、JSONによるデータの送受信を学習しました。

### 2. 処理の責務分離

HTTPサーバー、API処理、DB操作、入力値検証をそれぞれ独立したファイルに分離しました。

処理の役割を明確にすることで、可読性・保守性・テストのしやすさを向上させています。

### 3. バリデーションとエラーハンドリング

- 入力値のデータ型・空白・文字数の検証
- 不正なJSONやIDへの対応
- リクエストボディのサイズ制限
- HTTPステータスコードによるエラーの分類
- SQLプレースホルダーによるSQL文と入力値の分離

正常系だけでなく、異常系の処理も考慮して実装しています。

### 4. 開発環境と本番環境の分離

開発環境ではViteのプロキシ機能を使用し、APIリクエストをNode.jsへ転送します。

本番環境では、Viteでビルドした静的ファイルとAPIをNode.jsの単一サーバーから提供します。

APIの接続先を相対URLに統一し、環境ごとの接続先の書き換えを不要にしました。

### 5. データの永続化とDB初期化

Railwayへのデプロイ時にはVolumeを利用し、再デプロイ後もSQLiteのデータが保持される構成を実装しました。

初回デプロイ時に発生したテーブル未作成エラーに対しては、サーバー起動時に必要なテーブルを自動作成する処理を追加しました。

## テスト・品質管理

Node.js標準のテストランナーとアサーションモジュールを使用し、単体テストおよびAPI結合テストを実装しています。

| テスト対象 | 件数 |
|---|---:|
| 入力バリデーション | 5 |
| DB初期化 | 2 |
| Repository・CRUD処理 | 10 |
| API結合テスト | 17 |
| **合計** | **34** |

SQLiteのインメモリDBを使用することで、アプリケーションの実データに影響を与えないテスト環境を構築しています。

### CI・開発フロー

GitHub Actionsにより、mainへのpush時およびPull Requestの作成・更新時に、以下の処理を自動実行します。

- JavaScriptの構文チェック
- 依存パッケージのインストール
- 自動テスト
- Viteによる本番用ビルド

機能追加や主要な改修では、作業ブランチの作成、Pull Request、CIによる検証を経てmainへマージする開発フローを実践しています。

全34件の自動テストおよびビルドの成功を確認済みです。

なお、現在はブランチ保護ルールによる強制ではなく、CIの成功を手動で確認してマージしています。

## デプロイ実績

Railwayへのデプロイを実施し、以下の動作を確認しました。

- フロントエンドの配信
- API通信・CRUD処理
- SQLiteへのデータ保存
- 再デプロイ後のデータ保持

現在は学習・動作確認を終え、Railway上での稼働を停止しています。

## API仕様

| メソッド | エンドポイント | 処理内容 | 正常時 |
|---|---|---|---|
| GET | `/api/todos` | Todo一覧取得 | 200 |
| POST | `/api/todos` | Todo新規登録 | 201 |
| PUT | `/api/todos/:id` | タイトル更新 | 200 |
| PATCH | `/api/todos/:id/completed` | 完了状態更新 | 200 |
| DELETE | `/api/todos/:id` | Todo削除 | 204 |

### リクエスト・レスポンス例

`POST /api/todos`

リクエスト：

```json
{
  "title": "買い物"
}
```

レスポンス（201 Created）：

```json
{
  "id": 5,
  "title": "買い物"
}
```

### エラーレスポンス

| ステータス | 内容 |
|---|---|
| 400 Bad Request | 入力値・JSON形式の不正 |
| 404 Not Found | 指定したTodoやAPIが存在しない |
| 413 Payload Too Large | リクエストサイズの上限超過 |
| 500 Internal Server Error | サーバー内部エラー |

タイトルの文字数は1〜50文字、リクエストボディのサイズ上限は10KiBとしています。

## セットアップ

### 動作確認環境

- Node.js：v26.15.0
- npm：11.21.3

### 1. リポジトリの取得

```bash
git clone https://github.com/sh2012wk-code/todo-app.git
cd todo-app
npm ci
```

### 2. APIサーバーの起動

```bash
npm start
```

### 3. フロントエンドの起動

別のターミナルで実行します。

```bash
npm run dev
```

ブラウザで `http://localhost:5173/` を開きます。

### 4. テスト・ビルド

```bash
npm test
npm run build
```

### 5. 本番相当環境での確認

ビルド後、Viteと既存のAPIサーバーを停止し、Node.jsサーバーを起動します。

```bash
npm start
```

ブラウザで `http://localhost:3000/` を開きます。

## 利用上の注意

本アプリケーションはWeb開発の学習を目的としています。認証・ユーザーごとのデータ管理は実装しておらず、CORSは全オリジンを許可しているため、複数ユーザーによる実運用は想定していません。

## 今後の改善

- TypeScriptへの移行
- フロントエンドのテスト拡充
- コード構成の継続的な改善
- UI・UXの改善
