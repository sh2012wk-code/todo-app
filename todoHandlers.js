/**
 * Todo APIのリクエスト処理
 *
 * リクエストの受信・解析、入力値検証、Repositoryの呼び出し、
 * HTTPレスポンスの生成を担当する。
 */

const {
  getAllTodos,
  insertTodo,
  updateTodoInDb,
  deleteTodoFromDb,
  updateTodoCompletedInDb
} = require("./todoRepository");

const {
  isInvalidTitle,
  MAX_TITLE_LENGTH
} = require("./todoValidation");

// リクエストボディの最大サイズ（10 KiB）
const MAX_BODY_SIZE = 10 * 1024;


// ========================================
// 入力値検証・エラーレスポンス
// ========================================

// タイトルが不正な場合に400エラーを返す
function sendInvalidTitleError(res, sendJson) {
  sendJson(res, 400, {
    error: `Title must be between 1 and ${MAX_TITLE_LENGTH} characters`
  });
}

// リクエストボディがオブジェクト形式か検証する
function isInvalidRequestBody(data) {
  return (
    data === null ||
    typeof data !== "object" ||
    Array.isArray(data)
  );
}

// リクエストボディの形式が不正な場合に400エラーを返す
function sendInvalidRequestBodyError(res, sendJson) {
  sendJson(res, 400, {
    error: "Request body must be an object"
  });
}


// ========================================
// リクエストボディの受信・解析
// ========================================

// HTTPリクエストボディを受信し、文字列として結合する
function readRequestBody(req, callback, onTooLarge) {
  let body = "";
  let hasError = false;
  let bodySize = 0;

  // 受信データをUTF-8文字列として扱う
  req.setEncoding("utf8");

  req.on("data", (chunk) => {
    // 受信データの累積バイト数を計算する
    const chunkSize = Buffer.byteLength(chunk, "utf8");
    bodySize += chunkSize;

    // サイズ上限を超えた場合はデータの結合を中止する
    if (bodySize > MAX_BODY_SIZE) {
      hasError = true;
      onTooLarge();
      return;
    }

    body += chunk;
  });

  // リクエストボディの受信完了時の処理
  req.on("end", () => {
    // エラーが発生している場合は後続処理を実行しない
    if (hasError) {
      return;
    }

    callback(body);
  });

  // リクエスト受信時のエラーを処理する
  req.on("error", (error) => {
    hasError = true;
    console.error("リクエストの受信エラー:", error.message);
  });

  // リクエストが途中で切断された場合の処理
  req.on("close", () => {
    if (!req.complete && !hasError) {
      hasError = true;
      console.error("リクエストが途中で切断されました");
    }
  });
}

// リクエストボディのJSON文字列をJavaScriptの値に変換する
function readJsonBody(req, res, sendJson, callback) {
  readRequestBody(req, (body) => {
    let data;

    try {
      data = JSON.parse(body);
    } catch {
      sendJson(res, 400, {
        error: "Invalid JSON"
      });
      return;
    }

    // 解析したデータを後続処理へ渡す
    callback(data);
  }, () => {
    // 終了済み、または破棄済みのレスポンスへの送信を防ぐ
    if (!res.destroyed && !res.writableEnded) {
      sendJson(res, 413, {
        error: "Request body too large"
      });
    }
  });
}


// ========================================
// Todo IDの解析・検証
// ========================================

// IDが正の安全な整数であるか検証する
function isInvalidTodoId(id) {
  return !Number.isSafeInteger(id) || id <= 0;
}

// URLから取得したID文字列を数値に変換する
function parseTodoId(rawId) {
  // 先頭が0、または数字以外の文字を含むIDを拒否する
  if (!/^[1-9][0-9]*$/.test(rawId)) {
    return NaN;
  }

  return Number(rawId);
}


// ========================================
// GET /api/todos
// Todo一覧取得
// ========================================

function getTodos(res, db, sendJson) {
  let todos;

  try {
    todos = getAllTodos(db);
  } catch (error) {
    console.error("Todo一覧の取得に失敗しました:", error);

    sendJson(res, 500, {
      error: "Internal server error"
    });
    return;
  }

  sendJson(res, 200, todos);
}


// ========================================
// POST /api/todos
// Todo新規登録
// ========================================

