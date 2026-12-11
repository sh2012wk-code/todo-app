/**
 * HTTPサーバーの生成・リクエストの振り分け
 *
 * HTTPサーバーの生成、CORS設定、APIルーティング、
 * JSONレスポンスの生成、静的ファイルの配信を担当する。
 */

const http = require("http");
const fs = require("node:fs");
const path = require("node:path");

const {
  getTodos,
  createTodo,
  updateTodo,
  deleteTodo,
  updateTodoCompleted
} = require("./todoHandlers");

// ビルド成果物を格納するdistディレクトリのパス
const DIST_DIR = path.join(__dirname, "dist");


// ========================================
// 共通レスポンス処理
// ========================================

// JavaScriptの値をJSON文字列に変換してレスポンスを返す
function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;

  res.setHeader(
    "Content-Type",
    "application/json; charset=utf-8"
  );

  res.end(JSON.stringify(data));
}


// ========================================
// HTTPサーバーの生成
// ========================================

// 引数で受け取ったDBを使用してHTTPサーバーを生成する
function createServer(db) {
  return http.createServer((req, res) => {

    // ========================================
    // CORS設定
    // ========================================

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

    // プリフライトリクエストなどのOPTIONSリクエストに応答する
    if (req.method === "OPTIONS") {
      res.end();
      return;
    }

    // リクエストURLからクエリ文字列を除いたパスを取得する
    const pathname = new URL(req.url, "http://localhost").pathname;


    // ========================================
    // APIルーティング
    // ========================================

    // GET /api/todos：Todo一覧取得
    if (
      req.method === "GET" &&
      pathname === "/api/todos"
    ) {
      getTodos(res, db, sendJson);

    // POST /api/todos：Todo新規登録
    } else if (
      req.method === "POST" &&
      pathname === "/api/todos"
    ) {
      createTodo(req, res, db, sendJson);

    // PUT /api/todos/:id：Todoタイトル更新
    } else if (
      req.method === "PUT" &&
      pathname.startsWith("/api/todos/")
    ) {
      updateTodo(req, res, db, sendJson);

    // PATCH /api/todos/:id/completed：Todo完了状態更新
    } else if (
      req.method === "PATCH" &&
      pathname.startsWith("/api/todos/") &&
      pathname.endsWith("/completed")
    ) {
      updateTodoCompleted(req, res, db, sendJson);

    // DELETE /api/todos/:id：Todo削除
    } else if (
      req.method === "DELETE" &&
      pathname.startsWith("/api/todos/")
    ) {
      deleteTodo(req, res, db, sendJson);


    // ========================================
    // 静的ファイルの配信
    // ========================================

    // GET /：ビルド済みのindex.htmlを配信する
    } else if (
      req.method === "GET" &&
      pathname === "/"
    ) {
      const filePath = path.join(DIST_DIR, "index.html");

      fs.readFile(filePath, (err, html) => {
        if (err) {
          sendJson(res, 500, {
            error: "HTMLの読み込みに失敗しました"
          });
          return;
        }

        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.statusCode = 200;
        res.end(html);
      });

    // GET /assets/：ビルド済みのJavaScript・CSSを配信する
    } else if (
      req.method === "GET" &&
      pathname.startsWith("/assets/")
    ) {
      const fileName = pathname.slice("/assets/".length);

      // ファイル名に使用できる文字と拡張子を制限する
      if (!/^[a-zA-Z0-9._-]+\.(js|css)$/.test(fileName)) {
        sendJson(res, 404, { error: "File not found" });
        return;
      }

      const filePath = path.join(DIST_DIR, "assets", fileName);

      fs.readFile(filePath, (err, data) => {
        if (err) {
          // ファイルが存在しない場合は404、それ以外は500を返す
          sendJson(res, err.code === "ENOENT" ? 404 : 500, {
            error: "ファイルを読み込めませんでした"
          });
          return;
        }

        // ファイルの拡張子に応じてContent-Typeを設定する
        const contentType = fileName.endsWith(".css")
          ? "text/css; charset=utf-8"
          : "text/javascript; charset=utf-8";

        res.statusCode = 200;
        res.setHeader("Content-Type", contentType);
        res.end(data);
      });


    // ========================================
    // 未定義のリクエストへの応答
    // ========================================

    } else {
      sendJson(res, 404, {
        error: "Todo not found"
      });
    }
  });
}


// ========================================
// モジュールの公開
// ========================================

module.exports = { createServer };
