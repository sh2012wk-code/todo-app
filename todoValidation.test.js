
const test = require("node:test");
const assert = require("node:assert/strict");

const { isInvalidTitle,MAX_TITLE_LENGTH } = require("./todoValidation");

test("空文字は無効なタイトルとして判定される", () => {
  assert.equal(isInvalidTitle(""), true);
});

test("正常なタイトルは有効と判定される", () => {
  assert.equal(isInvalidTitle("牛乳を買う"), false);
});

test("空白だけのタイトルは無効と判定される", () => {
  assert.equal(isInvalidTitle("   "), true);
});

test("最大文字数を超えたタイトルは無効と判定される", () => {
  const title = "a".repeat(MAX_TITLE_LENGTH + 1);

  assert.equal(isInvalidTitle(title), true);
});


test("最大文字数ちょうどのタイトルは有効と判定される", () => {
  const title = "a".repeat(MAX_TITLE_LENGTH);

  assert.equal(isInvalidTitle(title), false);
});
