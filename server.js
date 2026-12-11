/**
 * アプリケーションのエントリーポイント
 *
 * データベースの保存先設定、接続・初期化、
 * HTTPサーバーの生成・起動を担当する。
 */

const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const { initializeDatabase } = require("./dbInit");
const { createServer } = require("./appServer");


// ========================================
// データベースの保存先設定
// ========================================

// RailwayではVolumeを使用し、ローカル環境では現在のファイルのディレクトリを使用する
const DB_DIR = process.env.RAILWAY_VOLUME_MOUNT_PATH || __dirname;
const DB_PATH = path.join(DB_DIR, "todos.db");


// ========================================
// データベースの接続・初期化
// ========================================

const db = new DatabaseSync(DB_PATH);
initializeDatabase(db);


// ========================================
// HTTPサーバーの生成
// ========================================

// 接続済みのDBを渡してHTTPサーバーを生成する
const server = createServer(db);


// ========================================
// HTTPサーバーの起動
// ========================================

// 環境変数でポート番号を指定し、未設定時は3000を使用する
const PORT = Number(process.env.PORT) || 3000;

// すべてのIPv4ネットワークインターフェースでリクエストを受け付ける
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
