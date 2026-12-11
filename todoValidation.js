/**
 * Todoの入力値検証
 *
 * タイトルのデータ型、空白、文字数を検証する。
 * 入力値の検証ルールを一元管理する。
 */

// タイトルの最大文字数
const MAX_TITLE_LENGTH = 50;


// ========================================
// タイトルのバリデーション
// ========================================

// タイトルが不正な場合はtrueを返す
function isInvalidTitle(title) {
  return (
    typeof title !== "string" ||
    title.trim() === "" ||
    title.trim().length > MAX_TITLE_LENGTH
  );
}


// ========================================
// モジュールの公開
// ========================================

module.exports = {
  isInvalidTitle,
  MAX_TITLE_LENGTH
};
