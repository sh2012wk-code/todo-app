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

### テスト・CI
- Node.js標準のテストランナー（node:test）
- Node.js標準のアサーションモジュール（node:assert/strict）
- GitHub Actions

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

## 開発・デプロイ構成

### 開発環境と本番環境の違い

開発時はViteの開発サーバーを使用し、APIリクエストをプロキシ機能によってNode.jsへ転送します。

本番環境では、Viteでビルドした `dist/` 内のHTML・CSS・JavaScriptをNode.jsから配信します。

この構成により、開発時はViteによる開発効率の向上を図り、本番環境ではNode.jsの単一サーバーでフロントエンドとAPIを提供できるようにしました。

また、APIの接続先を `/api/todos` という相対URLに統一することで、開発環境と本番環境で接続先を書き換える必要がない構成にしています。

### SQLiteの永続化

Railwayでは、再デプロイ後もTodoデータを保持するため、Volumeを `/data` にマウントし、SQLiteのデータベースを `/data/todos.db` に保存しています。

また、初回デプロイ時に `no such table: todos` というエラーが発生したため、Node.js起動時に `CREATE TABLE IF NOT EXISTS` を実行し、必要なテーブルを自動作成する仕組みを追加しました。

### Railwayでの動作確認

以下の項目について、正常動作を確認しました。

- Node.jsからHTML・CSS・JavaScriptを配信
- Todoの取得・追加・編集・完了切り替え・削除
- SQLiteへのデータ保存
- 再デプロイ後のTodoデータ保持
- GitHub Actionsによる構文チェック・自動テスト・ビルド

※ Railwayは学習・動作確認のために使用しており、現在は稼働を停止しています。

## API仕様

APIサーバーのベースURL：`http://localhost:3000`

| HTTPメソッド | エンドポイント | 内容 | 正常時のステータス |
|---|---|---|---|
| GET | `/api/todos` | Todo一覧を取得 | 200 OK |
| POST | `/api/todos` | Todoを新規登録 | 201 Created |
| PUT | `/api/todos/:id` | Todoのタイトルを更新 | 200 OK |
| PATCH | `/api/todos/:id/completed` | 完了状態を更新 | 200 OK |
| DELETE | `/api/todos/:id` | Todoを削除 | 204 No Content |

`:id` には操作対象のTodoのIDを指定します。


### リクエスト・レスポンス例

#### Todoの新規登録（POST）

**エンドポイント**

`POST /api/todos`

**リクエストボディ**

```json
{
  "title": "買い物"
}
```

**レスポンス（201 Created）**

```json
{
  "id": 5,
  "title": "買い物"
}
```

`id` はデータベースによって自動的に割り当てられます。


### エラーレスポンス

APIでエラーが発生した場合、HTTPステータスコードとエラーメッセージを返します。

| ステータス | 内容 |
|---|---|
| 400 Bad Request | JSONの形式が不正、または入力値が不正 |
| 404 Not Found | 指定したTodoまたはエンドポイントが存在しない |
| 413 Payload Too Large | リクエストボディがサイズ上限を超えた |
| 500 Internal Server Error | データベース操作などで内部エラーが発生した |

#### エラーレスポンスの例

不正なJSONを送信した場合（400）：

```json
{
  "error": "Invalid JSON"
}
```

存在しないTodoを指定した場合（404）：

```json
{
  "error": "Todo not found"
}
```

リクエストボディがサイズ上限を超えた場合（413）：

```json
{
  "error": "Request body too large"
}
```

データベース操作で内部エラーが発生した場合（500）：

```json
{
  "error": "Internal server error"
}
```

リクエストボディのサイズ上限は10KiB（10,240バイト）です。

Todoのタイトルは1〜50文字で指定します。


## テスト

Node.js標準のテストランナー（node:test）と
アサーションライブラリ（node:assert/strict）を使用し、
単体テストおよびAPI結合テストを実装しています。

### テスト構成

| テストファイル | 検証内容 | 件数 |
|---|---|---:|
| todoValidation.test.js | 入力バリデーション | 5 |
| dbInit.test.js | DB初期化処理 | 2 |
| todoRepository.test.js | DB操作・CRUD処理 | 10 |
| todoApi.test.js | HTTPサーバー・APIの正常系および異常系 | 17 |
| 合計 | | 34 |

### テスト環境

- SQLiteのインメモリDBを使用
- テストごとに独立したDBを生成
- API結合テストではテスト専用HTTPサーバーを起動
- DB初期化・サーバー起動・終了処理・初期データ登録を共通化
- finallyによるリソースの解放

実際のアプリケーションで使用するDBに影響を与えず、
テストを実行できる構成としています。

### テスト実行方法

全テストを実行する場合：

```bash
npm test
```

API結合テストのみを実行する場合：

```bash
node --test todoApi.test.js
```


## 開発目的

## 開発目的

JavaScript・Node.jsを使ったWebアプリケーション開発の学習を目的として制作しました。

HTTP通信、REST API、データベース操作、入力チェックに加え、自動テスト、CI、デプロイなど、Webアプリケーションの実装から品質管理・公開までの一連の開発工程を実践しています。



## 開発フロー

このプロジェクトでは、GitHubのPull RequestとGitHub Actionsを使用して開発を進めます。

### 1. 作業ブランチの作成

新しい機能の追加や修正は、mainブランチから作成した作業ブランチで行います。


### 2. ローカルでの動作確認

変更後は、次のコマンドで自動テストとビルドを実行します。

- `npm test`：単体テストおよびAPI結合テストを実行
- `npm run build`：Viteのビルドを確認

### 3. Pull Requestの作成

変更内容をコミットしてGitHubにpushし、mainブランチに向けたPull Requestを作成します。

### 4. CIによる自動チェック

GitHub Actionsを使用し、mainブランチへのpush時、
およびmainブランチを対象とするPull Requestの作成・更新時に、
以下の処理を自動実行します。

- JavaScriptの構文チェック
- `npm ci` による依存パッケージのインストール
- `npm test` による自動テスト
- `npm run build` による本番用ビルド

ローカル環境およびGitHub Actions上で、
全34件のテストとビルドの成功を確認しています。

### 5. mainへのマージ

CIがすべて成功したことを確認してから、Pull Requestをmainにマージします。

※ 現在のブランチ保護ルールは強制されていないため、CIの成功確認は手動で行います。
