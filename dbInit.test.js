
const test = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");

const { initializeDatabase } = require("./dbInit");

test("空のDBにtodosテーブルが作成される", () => {
  const db = new DatabaseSync(":memory:");

  try {
    initializeDatabase(db);

    const table = db.prepare(
      "SELECT name FROM sqlite_master WHERE type = ? AND name = ?"
    ).get("table", "todos");

    assert.equal(table?.name, "todos");
  } finally {
    db.close();
  }
});


test("再初期化しても既存のTodoが保持される", () => {
  const db = new DatabaseSync(":memory:");

  try {
    // 1回目：テーブルを作成
    initializeDatabase(db);

    // Todoを1件登録
    db.prepare(
      "INSERT INTO todos (title) VALUES (?)"
    ).run("牛乳を買う");

    // 2回目：同じDBを再初期化
    initializeDatabase(db);

    // 登録したTodoが残っているか確認
    const todo = db.prepare(
      "SELECT title FROM todos WHERE title = ?"
    ).get("牛乳を買う");

    assert.equal(todo?.title, "牛乳を買う");

  } finally {
    db.close();
  }
});
