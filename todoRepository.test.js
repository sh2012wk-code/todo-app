/**
 * Todo Repositoryのテスト
 *
 * SQLiteに対するCRUD操作の正常系・異常系を検証する。
 * 関数の戻り値に加え、実際のデータベースの状態も確認する。
 * テストごとにインメモリDBを生成し、テストの独立性を確保する。
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");

const { initializeDatabase } = require("./dbInit");

const {
  getAllTodos,
  insertTodo,
  updateTodoInDb,
  updateTodoCompletedInDb,
  deleteTodoFromDb
} = require("./todoRepository");


// ========================================
// テスト環境の準備
// ========================================

// 初期化済みのテスト専用DBを生成する
function createTestDatabase() {
  const db = new DatabaseSync(":memory:");

  try {
    initializeDatabase(db);
    return db;
  } catch (error) {
    // 初期化に失敗した場合もDB接続を解放する
    db.close();
    throw error;
  }
}


// ========================================
// SELECT：Todo一覧取得
// ========================================

test("Todoが存在しない場合は空配列を返す", () => {
  const db = createTestDatabase();

  try {
    const todos = getAllTodos(db);

    assert.deepEqual(todos, []);

  } finally {
    db.close();
  }
});

test("登録済みのTodoを正しく取得できる", () => {
  const db = createTestDatabase();

  try {
    // テスト用のTodoを登録する
    db.prepare(
      "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
    ).run(1, "牛乳を買う", 0);

    const todos = getAllTodos(db);

    // 取得件数と各カラムの値を検証する
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    db.close();
  }
});


// ========================================
// INSERT：Todo新規登録
// ========================================

test("Todoを正常に登録できる", () => {
  const db = createTestDatabase();

  try {
    const id = insertTodo(db, "牛乳を買う");

    // 登録時に生成されたIDを検証する
    assert.equal(id, 1);

    // 登録されたデータをDBから直接取得する
    const todo = db.prepare(
      "SELECT * FROM todos WHERE id = ?"
    ).get(id);

    // 登録内容と完了状態の初期値を検証する
    assert.ok(todo);
    assert.equal(todo.id, id);
    assert.equal(todo.title, "牛乳を買う");
    assert.equal(todo.completed, 0);

  } finally {
    db.close();
  }
});


// ========================================
// UPDATE：Todoタイトル更新
// ========================================

test("Todoのタイトルを正常に更新できる", () => {
  const db = createTestDatabase();

  try {
    db.prepare(
      "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
    ).run(1, "牛乳を買う", 0);

    const changes = updateTodoInDb(db, 1, "パンを買う");

    assert.equal(changes, 1);

    const todo = db.prepare(
      "SELECT * FROM todos WHERE id = ?"
    ).get(1);

    // タイトルのみが更新されていることを検証する
    assert.ok(todo);
    assert.equal(todo.id, 1);
    assert.equal(todo.title, "パンを買う");
    assert.equal(todo.completed, 0);

  } finally {
    db.close();
  }
});


// ========================================
// UPDATE：Todo完了状態更新
// ========================================

test("Todoを完了状態に更新できる", () => {
  const db = createTestDatabase();

  try {
    // 未完了のTodoを登録する
    db.prepare(
      "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
    ).run(1, "牛乳を買う", 0);

    const changes = updateTodoCompletedInDb(db, 1, true);

    assert.equal(changes, 1);

    const todo = db.prepare(
      "SELECT * FROM todos WHERE id = ?"
    ).get(1);

    // 完了状態のみが更新されていることを検証する
    assert.ok(todo);
    assert.equal(todo.id, 1);
    assert.equal(todo.title, "牛乳を買う");
    assert.equal(todo.completed, 1);

  } finally {
    db.close();
  }
});

test("Todoを未完了状態に更新できる", () => {
  const db = createTestDatabase();

  try {
    // 完了済みのTodoを登録する
    db.prepare(
      "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
    ).run(1, "牛乳を買う", 1);

    const changes = updateTodoCompletedInDb(db, 1, false);

    assert.equal(changes, 1);

    const todo = db.prepare(
      "SELECT * FROM todos WHERE id = ?"
    ).get(1);

    // 未完了状態に戻り、その他の項目が維持されていることを検証する
    assert.ok(todo);
    assert.equal(todo.id, 1);
    assert.equal(todo.title, "牛乳を買う");
    assert.equal(todo.completed, 0);

  } finally {
    db.close();
  }
});


// ========================================
// DELETE：Todo削除
// ========================================

test("指定したTodoのみを正常に削除できる", () => {
  const db = createTestDatabase();

  try {
    // 削除対象と削除対象外のTodoを登録する
    const statement = db.prepare(
      "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
    );

    statement.run(1, "牛乳を買う", 0);
    statement.run(2, "本を読む", 0);

    const changes = deleteTodoFromDb(db, 1);

    assert.equal(changes, 1);

    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 削除対象以外のデータが保持されていることを検証する
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 2);
    assert.equal(todos[0].title, "本を読む");
    assert.equal(todos[0].completed, 0);

  } finally {
    db.close();
  }
});


// ========================================
// 異常系：存在しないIDの操作
// ========================================

test("存在しないIDのタイトルを更新した場合は0を返す", () => {
  const db = createTestDatabase();

  try {
    db.prepare(
      "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
    ).run(1, "牛乳を買う", 0);

    // 存在しないIDを指定してタイトルを更新する
    const changes = updateTodoInDb(db, 999, "パンを買う");

    assert.equal(changes, 0);

    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証する
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    db.close();
  }
});

test("存在しないIDの完了状態を更新した場合は0を返す", () => {
  const db = createTestDatabase();

  try {
    db.prepare(
      "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
    ).run(1, "牛乳を買う", 0);

    // 存在しないIDを指定して完了状態を更新する
    const changes = updateTodoCompletedInDb(db, 999, true);

    assert.equal(changes, 0);

    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証する
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    db.close();
  }
});

test("存在しないIDのTodoを削除した場合は0を返す", () => {
  const db = createTestDatabase();

  try {
    db.prepare(
      "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
    ).run(1, "牛乳を買う", 0);

    // 存在しないIDを指定して削除する
    const changes = deleteTodoFromDb(db, 999);

    assert.equal(changes, 0);

    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが削除されていないことを検証する
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    db.close();
  }
});
