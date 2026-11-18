
const http = require("http");
const fs = require("node:fs");
const path = require("node:path");

const DIST_DIR = path.join(__dirname, "dist");

// sqlite3のDatabaseSyncをインポートする
const { DatabaseSync } = require("node:sqlite");

const DB_DIR = process.env.RAILWAY_VOLUME_MOUNT_PATH || __dirname;
const DB_PATH = path.join(DB_DIR, "todos.db");

const db = new DatabaseSync(DB_PATH);


db.exec(`
  CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0
  );
`);


// todoHandlers.jsからgetTodos関数をインポートする
const { getTodos,
        createTodo,
        updateTodo,
        deleteTodo,
        updateTodoCompleted 
} = require("./todoHandlers");



// JSON形式でレスポンスを返す関数
function sendJson(res, statusCode, data) {

  res.statusCode = statusCode;

  res.setHeader(
    "Content-Type",
    "application/json; charset=utf-8"
  );

  res.end(JSON.stringify(data));
}

// サーバーを作る
const server = http.createServer((req, res) => {

    res.setHeader(
    "Access-Control-Allow-Origin",
    "*"
  );

  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type"
  );

  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS"
  );

  if (req.method === "OPTIONS") {
    res.end();
    return;
  }

  const pathname = new URL(req.url, "http://localhost").pathname;
//ルーティングの処理

//GETリクエストの処理
if (
  req.method === "GET" &&
  pathname === "/api/todos"
) {
  getTodos(res, db, sendJson);

    //POSTリクエストの処理
} else if (
  req.method === "POST" &&
  pathname === "/api/todos"
) {
  createTodo(req, res, db, sendJson);

  // PUTリクエストの処理
  } else if (
    req.method === "PUT" &&
    pathname.startsWith("/api/todos/")
  ) {
    updateTodo(req, res, db, sendJson);

  // PATCHリクエストの処理
  } else if (
    req.method === "PATCH" &&  // PATCHかを確認
    pathname.startsWith("/api/todos/") &&  // URLが/api/todos/で始まるかを確認
    pathname.endsWith("/completed")  // URLが/completedで終わるかを確認
  ) {
    updateTodoCompleted(req, res, db, sendJson);  //全てを満たした時にupdateTodoCompleted関数を呼び出す

  // DELETEリクエストの処理
  } else if (
    req.method === "DELETE" &&
    pathname.startsWith("/api/todos/")
  ) {
    deleteTodo(req, res, db, sendJson);

  // GET / でindex.htmlを返す
  } else if (
    req.method === "GET" &&
    pathname === "/"
  ) { // ルートパスにアクセスされた場合、index.htmlを返す
    const filePath = path.join(DIST_DIR, "index.html");
// index.htmlを読み込む => エラー処理
    fs.readFile(filePath, (err, html) => {
      if (err) {
        sendJson(res, 500, {
          error: "HTMLの読み込みに失敗しました"
        });
        return;
      }
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.statusCode = 200;
      res.end(html); // index.htmlをブラウザに返す
    });

  // JavaScriptとCSSを配信する
  } else if (
    req.method === "GET" &&
    pathname.startsWith("/assets/") //assetsへのアクセスか確認
  ) {
    const fileName = pathname.slice("/assets/".length); //ファイル名を取得

    // assets内のJS・CSSファイルだけを許可する
    if (!/^[a-zA-Z0-9._-]+\.(js|css)$/.test(fileName)) {
      sendJson(res, 404, { error: "File not found" });
      return;
    }
    // assetsディレクトリ内のファイルパスを作成
    const filePath = path.join(DIST_DIR, "assets", fileName);

    fs.readFile(filePath, (err, data) => {
      if (err) {
        sendJson(res, err.code === "ENOENT" ? 404 : 500, {
          error: "ファイルを読み込めませんでした"
        });
        return;
      }

    const contentType = fileName.endsWith(".css")
      ? "text/css; charset=utf-8"
      : "text/javascript; charset=utf-8";

    // ファイルをブラウザへ返す
    res.statusCode = 200;
    res.setHeader("Content-Type", contentType);
    res.end(data);

  }); // fs.readFileのコールバックを閉じる

// それ以外のリクエストは404 Not Foundを返す
  } else {
    sendJson(res, 404, {
      error: "Todo not found"
    });
  }
});


const PORT = Number(process.env.PORT) || 3000;

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
