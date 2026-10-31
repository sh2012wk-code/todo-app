const input = document.getElementById("todo-input");
const button = document.getElementById("add-button");
const list = document.getElementById("todo-list");
const errorMessage = document.getElementById("todo-error");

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

// 入力内容が変更されたらエラーを消す
input.addEventListener("input", () => {
  clearError();
});

// 入力チェックの共通関数
function validateTitle(title) {
  if (title === "") {
    return "Todoのタイトルを入力してください";
  }

  if (title.length > MAX_TITLE_LENGTH) {
    return `Todoのタイトルは${MAX_TITLE_LENGTH}文字以内で入力してください`;
  }

  return null;
}

const MAX_TITLE_LENGTH = 50;


// サーバーからTODOを取得する
async function loadTodos() {

  try {
    const response = await fetch("http://localhost:3000/api/todos");
    if (!response.ok) {
    const message = await response.text();

    console.log(message);

    showError("Todo一覧の取得に失敗しました");
    return;
  }

// サーバーから取得したTODOをリストに表示する
    const data = await response.json();
    list.innerHTML = "";

// 取得したTODOをリストに表示する
    data.forEach((todo) => {

    const li = document.createElement("li");

// タイトルを表示するspan要素を作成する
const titleSpan = document.createElement("span");

titleSpan.textContent = todo.title;
// タイトルにclassListを追加する
titleSpan.classList.add("todo-title");

// チェックボックスを作成
const checkbox = document.createElement("input");

checkbox.type = "checkbox";

checkbox.classList.add("todo-checkbox");

// データベースの完了状態を反映する
checkbox.checked = todo.completed === 1;

titleSpan.classList.toggle("is-completed", checkbox.checked);

// チェック状態が変わったときの処理
checkbox.addEventListener("change", async () => {

  const completed = checkbox.checked;
  checkbox.disabled = true;  //PATCHリクエスト中はチェックボックスを無効化する

  try {
    const response = await fetch(
      `http://localhost:3000/api/todos/${todo.id}/completed`,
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

    if (!response.ok) {
      const errorData = await response.json();

      const httpError = new Error(
        errorData.error || "完了状態の更新に失敗しました"
      );
    
      httpError.name = "HttpError";
    
      throw httpError;
    }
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
    checkbox.disabled = false;
  }
});

// 編集ボタンを作成する
  const editButton = document.createElement("button");
  editButton.textContent = "編集";
// 編集ボタンにclassListを追加する
  editButton.classList.add("edit-button");


editButton.addEventListener("click", async () => {
  const newTitle = prompt(
    "新しいTodoを入力してください",
    todo.title
  );

  if (newTitle === null) {
    return;
  }

  const title = newTitle.trim();

  const validationError = validateTitle(title);

  if (validationError !== null) {
    showError(validationError);
    return;
  }

  // ここからtry...catchを追加
  try {
    const response = await fetch(
      `http://localhost:3000/api/todos/${todo.id}`,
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

    clearError();
    await loadTodos();

  } catch (error) {
    console.error("Todoの更新に失敗:", error);
    showError("サーバーとの通信、または応答の処理に失敗しました");
  }
});


// 削除ボタンを作成する
const deleteButton = document.createElement("button");
  deleteButton.textContent = "削除";
// 削除ボタンにclassListを追加する
  deleteButton.classList.add("delete-button");


  deleteButton.addEventListener("click", async () => {

    try {
      const response = await fetch(
        `http://localhost:3000/api/todos/${todo.id}`,
        {
          method: "DELETE"
        }
      );

      if (!response.ok) {
        const errorData = await response.json();// エラーメッセージを取得
        showError(errorData.error || "Todoの削除に失敗しました");
        return;
      }

      clearError();
      await loadTodos();

    } catch (error) {
      console.error("Todoの削除に失敗:", error);
      showError("サーバーとの通信、または応答の処理に失敗しました");
    }
  });


  li.appendChild(checkbox);
  li.appendChild(titleSpan);
  li.appendChild(editButton);
  li.appendChild(deleteButton);
  list.appendChild(li);

});

// エラーが発生した場合はコンソールに表示する
  } catch (error) {
    showError("サーバーに接続できませんでした");
    console.log(error);
  }
}

loadTodos();

// 追加ボタンがクリックされたときの処理
button.addEventListener("click", async () => {

  const title = input.value.trim();

  // 共通関数で入力チェック
  const validationError = validateTitle(title);

  if (validationError !== null) {
    showError(validationError);
    return;
  }

  try {
   const response = await fetch("http://localhost:3000/api/todos", {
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


  const newTodo = await response.json();

    console.log(newTodo);

    await loadTodos();

    input.value = "";

    clearError();

    } catch (error) {
      
    showError("通信に失敗しました");
    console.log(error);
  }
});