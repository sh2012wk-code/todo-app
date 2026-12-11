/**
 * Todo APIの結合テスト
 *
 * テスト専用HTTPサーバーとインメモリDBを使用し、
 * HTTPレスポンスとデータベースの状態を検証する。
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { once } = require("node:events");

const { initializeDatabase } = require("./dbInit");
const { createServer } = require("./appServer");
const { MAX_TITLE_LENGTH } = require("./todoValidation");


// ========================================
// テスト環境の共通関数
// ========================================

// 初期化済みのテスト専用DBを生成する
function createTestDatabase() {
  const db = new DatabaseSync(":memory:");

  try {
    initializeDatabase(db);

    return db;

  } catch (error) {
    // 初期化に失敗した場合はDB接続を終了
    db.close();

    throw error;
  }
}

// テスト専用HTTPサーバーを起動し、接続先URLを取得する
async function startTestServer(db) {
  const server = createServer(db);

  try {
    // OSに空きポートを割り当てさせ、起動完了を待つ
    server.listen(0, "127.0.0.1");
    await once(server, "listening");

    const port = server.address().port;
    const baseUrl = `http://127.0.0.1:${port}`;

    return { server, baseUrl };

  } catch (error) {
    // 起動処理に失敗した場合はサーバーを停止
    if (server.listening) {
      const closed = once(server, "close");
      server.close();
      await closed;
    }

    throw error;
  }
}

// HTTPサーバーを停止し、DB接続を終了する
async function closeTestEnvironment(server, db) {
  try {
    // closeイベントの待機を登録してからサーバーを停止する
    if (server?.listening) {
      const closed = once(server, "close");
      server.close();
      await closed;
    }
  } finally {
    // サーバー停止処理の結果にかかわらずDB接続を終了する
    db.close();
  }
}

// テストデータを直接SQLで登録する
function seedTodos(db, todos) {
  const statement = db.prepare(
    "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
  );

  for (const todo of todos) {
    statement.run(todo.id, todo.title, todo.completed);
  }
}


// ========================================
// テスト環境の準備・終了確認
// ========================================

test("テスト専用サーバーを起動・終了できる", async () => {
  const db = createTestDatabase();
  let server;

  try {
    const environment = await startTestServer(db);
    server = environment.server;

    // 起動状態とポート番号を検証
    assert.equal(server.listening, true);
    assert.ok(server.address().port > 0);

  } finally {
    await closeTestEnvironment(server, db);
  }
  // サーバーの停止を検証
  assert.equal(server.listening, false);
});


// ========================================
// 正常系：GET /api/todos（一覧取得）
// ========================================

test("GET /api/todosで空配列を取得できる", async () => {
  const db = createTestDatabase();
  let server;

  try {
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    const response = await fetch(`${baseUrl}/api/todos`);

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    const todos = await response.json();

    assert.deepEqual(todos, []);

  } finally {
    await closeTestEnvironment(server, db);
  }
});

test("GET /api/todosで登録済みのTodoを取得できる", async () => {
  const db = createTestDatabase();
  let server;

  try {
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 },
      { id: 2, title: "本を読む", completed: 1 }
    ]);

    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    const response = await fetch(`${baseUrl}/api/todos`);

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    const todos = await response.json();

    assert.equal(todos.length, 2);

    // APIの取得順序に依存せず、ID順にそろえて内容を検証する
    todos.sort((a, b) => a.id - b.id);

    assert.deepEqual(todos, [
      { id: 1, title: "牛乳を買う", completed: 0 },
      { id: 2, title: "本を読む", completed: 1 }
    ]);

  } finally {
    await closeTestEnvironment(server, db);
  }
});


// ========================================
// 正常系：POST /api/todos（新規登録）
// ========================================

test("POST /api/todosでTodoを正常に登録できる", async () => {
  const db = createTestDatabase();
  let server;

  try {
    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    const response = await fetch(`${baseUrl}/api/todos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: "牛乳を買う"
      })
    });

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

    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 登録件数と保存内容を検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, result.id);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    await closeTestEnvironment(server, db);
  }
});


// ========================================
// 正常系：PUT /api/todos/:id（タイトル更新）
// ========================================

test("PUT /api/todos/:idでタイトルを正常に更新できる", async () => {
  const db = createTestDatabase();
  let server;

  try {
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 },
      { id: 2, title: "本を読む", completed: 1 }
    ]);

    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    const response = await fetch(`${baseUrl}/api/todos/1`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: "パンを買う"
      })
    });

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

    const todos = db.prepare(
      "SELECT * FROM todos ORDER BY id"
    ).all();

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
    await closeTestEnvironment(server, db);
  }
});


// ========================================
// 正常系：PATCH /api/todos/:id/completed（完了状態更新）
// ========================================

test("PATCH /api/todos/:id/completedで完了状態に更新できる", async () => {
  const db = createTestDatabase();
  let server;

  try {
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 },
      { id: 2, title: "本を読む", completed: 0 }
    ]);

    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    const response = await fetch(`${baseUrl}/api/todos/1/completed`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        completed: true
      })
    });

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

    const todos = db.prepare(
      "SELECT * FROM todos ORDER BY id"
    ).all();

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
    await closeTestEnvironment(server, db);
  }
});

test("PATCH /api/todos/:id/completedで未完了状態に更新できる", async () => {
  const db = createTestDatabase();
  let server;

  try {
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 1 },
      { id: 2, title: "本を読む", completed: 1 }
    ]);

    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    const response = await fetch(`${baseUrl}/api/todos/1/completed`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        completed: false
      })
    });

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

    const todos = db.prepare(
      "SELECT * FROM todos ORDER BY id"
    ).all();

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
    await closeTestEnvironment(server, db);
  }
});


// ========================================
// 正常系：DELETE /api/todos/:id（削除）
// ========================================

test("DELETE /api/todos/:idでTodoを正常に削除できる", async () => {
  const db = createTestDatabase();
  let server;

  try {
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 },
      { id: 2, title: "本を読む", completed: 1 }
    ]);

    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    const response = await fetch(`${baseUrl}/api/todos/1`, {
      method: "DELETE"
    });

    assert.equal(response.status, 204);

    // レスポンスボディが空であることを検証
    const body = await response.text();
    assert.equal(body, "");

    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    assert.equal(todos.length, 1);

    // 削除対象以外のデータの保持を検証
    assert.equal(todos[0].id, 2);
    assert.equal(todos[0].title, "本を読む");
    assert.equal(todos[0].completed, 1);

  } finally {
    await closeTestEnvironment(server, db);
  }
});


// ========================================
// 異常系：400 Bad Request（不正な入力・JSON）
// ========================================

test("POST /api/todosで空文字のタイトルを指定した場合は400を返す", async () => {
  const db = createTestDatabase();
  let server;

  try {
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    const response = await fetch(`${baseUrl}/api/todos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: ""
      })
    });

    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 400);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラー情報が空でない文字列であることを検証する
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    assert.equal(todos.length, 1);

    // 既存データが変更されていないことを検証
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    await closeTestEnvironment(server, db);
  }
});

test("POST /api/todosで最大文字数を超えた場合は400を返す", async () => {
  const db = createTestDatabase();
  let server;

  try {
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // 最大文字数を超えるタイトルを作成
    const title = "a".repeat(MAX_TITLE_LENGTH + 1);

    const response = await fetch(`${baseUrl}/api/todos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: title
      })
    });

    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 400);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラー情報が空でない文字列であることを検証する
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    assert.equal(todos.length, 1);

    // 既存データが変更されていないことを検証
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    await closeTestEnvironment(server, db);
  }
});

test("POST /api/todosで不正なJSONを送信した場合は400を返す", async () => {
  const db = createTestDatabase();
  let server;

  try {
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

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

    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 400);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラー情報が空でない文字列であることを検証する
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    await closeTestEnvironment(server, db);
  }
});

test("PATCH /api/todos/:id/completedで真偽値以外を指定した場合は400を返す", async () => {
  const db = createTestDatabase();
  let server;

  try {
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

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

    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 400);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラー情報が空でない文字列であることを検証する
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    await closeTestEnvironment(server, db);
  }
});


// ========================================
// 異常系：404 Not Found（存在しないID・URL）
// ========================================

test("PUT /api/todos/:idで存在しないIDを指定した場合は404を返す", async () => {
  const db = createTestDatabase();
  let server;

  try {
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    const response = await fetch(`${baseUrl}/api/todos/999`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: "パンを買う"
      })
    });

    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 404);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラー情報が空でない文字列であることを検証する
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    await closeTestEnvironment(server, db);
  }
});

test("PATCH /api/todos/:id/completedで存在しないIDを指定した場合は404を返す", async () => {
  const db = createTestDatabase();
  let server;

  try {
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    const response = await fetch(`${baseUrl}/api/todos/999/completed`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        completed: true
      })
    });

    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 404);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラー情報が空でない文字列であることを検証する
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    await closeTestEnvironment(server, db);
  }
});

test("DELETE /api/todos/:idで存在しないIDを指定した場合は404を返す", async () => {
  const db = createTestDatabase();
  let server;

  try {
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    const response = await fetch(`${baseUrl}/api/todos/999`, {
      method: "DELETE"
    });

    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 404);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラー情報が空でない文字列であることを検証する
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    await closeTestEnvironment(server, db);
  }
});

test("GET /api/unknownで存在しないURLを指定した場合は404を返す", async () => {
  const db = createTestDatabase();
  let server;

  try {
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    const response = await fetch(`${baseUrl}/api/unknown`);

    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 404);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラー情報が空でない文字列であることを検証する
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    await closeTestEnvironment(server, db);
  }
});


// ========================================
// 異常系：413（リクエストボディのサイズ超過）
// ========================================

test("POST /api/todosでボディサイズの上限を超えた場合は413を返す", async () => {
  const db = createTestDatabase();
  let server;

  try {
    seedTodos(db, [
      { id: 1, title: "牛乳を買う", completed: 0 }
    ]);

    const environment = await startTestServer(db);
    server = environment.server;
    const baseUrl = environment.baseUrl;

    // タイトルではなくリクエスト全体のサイズ上限（10 KiB）を超えるデータを作成する
    const body = JSON.stringify({
      title: "パンを買う",
      padding: "a".repeat(10 * 1024)
    });

    // UTF-8でのバイト数がサイズ上限を超えることを確認する
    assert.ok(Buffer.byteLength(body, "utf8") > 10 * 1024);

    // 413の応答が返らない場合に備えて通信にタイムアウトを設定する
    const response = await fetch(`${baseUrl}/api/todos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: body,
      signal: AbortSignal.timeout(5000)
    });

    const result = await response.json();

    // HTTPステータスとContent-Typeを検証
    assert.equal(response.status, 413);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8"
    );

    // エラー情報が空でない文字列であることを検証する
    assert.equal(typeof result.error, "string");
    assert.ok(result.error.length > 0);

    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    await closeTestEnvironment(server, db);
  }
});