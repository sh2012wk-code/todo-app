// HTTPリクエストの振り分け

const http = require("http");

// sqlite3のDatabaseSyncをインポートする
const { DatabaseSync } = require("node:sqlite");
const db = new DatabaseSync("todos.db");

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

//ルーティングの処理

//GETリクエストの処理
if (
  req.method === "GET" &&
  req.url === "/api/todos"
) {
  getTodos(res, db, sendJson);

    //POSTリクエストの処理
} else if (
  req.method === "POST" &&
  req.url === "/api/todos"
) {
  createTodo(req, res, db, sendJson);

  // PUTリクエストの処理
  } else if (
    req.method === "PUT" &&
    req.url.startsWith("/api/todos/")
  ) {
    updateTodo(req, res, db, sendJson);

  // PATCHリクエストの処理
  } else if (
    req.method === "PATCH" &&  // PATCHかを確認
    req.url.startsWith("/api/todos/") &&  // URLが/api/todos/で始まるかを確認
    req.url.endsWith("/completed")  // URLが/completedで終わるかを確認
  ) {
    updateTodoCompleted(req, res, db, sendJson);  //全てを満たした時にupdateTodoCompleted関数を呼び出す

  // DELETEリクエストの処理
  } else if (
    req.method === "DELETE" &&
    req.url.startsWith("/api/todos/")
  ) {
    deleteTodo(req, res, db, sendJson);

  //それ以外のリクエストは404 Not Foundを返す
  } else {
    sendJson(res, 404, {
      error: "Todo not found"
    }); 
  }

});

server.listen(3000);