function createTodo(req, res, db, sendJson) {
  readJsonBody(req, res, sendJson, (data) => {
    if (isInvalidRequestBody(data)) {
      sendInvalidRequestBodyError(res, sendJson);
      return;
    }

    if (isInvalidTitle(data.title)) {
      sendInvalidTitleError(res, sendJson);
      return;
    }

    // タイトルの前後の空白を除去する
    const title = data.title.trim();
    let id;

    try {
      // Todoを登録し、生成されたIDを取得する
      id = insertTodo(db, title);
    } catch (error) {
      console.error("Todoの登録に失敗しました:", error);

      sendJson(res, 500, {
        error: "Internal server error"
      });
      return;
    }

    sendJson(res, 201, { id, title });
  });
}


// ========================================
// PUT /api/todos/:id
// Todoタイトル更新
// ========================================

function updateTodo(req, res, db, sendJson) {
  const id = parseTodoId(req.url.split("/").pop());

  if (isInvalidTodoId(id)) {
    sendJson(res, 400, {
      error: "Invalid Todo ID"
    });
    return;
  }

  readJsonBody(req, res, sendJson, (data) => {
    if (isInvalidRequestBody(data)) {
      sendInvalidRequestBodyError(res, sendJson);
      return;
    }

    if (isInvalidTitle(data.title)) {
      sendInvalidTitleError(res, sendJson);
      return;
    }

    const title = data.title.trim();
    let changes;

    try {
      changes = updateTodoInDb(db, id, title);
    } catch (error) {
      console.error("Todoの更新に失敗しました:", error);

      sendJson(res, 500, {
        error: "Internal server error"
      });
      return;
    }

    // 更新対象が存在しない場合は404エラーを返す
    if (changes === 0) {
      sendJson(res, 404, {
        error: "Todo not found"
      });
      return;
    }

    sendJson(res, 200, {
      id: id,
      title: data.title.trim()
    });
  });
}


// ========================================
// DELETE /api/todos/:id
// Todo削除
// ========================================

function deleteTodo(req, res, db, sendJson) {
  const id = parseTodoId(req.url.split("/").pop());

  if (isInvalidTodoId(id)) {
    sendJson(res, 400, {
      error: "Invalid todo ID"
    });
    return;
  }

  let changes;

  try {
    changes = deleteTodoFromDb(db, id);
  } catch (error) {
    console.error("Todoの削除に失敗しました:", error);

    sendJson(res, 500, {
      error: "Internal server error"
    });
    return;
  }

  // 削除対象が存在しない場合は404エラーを返す
  if (changes === 0) {
    sendJson(res, 404, {
      error: "Todo not found"
    });
    return;
  }

  // 削除成功時はレスポンスボディを返さない
  res.statusCode = 204;
  res.end();
}


// ========================================
// PATCH /api/todos/:id/completed
// Todo完了状態更新
// ========================================

function updateTodoCompleted(req, res, db, sendJson) {
  const id = parseTodoId(req.url.split("/")[3]);

  if (isInvalidTodoId(id)) {
    sendJson(res, 400, {
      error: "Invalid Todo ID"
    });
    return;
  }

  readJsonBody(req, res, sendJson, (data) => {
    if (isInvalidRequestBody(data)) {
      sendInvalidRequestBodyError(res, sendJson);
      return;
    }

    // 完了状態がboolean型であることを確認する
    if (typeof data.completed !== "boolean") {
      sendJson(res, 400, {
        error: "completed must be a boolean"
      });
      return;
    }

    let changes;

    try {
      changes = updateTodoCompletedInDb(db, id, data.completed);
    } catch (error) {
      console.error("Todoの完了状態の更新に失敗しました:", error);

      sendJson(res, 500, {
        error: "Internal server error"
      });
      return;
    }

    // 更新対象が存在しない場合は404エラーを返す
    if (changes === 0) {
      sendJson(res, 404, {
        error: "Todo not found"
      });
      return;
    }

    sendJson(res, 200, {
      id: id,
      completed: data.completed
    });
  });
}


// ========================================
// モジュールの公開
// ========================================

module.exports = {
  getTodos,
  createTodo,
  updateTodo,
  deleteTodo,
  updateTodoCompleted
};
