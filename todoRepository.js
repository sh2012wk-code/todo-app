// DBの操作

function getAllTodos(db) {
  const statement = db.prepare(
    "SELECT * FROM todos"
  );

  return statement.all();
}

// TodoをDBに追加する
function insertTodo(db, title) {
  const statement = db.prepare(
    "INSERT INTO todos (title) VALUES (?)"
  );

  const result = statement.run(title);

  return result.lastInsertRowid;
}

// TodoをDBで更新する
function updateTodoInDb(db, id, title) {
  const statement = db.prepare(
    "UPDATE todos SET title = ? WHERE id = ?"
  );

  const result = statement.run(title, id);

  return result.changes;
}

// TodoをDBから削除する
function deleteTodoFromDb(db, id) {
  const statement = db.prepare(
    "DELETE FROM todos WHERE id = ?"
  );

  const result = statement.run(id);

  return result.changes;
}

// Todoの完了状態を更新する
function updateTodoCompletedInDb(db, id, completed) {
  const statement = db.prepare(
    "UPDATE todos SET completed = ? WHERE id = ?"
  );

  const result = statement.run(completed ? 1 : 0, id);

  return result.changes;
}

module.exports = {
  getAllTodos,
  insertTodo,
  updateTodoInDb,
  deleteTodoFromDb,
  updateTodoCompletedInDb
};