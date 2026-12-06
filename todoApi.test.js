
const test = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { once } = require("node:events");

const { initializeDatabase } = require("./dbInit");
const { createServer } = require("./appServer");
const { MAX_TITLE_LENGTH } = require("./todoValidation");

// テスト専用DBを生成・初期化する共通関数
function createTestDatabase() {
  const db = new DatabaseSync(":memory:");

  try {
    // テーブルを初期化
    initializeDatabase(db);

    // 初期化済みのDBを返す
    return db;

  } catch (error) {
    // 初期化に失敗した場合はDB接続を終了
    db.close();

    // 発生したエラーを呼び出し元に伝える
    throw error;
  }
}

// テスト専用サーバーを生成・起動する共通関数
async function startTestServer(db) {
  // HTTPサーバーを生成
  const server = createServer(db);

  try {
    // サーバーを起動して完了を待つ
    server.listen(0, "127.0.0.1");
    await once(server, "listening");

    // 接続先URLを作成
    const port = server.address().port;
    const baseUrl = `http://127.0.0.1:${port}`;

    // サーバーと接続先URLを返す
    return { server, baseUrl };

  } catch (error) {
    // 起動処理に失敗した場合はサーバーを停止
    if (server.listening) {
      const closed = once(server, "close");
      server.close();
      await closed;
    }

    // 発生したエラーを呼び出し元に伝える
    throw error;
  }
}

// テスト専用サーバーとDBを終了する共通関数
async function closeTestEnvironment(server, db) {
  try {
    // サーバーを停止して終了を待つ
    if (server?.listening) {
      const closed = once(server, "close");
      server.close();
      await closed;
    }
  } finally {
    // DB接続を終了
    db.close();
  }
}

// テスト用のTodoを登録する共通関数
function seedTodos(db, todos) {
  // INSERT文を準備
  const statement = db.prepare(
    "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
  );

  // 配列内のTodoを順番に登録
  for (const todo of todos) {
    statement.run(todo.id, todo.title, todo.completed);
  }
}

// テスト専用サーバーの起動・ポート割り当て・正常終了を検証
test("テスト専用サーバーを起動・終了できる", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;
  
  try {
    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;

    // 起動状態とポート番号を検証
    assert.equal(server.listening, true);
    assert.ok(server.address().port > 0);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
  // サーバーの停止を検証
  assert.equal(server.listening, false);
});

// テストコード1
// Todoが存在しない場合のHTTPステータス・Content-Type・空配列の取得を検証
test("GET /api/todosで空配列を取得できる", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;

  try {
    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // GETリクエストを送信
    const response = await fetch(`${baseUrl}/api/todos`);

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // レスポンスのJSONを取得
    const todos = await response.json();

    // 空配列が返されることを検証
    assert.deepEqual(todos, []);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
});

// テストコード2
// 登録済みTodoの取得件数・各項目の値・HTTPレスポンスを検証
test("GET /api/todosで登録済みのTodoを取得できる", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;

  try {
    // テスト用のTodoを2件登録
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 },
      { id: 2, title: "本を読む", completed: 1 }
    ]);

    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // GETリクエストを送信
    const response = await fetch(`${baseUrl}/api/todos`);

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // レスポンスのJSONを取得
    const todos = await response.json();

    // 取得件数を検証
    assert.equal(todos.length, 2);

    // ID順に並べ替えて取得内容を検証
    todos.sort((a, b) => a.id - b.id);

    assert.deepEqual(todos, [
      { id: 1, title: "牛乳を買う", completed: 0 },
      { id: 2, title: "本を読む", completed: 1 }
    ]);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
});

