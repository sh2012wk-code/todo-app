// DB確認用ファイル
const { DatabaseSync } = require("node:sqlite");

const db = new DatabaseSync("todos.db");

const statement = db.prepare(
    "SELECT * FROM todos"
);

const todos = statement.all();

console.log(todos);

db.close();