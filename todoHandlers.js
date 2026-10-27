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

const {
  isInvalidTitle,
  MAX_TITLE_LENGTH
} = require("./todoValidation");

// HTTPリクエストボディを取得する
function readRequestBody(req, callback) {
  let body = "";

  req.setEncoding("utf8");

  req.on("data", (chunk) => {
    body += chunk;
  });

  req.on("end", () => {
    callback(body);
  });
}

// GETの処理
function getTodos(res, db, sendJson) {
  const todosFromDb = getAllTodos(db);

  sendJson(res, 200, todosFromDb);
}

// POST処理
function createTodo(req, res, db, sendJson) {
  readRequestBody(req, (body) => {
    let data;

    try {
      data = JSON.parse(body);  
    } catch (error) {
      sendJson(res, 400, {  
        error: "Invalid JSON"
      });
      return;
    }
    if (
      data === null ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) {
      sendJson(res, 400, {
        error: "Request body must be an object"
      });
      return;
    }

    if (isInvalidTitle(data.title)) {
      sendInvalidTitleError(res, sendJson);
      return;
    }

    const title = data.title.trim();
    const id = insertTodo(db, title);

    const newTodo = {
      id: id,
      title: title
    };

    sendJson(res, 201, newTodo);
  });
}

// PUT処理
function updateTodo(req, res, db, sendJson) {
  const id = Number(req.url.split("/").pop());

    readRequestBody(req, (body) => {  //bodyを取得 => 呼び出し元の処理
      let data;

      try {
      data = JSON.parse(body);
      } catch (error) {
        sendJson(res, 400, {
          error: "Invalid JSON"
        });
        return;
      }

      if (
        data === null ||
        typeof data !== "object" ||
        Array.isArray(data)
      ) {
        sendJson(res, 400, {
          error: "Request body must be an object"
        });
        return;
      }

      if (isInvalidTitle(data.title)) {
        sendInvalidTitleError(res, sendJson);
        return;
      }
    
    const title = data.title.trim();

    const changes = updateTodoInDb(db, id, title);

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
  const id = Number(req.url.split("/").pop());

  const changes = deleteTodoFromDb(db, id);

  if (changes === 0) {
    sendJson(res, 404, {
      error: "Todo not found"
    });
    return;
  }

  res.statusCode = 204;
  res.end();
}

// Todoの完了状態を更新する
function updateTodoCompleted(req, res, db, sendJson) {
  const id = Number(req.url.split("/")[3]);

  readRequestBody(req, (body) => {
    let data;

    try {
      data = JSON.parse(body);
    } catch {
      sendJson(res, 400, { error: "Invalid JSON" });
      return;
    }

    if (  //データ型確認
      data ===null ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) {sendJson(res,400, {
        error: "Request body must be a JSON object"
    })
    return;
  }

    if (typeof data.completed !== "boolean") {  //真偽値判定
      sendJson(res, 400, {
        error: "completed must be a boolean"
      });
      return;
    }

    const changes = updateTodoCompletedInDb(
      db,
      id,
      data.completed
    );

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