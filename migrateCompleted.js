const { DatabaseSync } = require("node:sqlite");

const db = new DatabaseSync("todos.db");

// completed カラムがあるか確認
const columns = db.prepare("PRAGMA table_info(todos)").all();

const exists = columns.some(
  (column) => column.name === "completed"
);

// まだ存在しない場合だけ追加する
if (!exists) {
  db.exec(
    "ALTER TABLE todos ADD COLUMN completed INTEGER NOT NULL DEFAULT 0"
  );

  console.log("completed カラムを追加しました");
} else {
  console.log("completed カラムはすでに存在します");
}

// データを確認
const todos = db.prepare(
  "SELECT id, title, completed FROM todos"
).all();

console.log(todos);

db.close();