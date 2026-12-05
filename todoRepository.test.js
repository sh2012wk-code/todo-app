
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

// 初期化済みのテスト専用DBを作成
function createTestDatabase() {
  const db = new DatabaseSync(":memory:");
  try {
    initializeDatabase(db);
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

test("Todoが存在しない場合は空配列を返す", () => {
  // テスト専用DBを準備
  const db = createTestDatabase();

  try { // Todo一覧を取得
    const todos = getAllTodos(db);

    // 実行結果が空配列であることを検証
    assert.deepEqual(todos, []);

  } finally {
    // 成功・失敗にかかわらずDB接続を終了
    db.close();
  }
});

test("登録済みのTodoを正しく取得できる", () => {
  // テスト専用DBを準備
  const db = createTestDatabase();

  try { // テスト用のTodoを登録
    db.prepare(
      "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
    ).run(1, "牛乳を買う", 0);

    // Todo一覧を取得
    const todos = getAllTodos(db);

    // 取得件数を検証
    assert.equal(todos.length, 1);

    // 取得したデータの各項目を検証
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    // 成功・失敗にかかわらずDB接続を終了
    db.close();
  }
});


test("Todoを正常に登録できる", () => {
  // テスト専用DBを準備
  const db = createTestDatabase();
  
  try { // Todoを登録してIDを取得
    const id = insertTodo(db, "牛乳を買う");

    // 登録されたIDを検証
    assert.equal(id, 1);

    // 登録されたデータをDBから直接取得
    const todo = db.prepare(
      "SELECT * FROM todos WHERE id = ?"
    ).get(id);

    // 登録データの存在を検証
    assert.ok(todo);

    // 登録内容と完了状態の初期値を検証
    assert.equal(todo.id, id);
    assert.equal(todo.title, "牛乳を買う");
    assert.equal(todo.completed, 0);

  } finally {
    // 成功・失敗にかかわらずDB接続を終了
    db.close();
  }
});

test("Todoのタイトルを正常に更新できる", () => {
  // テスト専用DBを準備
  const db = createTestDatabase();
  
  try { // テスト用のTodoを登録
    db.prepare(
      "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
    ).run(1, "牛乳を買う", 0);

    // タイトルを更新して更新件数を取得
    const changes = updateTodoInDb(db, 1, "パンを買う");

    // 更新件数を検証
    assert.equal(changes, 1);

    // 更新後のデータをDBから直接取得
    const todo = db.prepare(
      "SELECT * FROM todos WHERE id = ?"
    ).get(1);

    // 更新データの存在を検証
    assert.ok(todo);

    // タイトルの更新とその他の項目を検証
    assert.equal(todo.id, 1);
    assert.equal(todo.title, "パンを買う");
    assert.equal(todo.completed, 0);

  } finally {
    // 成功・失敗にかかわらずDB接続を終了
    db.close();
  }
});

test("Todoを完了状態に更新できる", () => {
  // テスト専用DBを準備
  const db = createTestDatabase();
 
  try { // 未完了のTodoを登録
    db.prepare(
      "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
    ).run(1, "牛乳を買う", 0);

    // 完了状態に更新して更新件数を取得
    const changes = updateTodoCompletedInDb(db, 1, true);

    // 更新件数を検証
    assert.equal(changes, 1);

    // 更新後のデータをDBから直接取得
    const todo = db.prepare(
      "SELECT * FROM todos WHERE id = ?"
    ).get(1);

    // 更新データの存在を検証
    assert.ok(todo);

    // 完了状態とその他の項目を検証
    assert.equal(todo.id, 1);
    assert.equal(todo.title, "牛乳を買う");
    assert.equal(todo.completed, 1);

  } finally {
    // 成功・失敗にかかわらずDB接続を終了
    db.close();
  }
});

test("Todoを未完了状態に更新できる", () => {
  // テスト専用DBを準備
  const db = createTestDatabase();
  
  try { // 完了済みのTodoを登録
    db.prepare(
      "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
    ).run(1, "牛乳を買う", 1);

    // 未完了状態に更新して更新件数を取得
    const changes = updateTodoCompletedInDb(db, 1, false);

    // 更新件数を検証
    assert.equal(changes, 1);

    // 更新後のデータをDBから直接取得
    const todo = db.prepare(
      "SELECT * FROM todos WHERE id = ?"
    ).get(1);

    // 更新データの存在を検証
    assert.ok(todo);

    // 未完了状態とその他の項目を検証
    assert.equal(todo.id, 1);
    assert.equal(todo.title, "牛乳を買う");
    assert.equal(todo.completed, 0);

  } finally {
    // 成功・失敗にかかわらずDB接続を終了
    db.close();
  }
});

test("指定したTodoのみを正常に削除できる", () => {
  // テスト専用DBを準備
  const db = createTestDatabase();
  
  try { // テスト用のTodoを2件登録
    const statement = db.prepare(
      "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
    );

    statement.run(1, "牛乳を買う", 0);
    statement.run(2, "本を読む", 0);

    // Todoを削除して削除件数を取得
    const changes = deleteTodoFromDb(db, 1);

    // 削除件数を検証
    assert.equal(changes, 1);

    // 削除後のデータをDBから直接取得
    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 削除対象以外のデータが保持されていることを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 2);
    assert.equal(todos[0].title, "本を読む");
    assert.equal(todos[0].completed, 0);

  } finally {
    // 成功・失敗にかかわらずDB接続を終了
    db.close();
  }
});

test("存在しないIDのタイトルを更新した場合は0を返す", () => {
  // テスト専用DBを準備
  const db = createTestDatabase();
 
  try { // テスト用のTodoを登録
    db.prepare(
      "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
    ).run(1, "牛乳を買う", 0);

    // 存在しないIDを指定して更新
    const changes = updateTodoInDb(db, 999, "パンを買う");

    // 更新件数が0であることを検証
    assert.equal(changes, 0);

    // 更新処理後のデータをDBから直接取得
    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    // 成功・失敗にかかわらずDB接続を終了
    db.close();
  }
});

test("存在しないIDの完了状態を更新した場合は0を返す", () => {
  // テスト専用DBを準備
  const db = createTestDatabase();

  try { // テスト用のTodoを登録
    db.prepare(
      "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
    ).run(1, "牛乳を買う", 0);

    // 存在しないIDを指定して完了状態を更新
    const changes = updateTodoCompletedInDb(db, 999, true);

    // 更新件数を検証
    assert.equal(changes, 0);

    // 更新処理後のデータを取得
    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが変更されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    // 成功・失敗にかかわらずDB接続を終了
    db.close();
  }
});

test("存在しないIDのTodoを削除した場合は0を返す", () => {
  // テスト専用DBを準備
  const db = createTestDatabase();
  
  try { // テスト用のTodoを登録
    db.prepare(
      "INSERT INTO todos (id, title, completed) VALUES (?, ?, ?)"
    ).run(1, "牛乳を買う", 0);

    // 存在しないIDを指定して削除
    const changes = deleteTodoFromDb(db, 999);

    // 削除件数を検証
    assert.equal(changes, 0);

    // 削除処理後のデータを取得
    const todos = db.prepare(
      "SELECT * FROM todos"
    ).all();

    // 既存データが削除されていないことを検証
    assert.equal(todos.length, 1);
    assert.equal(todos[0].id, 1);
    assert.equal(todos[0].title, "牛乳を買う");
    assert.equal(todos[0].completed, 0);

  } finally {
    // 成功・失敗にかかわらずDB接続を終了
    db.close();
  }
});
