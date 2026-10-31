//APIの処理

const { getAllTodos,
        insertTodo,
        updateTodoInDb,
        deleteTodoFromDb,
        updateTodoCompletedInDb 
} = require("./todoRepository");

// タイトルが不正な場合のエラーレスポンス
function sendInvalidTitleError(res, sendJson) {
  sendJson(res, 400, {
    error: `Title must be between 1 and ${MAX_TITLE_LENGTH} characters`
  });
}

// リクエストボディが正しいオブジェクト形式かチェック
function isInvalidRequestBody(data) {
  return (
    data === null ||
    typeof data !== "object" ||
    Array.isArray(data)
  );
}
// タイトルが不正かチェック
const {
  isInvalidTitle,
  MAX_TITLE_LENGTH
} = require("./todoValidation");

// 不正なリクエストボディのエラーレスポンス
function sendInvalidRequestBodyError(res, sendJson) {
  sendJson(res, 400, {
    error: "Request body must be an object"
  });
}

const MAX_BODY_SIZE = 10 * 1024;  //最大サイズ10KB

// HTTPリクエストボディを取得する
function readRequestBody(req, callback, onTooLarge) {
  let body = "";
  let hasError = false;
  let bodySize = 0;

  req.setEncoding("utf8");

  // データを受信したときの処理
  req.on("data", (chunk) => {
    const chunkSize = Buffer.byteLength(chunk, "utf8");  //受信したchunkのサイズを取得
    bodySize += chunkSize;  // 受信したデータのサイズを加算
    if (bodySize > MAX_BODY_SIZE) {
      hasError = true;
      onTooLarge();
      return;
    }
    body += chunk;
  });

  // データの受信が完了したときの処理
  req.on("end", () => {
    if (hasError) {  //errの場合はcallbackを呼ばない
      return;
    }
    callback(body);
  });

  // エラーが発生したときの処理
  req.on("error", (error) => {
    hasError = true;
    console.error("リクエストの受信エラー:", error.message);
  });

  // クライアントが接続を切断したときの処理
  req.on("close", () => {
    if (!req.complete && !hasError) { 
      hasError = true;
      console.error("リクエストが途中で切断されました");
    }
  })
}

// リクエストボディをJSONに変換する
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

    callback(data);

  }, () => {
   if (!res.destroyed && !res.writableEnded) {
    sendJson(res, 413, { error: "Request body too large" });
    }
  });
}
// IDが不正かチェック
function isInvalidTodoId(id) {
  return !Number.isSafeInteger(id) || id <= 0; // 安全な整数でない、または0以下のIDは不正
}

function parseTodoId(rawId) {
  if (!/^[1-9][0-9]*$/.test(rawId)) {  // 先頭が0で始まる場合や数字以外の文字が含まれる場合は不正
    return NaN;
  }

  return Number(rawId);
}
//　↑ 共通関数


// GETの処理
function getTodos(res, db, sendJson) {
  let todos;

  try {
    todos = getAllTodos(db); //DBからTodo一覧を取得
  } catch (error) {
    console.error("Todo一覧の取得に失敗しました:", error);

    sendJson(res, 500, {  
      error: "Internal server error"
    });
    return;
  }

  sendJson(res, 200, todos);
}

// POST処理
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

    const title = data.title.trim();
    let id;

    try {
      id = insertTodo(db, title);  //DBにTodoを登録し、生成されたIDを取得
    } catch (error) {
      console.error("Todoの登録に失敗しました:", error);
    
      sendJson(res, 500, {
        error: "Internal server error"
      });
      return;
    }

    sendJson(res, 201, { id, title });

    sendJson(res, 201, newTodo);
  });
}

// PUT処理
function updateTodo(req, res, db, sendJson) {
  const id = parseTodoId(req.url.split("/").pop());

    if (isInvalidTodoId(id)) {
      sendJson(res, 400, { error: "Invalid Todo ID" });  //不正なIDの場合は400エラーを返す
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

// DELETE処理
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

  if (changes === 0) {
    sendJson(res, 404, {
      error: "Todo not found"
    });
    return;
  }

  res.statusCode = 204;
  res.end();
}

// PATCH処理
function updateTodoCompleted(req, res, db, sendJson) {
  const id = parseTodoId(req.url.split("/")[3]);

  if (isInvalidTodoId(id)) {
    sendJson(res, 400, { error: "Invalid Todo ID" }); //不正なIDの場合は400エラーを返す
    return;
  }
  // PATCHリクエストのボディを読み込む(JSON解析)
  readJsonBody(req, res, sendJson, (data) => {
    if (isInvalidRequestBody(data)) {
      sendInvalidRequestBodyError(res, sendJson);
      return;
    }

    if (typeof data.completed !== "boolean") {  //真偽値判定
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

    if (changes === 0) {
      sendJson(res, 404, { error: "Todo not found" });
      return;
    }

    sendJson(res, 200, {
      id: id,
      completed: data.completed
    });
  });
}

module.exports = {
  getTodos,
  createTodo,
  updateTodo,
  deleteTodo,
  updateTodoCompleted
};