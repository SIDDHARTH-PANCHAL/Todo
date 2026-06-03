const API_URL = "/api/";

const elements = {
  form: document.querySelector("#taskForm"),
  input: document.querySelector("#taskInput"),
  list: document.querySelector("#taskList"),
  template: document.querySelector("#taskTemplate"),
  emptyState: document.querySelector("#emptyState"),
  status: document.querySelector("#statusLine"),
  totalCount: document.querySelector("#totalCount"),
  openCount: document.querySelector("#openCount"),
  refreshButton: document.querySelector("#refreshButton"),
  filterButtons: document.querySelectorAll(".filter-button")
};

const state = {
  todos: [],
  filter: "all"
};

function setStatus(message, isError = false) {
  elements.status.textContent = message;
  elements.status.classList.toggle("error", isError);
}

async function request(path = "", options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    },
    ...options
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `Request failed with status ${response.status}`);
  }

  const contentType = response.headers.get("content-type") || "";
  return contentType.includes("application/json") ? response.json() : response.text();
}

function visibleTodos() {
  if (state.filter === "active") {
    return state.todos.filter((todo) => !todo.done);
  }

  if (state.filter === "done") {
    return state.todos.filter((todo) => todo.done);
  }

  return state.todos;
}

function pluralize(count, label) {
  return `${count} ${label}${count === 1 ? "" : "s"}`;
}

function render() {
  const todos = visibleTodos();
  const openTodos = state.todos.filter((todo) => !todo.done).length;

  elements.totalCount.textContent = pluralize(state.todos.length, "task");
  elements.openCount.textContent = `${openTodos} open`;
  elements.emptyState.classList.toggle("hidden", todos.length > 0);
  elements.list.innerHTML = "";

  todos.forEach((todo) => {
    const item = elements.template.content.firstElementChild.cloneNode(true);
    const checkbox = item.querySelector(".task-check");
    const title = item.querySelector(".task-title");
    const deleteButton = item.querySelector(".delete-button");

    item.classList.toggle("done", todo.done);
    checkbox.checked = todo.done;
    title.value = todo.task;
    deleteButton.setAttribute("aria-label", `Delete ${todo.task}`);

    checkbox.addEventListener("change", () => updateTodo(todo.id, { done: checkbox.checked }));
    title.addEventListener("change", () => {
      const nextTask = title.value.trim();
      if (!nextTask) {
        title.value = todo.task;
        return;
      }
      updateTodo(todo.id, { task: nextTask });
    });
    title.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        title.blur();
      }
    });
    deleteButton.addEventListener("click", () => deleteTodo(todo.id));

    elements.list.appendChild(item);
  });
}

async function loadTodos() {
  try {
    setStatus("Loading tasks...");
    state.todos = await request();
    render();
    setStatus("Connected to backend.");
  } catch (error) {
    setStatus("Could not reach the backend. Start the backend on port 8000, then refresh.", true);
  }
}

async function addTodo(task) {
  try {
    const todo = await request("", {
      method: "POST",
      body: JSON.stringify({ task, done: false })
    });
    state.todos.unshift(todo);
    render();
    setStatus("Task added.");
  } catch (error) {
    setStatus("Could not add the task.", true);
  }
}

async function updateTodo(id, changes) {
  const current = state.todos.find((todo) => todo.id === id);
  if (!current) return;

  const previous = { ...current };
  Object.assign(current, changes);
  render();

  try {
    const updated = await request(String(id), {
      method: "PUT",
      body: JSON.stringify(changes)
    });
    state.todos = state.todos.map((todo) => (todo.id === id ? updated : todo));
    render();
    setStatus("Task updated.");
  } catch (error) {
    state.todos = state.todos.map((todo) => (todo.id === id ? previous : todo));
    render();
    setStatus("Could not update the task.", true);
  }
}

async function deleteTodo(id) {
  const previousTodos = [...state.todos];
  state.todos = state.todos.filter((todo) => todo.id !== id);
  render();

  try {
    await request(String(id), { method: "DELETE" });
    setStatus("Task deleted.");
  } catch (error) {
    state.todos = previousTodos;
    render();
    setStatus("Could not delete the task.", true);
  }
}

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const task = elements.input.value.trim();
  if (!task) return;
  elements.input.value = "";
  addTodo(task);
});

elements.refreshButton.addEventListener("click", loadTodos);

elements.filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    state.filter = button.dataset.filter;
    elements.filterButtons.forEach((item) => {
      const isActive = item === button;
      item.classList.toggle("active", isActive);
      item.setAttribute("aria-selected", String(isActive));
    });
    render();
  });
});

loadTodos();
