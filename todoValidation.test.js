/**
 * Todoのタイトルバリデーションの単体テスト
 *
 * 正常値、不正値、文字数の境界値を検証する。
 */

const test = require("node:test");
const assert = require("node:assert/strict");

const {
  isInvalidTitle,
  MAX_TITLE_LENGTH
} = require("./todoValidation");


// ========================================
// 基本的な入力値の検証
// ========================================

// 異常系：空文字
test("空文字は無効なタイトルとして判定される", () => {
  assert.equal(isInvalidTitle(""), true);
});

// 正常系：有効なタイトル
test("正常なタイトルは有効と判定される", () => {
  assert.equal(isInvalidTitle("牛乳を買う"), false);
});

// 異常系：空白のみ
test("空白だけのタイトルは無効と判定される", () => {
  assert.equal(isInvalidTitle("   "), true);
});


// ========================================
// 文字数の境界値テスト
// ========================================

// 異常系：最大文字数を1文字超える場合
test("最大文字数を超えたタイトルは無効と判定される", () => {
  const title = "a".repeat(MAX_TITLE_LENGTH + 1);

  assert.equal(isInvalidTitle(title), true);
});

// 正常系：最大文字数と一致する場合
test("最大文字数ちょうどのタイトルは有効と判定される", () => {
  const title = "a".repeat(MAX_TITLE_LENGTH);

  assert.equal(isInvalidTitle(title), false);
});
