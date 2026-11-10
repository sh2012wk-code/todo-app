// 入力チェックの処理
const MAX_TITLE_LENGTH = 50;

function isInvalidTitle(title) {
  return (
    typeof title !== "string" ||
    title.trim() === "" ||
    title.trim().length > MAX_TITLE_LENGTH
  );
}
const syntaxErrorTest = ;

module.exports = {
  isInvalidTitle,
  MAX_TITLE_LENGTH
};