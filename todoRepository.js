/**
 * Todoのデータベース操作
 *
 * SQLiteに対するデータの取得・登録・更新・削除を担当する。
 * プレースホルダーを使用し、SQL文と入力値を分離する。
 */


// ========================================
// Todo一覧取得（SELECT）
// ========================================

function getAllTodos(db) {
  const statement = db.prepare(
    "SELECT * FROM todos"
  );

  return statement.all();
}


// ========================================
// Todo新規登録（INSERT）
// ========================================

function insertTodo(db, title) {
  const statement = db.prepare(
    "INSERT INTO todos (title) VALUES (?)"
  );

  const result = statement.run(title);

  // 登録時に生成されたIDを返す
  return result.lastInsertRowid;
}


// ========================================
// Todoタイトル更新（UPDATE）
// ========================================

function updateTodoInDb(db, id, title) {
  const statement = db.prepare(
    "UPDATE todos SET title = ? WHERE id = ?"
  );

  const result = statement.run(title, id);

  // 更新されたレコードの件数を返す
  return result.changes;
}


// ========================================
// Todo削除（DELETE）
// ========================================

function deleteTodoFromDb(db, id) {
  const statement = db.prepare(
    "DELETE FROM todos WHERE id = ?"
  );

  const result = statement.run(id);

  // 削除されたレコードの件数を返す
  return result.changes;
}


// ========================================
// Todo完了状態更新（UPDATE）
// ========================================

function updateTodoCompletedInDb(db, id, completed) {
  const statement = db.prepare(
    "UPDATE todos SET completed = ? WHERE id = ?"
  );

  // boolean型の完了状態をSQLiteで管理する0または1に変換する
  const result = statement.run(completed ? 1 : 0, id);

  // 更新されたレコードの件数を返す
  return result.changes;
}


// ========================================
// モジュールの公開
// ========================================

module.exports = {
  getAllTodos,
  insertTodo,
  updateTodoInDb,
  deleteTodoFromDb,
  updateTodoCompletedInDb
};