// テストコード3
// Todoの新規登録・HTTPレスポンス・DBへの保存内容・完了状態の初期値を検証
test("POST /api/todosでTodoを正常に登録できる", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;

  try {
    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // POSTリクエストを送信
    const response = await fetch(`${baseUrl}/api/todos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: "牛乳を買う"
      })
    });

    // レスポンスのJSONを取得
    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 201);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // レスポンスの内容を検証
    assert.equal(result.id, 1);
    assert.equal(result.title, "牛乳を買う");

    // 登録されたデータをDBから直接取得
    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 登録件数と保存内容を検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, result.id);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
});

// テストコード4
// タイトルの更新・HTTPレスポンス・更新対象以外のデータが保持されることを検証
test("PUT /api/todos/:idでタイトルを正常に更新できる", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;

  try {
    // テスト用のTodoを2件登録
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 },
      { id: 2, title: "本を読む", completed: 1 }
    ]);

    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // PUTリクエストを送信
    const response = await fetch(`${baseUrl}/api/todos/1`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: "パンを買う"
      })
    });

    // レスポンスのJSONを取得
    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // レスポンスの内容を検証
    assert.equal(result.id, 1);
    assert.equal(result.title, "パンを買う");

    // 更新後のデータをDBから直接取得
    const todos = db.prepare(
      "SELECT * FROM todos ORDER BY id"
    ).all();

    // データの件数を検証
    assert.equal(todos.length, 2);

    // 更新対象のTodoを検証
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "パンを買う");
    assert.equal(todos[0].completed, 0);

    // 更新対象以外のTodoを検証
    assert.equal(todos[1].id, 2);
    assert.equal(todos[1].title, "本を読む");
    assert.equal(todos[1].completed, 1);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
});

// テストコード5
// 完了状態の更新・HTTPレスポンス・既存データの保持を検証
test("PATCH /api/todos/:id/completedで完了状態に更新できる", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;

  try {
    // テスト用のTodoを2件登録
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 },
      { id: 2, title: "本を読む", completed: 0 }
    ]);
    
    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // PATCHリクエストを送信
    const response = await fetch(`${baseUrl}/api/todos/1/completed`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        completed: true
      })
    });

    // レスポンスのJSONを取得
    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // レスポンスの内容を検証
    assert.equal(result.id, 1);
    assert.equal(result.completed, true);

    // 更新後のデータをDBから直接取得
    const todos = db.prepare(
      "SELECT * FROM todos ORDER BY id"
    ).all();

    // データの件数を検証
    assert.equal(todos.length, 2);

    // 更新対象のTodoを検証
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 1);

    // 更新対象以外のTodoを検証
    assert.equal(todos[1].id, 2);
    assert.equal(todos[1].title, "本を読む");
    assert.equal(todos[1].completed, 0);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
});

// テストコード6
// 未完了状態への更新・HTTPレスポンス・既存データの保持を検証
test("PATCH /api/todos/:id/completedで未完了状態に更新できる", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;

  try {
    // 完了済みのTodoを2件登録
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 1 },
      { id: 2, title: "本を読む", completed: 1 }
    ]);

    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // PATCHリクエストを送信
    const response = await fetch(`${baseUrl}/api/todos/1/completed`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        completed: false
      })
    });

    // レスポンスのJSONを取得
    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // レスポンスの内容を検証
    assert.equal(result.id, 1);
    assert.equal(result.completed, false);

    // 更新後のデータをDBから直接取得
    const todos = db.prepare(
      "SELECT * FROM todos ORDER BY id"
    ).all();

    // データの件数を検証
    assert.equal(todos.length, 2);

    // 更新対象のTodoを検証
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

    // 更新対象以外のTodoを検証
    assert.equal(todos[1].id, 2);
    assert.equal(todos[1].title, "本を読む");
    assert.equal(todos[1].completed, 1);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
});

// テストコード7
// Todoの削除・HTTPレスポンス・削除対象以外のデータの保持を検証
test("DELETE /api/todos/:idでTodoを正常に削除できる", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;

  try {
    // テスト用のTodoを2件登録
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 },
      { id: 2, title: "本を読む", completed: 1 }
    ]);

    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // DELETEリクエストを送信
    const response = await fetch(`${baseUrl}/api/todos/1`, {
      method: "DELETE"
    });

    // HTTPステータスを検証
    assert.equal(response.status, 204);

    // レスポンスボディが空であることを検証
    const body = await response.text();
    assert.equal(body, "");

    // 削除後のデータをDBから直接取得
    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 削除後の件数を検証
    assert.equal(todos.length, 1);

    // 削除対象以外のデータの保持を検証
    assert.equal(todos[0].id, 2);
    assert.equal(todos[0].title, "本を読む");
    assert.equal(todos[0].completed, 1);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
});

// テストコード8
// 空文字のタイトルに対するエラーレスポンスと既存データの保持を検証
test("POST /api/todosで空文字のタイトルを指定した場合は400を返す", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;

  try {
    // テスト用のTodoを登録
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // 空文字のタイトルを送信
    const response = await fetch(`${baseUrl}/api/todos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: ""
      })
    });

    // レスポンスのJSONを取得
    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 400);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラーメッセージを検証
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    // リクエスト処理後のデータを取得
    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 不正なデータが登録されていないことを検証
    assert.equal(todos.length, 1);

    // 既存データが変更されていないことを検証
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
});

