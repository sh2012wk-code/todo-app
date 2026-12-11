/**
 * データベースの初期化
 *
 * アプリケーションの動作に必要なテーブルを作成する。
 * 既存のテーブルやデータは維持する。
 */


// ========================================
// テーブルの初期化
// ========================================

// todosテーブルが存在しない場合のみ作成する
function initializeDatabase(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS todos (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0
    );
  `);
}


// ========================================
// モジュールの公開
// ========================================

module.exports = { initializeDatabase };
