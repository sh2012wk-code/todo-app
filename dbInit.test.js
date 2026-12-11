/**
 * データベース初期化処理のテスト
 *
 * テーブルの生成と、再初期化時の既存データの保持を検証する。
 * インメモリDBを使用し、実際の利用データからテスト環境を分離する。
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");

const { initializeDatabase } = require("./dbInit");


// ========================================
// テーブル生成の検証
// ========================================

test("空のDBにtodosテーブルが作成される", () => {
  const db = new DatabaseSync(":memory:");

  try {
    initializeDatabase(db);

    // SQLiteのスキーマ情報からtodosテーブルの存在を確認する
    const table = db.prepare(
      "SELECT name FROM sqlite_master WHERE type = ? AND name = ?"
    ).get("table", "todos");

    assert.equal(table?.name, "todos");

  } finally {
    // テスト結果にかかわらずDB接続を終了する
    db.close();
  }
});


// ========================================
// 再初期化時のデータ保持の検証
// ========================================

test("再初期化しても既存のTodoが保持される", () => {
  const db = new DatabaseSync(":memory:");

  try {
    // 1回目の初期化でテーブルを作成する
    initializeDatabase(db);

    // データ保持を検証するためのTodoを登録する
    db.prepare(
      "INSERT INTO todos (title) VALUES (?)"
    ).run("牛乳を買う");

    // 同じDBに対して再初期化を実行する
    initializeDatabase(db);

    // 再初期化後も登録したTodoが存在することを確認する
    const todo = db.prepare(
      "SELECT title FROM todos WHERE title = ?"
    ).get("牛乳を買う");

    assert.equal(todo?.title, "牛乳を買う");

  } finally {
    db.close();
  }
});