// テストコード9
// 最大文字数超過に対するエラーレスポンスと既存データの保持を検証
test("POST /api/todosで最大文字数を超えた場合は400を返す", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;

  try {
    // テスト用のTodoを登録
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // 最大文字数を超えるタイトルを作成
    const title = "a".repeat(MAX_TITLE_LENGTH + 1);

    // 不正なタイトルを送信
    const response = await fetch(`${baseUrl}/api/todos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: title
      })
    });

    // レスポンスのJSONを取得
    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 400);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラーメッセージを検証
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    // リクエスト処理後のデータを取得
    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 不正なデータが登録されていないことを検証
    assert.equal(todos.length, 1);

    // 既存データが変更されていないことを検証
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
});

// テストコード10
// 不正なJSONに対するエラーレスポンスと既存データの保持を検証
test("POST /api/todosで不正なJSONを送信した場合は400を返す", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;

  try {
    // テスト用のTodoを登録
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // 不正なJSON文字列を送信
    const response = await fetch(`${baseUrl}/api/todos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: '{"title":"パンを買う"'
    });

    // レスポンスのJSONを取得
    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 400);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラーメッセージを検証
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    // リクエスト処理後のデータを取得
    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
});

// テストコード11
// 不正な完了状態に対するエラーレスポンスと既存データの保持を検証
test("PATCH /api/todos/:id/completedで真偽値以外を指定した場合は400を返す", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;

  try {
    // テスト用のTodoを登録
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // 真偽値ではなく文字列を送信
    const response = await fetch(`${baseUrl}/api/todos/1/completed`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        completed: "true"
      })
    });

    // レスポンスのJSONを取得
    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 400);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラーメッセージを検証
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    // リクエスト処理後のデータを取得
    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
});


// テストコード12
// 存在しないIDのタイトル更新に対するエラーレスポンスと既存データの保持を検証
test("PUT /api/todos/:idで存在しないIDを指定した場合は404を返す", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;

  try {
    // テスト用のTodoを登録
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // 存在しないIDにPUTリクエストを送信
    const response = await fetch(`${baseUrl}/api/todos/999`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: "パンを買う"
      })
    });

    // レスポンスのJSONを取得
    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 404);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラーメッセージを検証
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    // リクエスト処理後のデータを取得
    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
});

// テストコード13
// 存在しないIDの完了状態更新に対するエラーレスポンスと既存データの保持を検証
test("PATCH /api/todos/:id/completedで存在しないIDを指定した場合は404を返す", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;

  try {
    // テスト用のTodoを登録
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // 存在しないIDにPATCHリクエストを送信
    const response = await fetch(`${baseUrl}/api/todos/999/completed`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        completed: true
      })
    });

    // レスポンスのJSONを取得
    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 404);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラーメッセージを検証
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    // リクエスト処理後のデータを取得
    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
});

// テストコード14
// 存在しないIDの削除に対するエラーレスポンスと既存データの保持を検証
test("DELETE /api/todos/:idで存在しないIDを指定した場合は404を返す", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;

  try {
    // テスト用のTodoを登録
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // 存在しないIDにDELETEリクエストを送信
    const response = await fetch(`${baseUrl}/api/todos/999`, {
      method: "DELETE"
    });

    // レスポンスのJSONを取得
    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 404);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラーメッセージを検証
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    // リクエスト処理後のデータを取得
    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
});

// テストコード15
// 存在しないURLに対するエラーレスポンスと既存データの保持を検証
test("GET /api/unknownで存在しないURLを指定した場合は404を返す", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;

  try {
    // テスト用のTodoを登録
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // 存在しないURLにGETリクエストを送信
    const response = await fetch(`${baseUrl}/api/unknown`);

    // レスポンスのJSONを取得
    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 404);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラーメッセージを検証
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    // リクエスト処理後のデータを取得
    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
});

// テストコード16
// リクエストボディのサイズ超過に対するエラーレスポンスと既存データの保持を検証
test("POST /api/todosでボディサイズの上限を超えた場合は413を返す", async () => {
  // テスト専用DBを生成・初期化
  const db = createTestDatabase();
  let server;

  try {
    // テスト用のTodoを登録
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

    // テスト専用サーバーを起動
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // サイズ上限を超えるリクエストボディを作成
    const body = JSON.stringify({
      title: "パンを買う",
      padding: "a".repeat(10 * 1024)
    });

    // ボディのサイズが上限を超えていることを確認
    assert.ok(Buffer.byteLength(body, "utf8") > 10 * 1024);

    // サイズ上限を超えるPOSTリクエストを送信
    const response = await fetch(`${baseUrl}/api/todos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: body,
      signal: AbortSignal.timeout(5000)
    });

    // レスポンスのJSONを取得
    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 413);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラーメッセージを検証
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    // リクエスト処理後のデータを取得
    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    // テスト環境を終了
    await closeTestEnvironment(server, db);
  }
});
