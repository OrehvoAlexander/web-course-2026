
function initTodoApp() {

  const state = {
    tasks: [],
    nextId: 1,
    currentFilter: "all"
  };

  const form = document.getElementById("task-form");
  const input = document.getElementById("task-input");
  const warning = document.getElementById("warning");
  const list = document.getElementById("task-list");
  const counter = document.getElementById("counter");
  const filterButtons = document.querySelectorAll(".filter-btn");

  function addTask(text) {
    const task = {
      id: state.nextId,
      text: text,
      completed: false
    };
    state.nextId = state.nextId + 1;
    state.tasks.push(task);
  }

  function toggleTask(id) {
    state.tasks.forEach(function (task) {
      if (task.id === id) {
        task.completed = !task.completed;
      }
    });
  }

  function deleteTask(id) {
    state.tasks = state.tasks.filter(function (task) {
      return task.id !== id;
    });
  }

  function getVisibleTasks() {
    return state.tasks.filter(function (task) {
      if (state.currentFilter === "active") {
        return !task.completed;
      }
      if (state.currentFilter === "done") {
        return task.completed;
      }
      return true;
    });
  }

  function createTaskElement(task) {
    const li = document.createElement("li");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.addEventListener("change", function () {
      toggleTask(task.id);
      render();
    });

    const text = document.createElement("span");
    text.textContent = task.text;
    if (task.completed) {
      text.classList.add("completed");
    }

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Удалить";
    deleteBtn.classList.add("delete-btn");
    deleteBtn.addEventListener("click", function () {
      deleteTask(task.id);
      render();
    });

    li.appendChild(checkbox);
    li.appendChild(text);
    li.appendChild(deleteBtn);
    return li;
  }

  function renderList() {
    list.innerHTML = "";
    getVisibleTasks().forEach(function (task) {
      list.appendChild(createTaskElement(task));
    });
  }

  function renderCounter() {
    const doneCount = state.tasks.filter(function (task) {
      return task.completed;
    }).length;
    const activeCount = state.tasks.length - doneCount;
    counter.textContent = "Осталось: " + activeCount + ", Выполнено: " + doneCount;
  }

  function renderFilters() {
    filterButtons.forEach(function (btn) {
      if (btn.dataset.filter === state.currentFilter) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });
  }

  function render() {
    renderList();
    renderCounter();
    renderFilters();
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const text = input.value.trim();

    if (text === "") {
      warning.textContent = "Введите текст задачи";
      return;
    }

    warning.textContent = "";
    addTask(text);
    input.value = "";
    render();
  });

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.currentFilter = btn.dataset.filter;
      render();
    });
  });

  render();
}

initTodoApp();
