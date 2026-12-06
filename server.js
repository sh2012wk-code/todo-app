
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const { initializeDatabase } = require("./dbInit");
const { createServer } = require("./appServer");

// データベースの保存先を設定
const DB_DIR = process.env.RAILWAY_VOLUME_MOUNT_PATH || __dirname;
const DB_PATH = path.join(DB_DIR, "todos.db");

// DB接続・初期化
const db = new DatabaseSync(DB_PATH);
initializeDatabase(db);

// HTTPサーバーを生成
const server = createServer(db);

// ポート番号を設定
const PORT = Number(process.env.PORT) || 3000;

// HTTPサーバーを起動
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
