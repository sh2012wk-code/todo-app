/**
 * Todoアプリのフロントエンド処理
 *
 * DOM操作、イベント処理、入力値検証、
 * API通信、エラーメッセージの表示を担当する。
 */

// Todo APIの接続先
const API_BASE_URL = "/api/todos";


// ========================================
// DOM要素の取得
// ========================================

const input = document.getElementById("todo-input");
const button = document.getElementById("add-button");
const list = document.getElementById("todo-list");
const errorMessage = document.getElementById("todo-error");


// ========================================
// エラーメッセージの表示・非表示
// ========================================

// エラーメッセージを表示する
function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.add("is-visible");
}

// エラーメッセージを非表示にする
function clearError() {
  errorMessage.textContent = "";
  errorMessage.classList.remove("is-visible");
}

// 入力内容が変更されたらエラー表示を解除する
input.addEventListener("input", () => {
  clearError();
});


// ========================================
// タイトルのバリデーション
// ========================================

// 入力値が不正な場合はエラーメッセージ、正常な場合はnullを返す
function validateTitle(title) {
  if (title === "") {
    return "Todoのタイトルを入力してください";
  }

  if (title.length > MAX_TITLE_LENGTH) {
    return `Todoのタイトルは${MAX_TITLE_LENGTH}文字以内で入力してください`;
  }

  return null;
}

// タイトルの最大文字数
const MAX_TITLE_LENGTH = 50;


// ========================================
// GET：Todo一覧取得・画面表示
// ========================================

async function loadTodos() {
  try {
    const response = await fetch(`${API_BASE_URL}`);

    if (!response.ok) {
      const message = await response.text();

      console.log(message);

      showError("Todo一覧の取得に失敗しました");
      return;
    }

    // JSONレスポンスを解析し、既存の一覧表示を初期化する
    const data = await response.json();
    list.innerHTML = "";

    // 取得したTodoごとに画面要素を生成する
    data.forEach((todo) => {
      const li = document.createElement("li");

      // タイトル表示用の要素を生成する
      const titleSpan = document.createElement("span");
      titleSpan.textContent = todo.title;
      titleSpan.classList.add("todo-title");


      // ========================================
      // PATCH：Todo完了状態更新
      // ========================================

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.classList.add("todo-checkbox");

      // DBから取得した完了状態（0または1）を画面に反映する
      checkbox.checked = todo.completed === 1;
      titleSpan.classList.toggle("is-completed", checkbox.checked);

      checkbox.addEventListener("change", async () => {
        const completed = checkbox.checked;

        // 更新処理中の連続操作を防ぐ
        checkbox.disabled = true;

        try {
          const response = await fetch(
            `${API_BASE_URL}/${todo.id}/completed`,
            {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                completed: completed
              })
            }
          );

          // HTTPエラーを通信エラーなどと区別する
          if (!response.ok) {
            const errorData = await response.json();

            const httpError = new Error(
              errorData.error || "完了状態の更新に失敗しました"
            );

            httpError.name = "HttpError";

            throw httpError;
          }

          // 更新成功後にタイトルの表示状態を切り替える
          titleSpan.classList.toggle("is-completed", completed);

          clearError();

        } catch (error) {
          console.log(error.message);

          // 更新失敗時はチェック状態を元に戻す
          checkbox.checked = !completed;

          let message;

          if (error.name === "HttpError") {
            message = error.message;
          } else {
            message = "サーバーとの通信、または応答の処理に失敗しました";
          }

          showError(message);

        } finally {
          // 処理結果にかかわらずチェックボックスを再操作可能にする
          checkbox.disabled = false;
        }
      });


      // ========================================
      // PUT：Todoタイトル更新
      // ========================================

      const editButton = document.createElement("button");
      editButton.textContent = "編集";
      editButton.classList.add("edit-button");

      editButton.addEventListener("click", async () => {
        const newTitle = prompt(
          "新しいTodoを入力してください",
          todo.title
        );

        // ダイアログがキャンセルされた場合は処理を中止する
        if (newTitle === null) {
          return;
        }

        // 前後の空白を除去して入力値を検証する
        const title = newTitle.trim();
        const validationError = validateTitle(title);

        if (validationError !== null) {
          showError(validationError);
          return;
        }

        try {
          const response = await fetch(
            `${API_BASE_URL}/${todo.id}`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                title: title
              })
            }
          );

          if (!response.ok) {
            const errorData = await response.json();
            showError(errorData.error || "Todoの更新に失敗しました");
            return;
          }

          // 更新後のデータを再取得して一覧に反映する
          clearError();
          await loadTodos();

        } catch (error) {
          console.error("Todoの更新に失敗:", error);
          showError("サーバーとの通信、または応答の処理に失敗しました");
        }
      });


      // ========================================
      // DELETE：Todo削除
      // ========================================

      const deleteButton = document.createElement("button");
      deleteButton.textContent = "削除";
      deleteButton.classList.add("delete-button");

      deleteButton.addEventListener("click", async () => {
        try {
          const response = await fetch(
            `${API_BASE_URL}/${todo.id}`,
            {
              method: "DELETE"
            }
          );

          if (!response.ok) {
            const errorData = await response.json();
            showError(errorData.error || "Todoの削除に失敗しました");
            return;
          }

          // 削除後のデータを再取得して一覧に反映する
          clearError();
          await loadTodos();

        } catch (error) {
          console.error("Todoの削除に失敗:", error);
          showError("サーバーとの通信、または応答の処理に失敗しました");
        }
      });


      // ========================================
      // Todo項目の画面への追加
      // ========================================

      li.appendChild(checkbox);
      li.appendChild(titleSpan);
      li.appendChild(editButton);
      li.appendChild(deleteButton);
      list.appendChild(li);
    });

  } catch (error) {
    showError("サーバーに接続できませんでした");
    console.log(error);
  }
}


// ========================================
// 初期表示
// ========================================

// ページ読み込み時にTodo一覧を取得する
loadTodos();


// ========================================
// POST：Todo新規登録
// ========================================

button.addEventListener("click", async () => {
  // 前後の空白を除去して入力値を検証する
  const title = input.value.trim();
  const validationError = validateTitle(title);

  if (validationError !== null) {
    showError(validationError);
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: title
      })
    });

    if (!response.ok) {
      const errorData = await response.json();

      showError(errorData.error);
      return;
    }

    // 登録結果のJSONレスポンスを解析する
    const newTodo = await response.json();

    console.log(newTodo);

    // 登録後の一覧を再取得する
    await loadTodos();

    // 入力欄とエラー表示を初期化する
    input.value = "";
    clearError();

  } catch (error) {
    showError("通信に失敗しました");
    console.log(error);
  }
});
