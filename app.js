"use strict";

const API_BASE = "http://localhost:8000";
const CATEGORY_COLORS = ["sage", "blue", "peach", "lilac", "rose", "yellow"];
const DEFAULT_CATEGORIES = [
  { id: "study", name: "Учёба", color: "blue" },
  { id: "work", name: "Работа", color: "peach" },
  { id: "personal", name: "Личное", color: "sage" },
];

const dateAt = (offset, hour = 17) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
};

const seedTasks = () => [
  { id: -1, title: "Подготовить презентацию для проекта", description: "Собрать основные идеи и оформить первые слайды", deadline: dateAt(0, 18), is_completed: false, tag: "work", position: 0, created_at: dateAt(-2, 10) },
  { id: -2, title: "Разобраться с новой темой по математике", description: "Посмотреть конспект и решить пару задач", deadline: dateAt(0, 20), is_completed: false, tag: "study", position: 1, created_at: dateAt(-1, 11) },
  { id: -3, title: "Заказать продукты на неделю", description: "", deadline: dateAt(1, 12), is_completed: false, tag: "personal", position: 2, created_at: dateAt(-1, 14) },
  { id: -4, title: "Ответить на письмо команды", description: "Обсудить время встречи на следующей неделе", deadline: dateAt(2, 16), is_completed: true, tag: "work", position: 3, created_at: dateAt(-3, 9) },
  { id: -5, title: "Выделить время на прогулку", description: "Немного отдохнуть и переключиться", deadline: null, is_completed: false, tag: "personal", position: 4, created_at: dateAt(0, 9) },
];

const state = {
  tasks: [],
  categories: DEFAULT_CATEGORIES.map((category) => ({ ...category })),
  categoryApiAvailable: false,
  editingCategoryId: null,
  mode: "loading",
  category: "all",
  view: "all",
  status: "all",
  query: "",
  sort: "position",
  editingId: null,
  draggedId: null,
  toastTimer: null,
};

const elements = {
  connectionStatus: document.querySelector("#connection-status"),
  connectionLabel: document.querySelector("#connection-label"),
  tasksList: document.querySelector("#tasks-list"),
  search: document.querySelector("#search-input"),
  modal: document.querySelector("#task-modal"),
  form: document.querySelector("#task-form"),
  formError: document.querySelector("#form-error"),
  saveButton: document.querySelector("#save-task-button"),
  toast: document.querySelector("#toast"),
  categoriesModal: document.querySelector("#categories-modal"),
  categoryEditor: document.querySelector("#category-editor"),
  categoryForm: document.querySelector("#category-form"),
  categoryFormError: document.querySelector("#category-form-error"),
  categorySaveButton: document.querySelector("#save-category-button"),
};

const localDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const isOverdue = (task) =>
  Boolean(task.deadline && !task.is_completed && new Date(task.deadline).getTime() < Date.now());

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const detail = await response.text();
    const error = new Error(detail || `Сервер ответил с ошибкой ${response.status}`);
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

function setConnectionMode(mode) {
  state.mode = mode;
  elements.connectionStatus.classList.remove("is-api", "is-demo", "is-error");
  elements.connectionStatus.classList.add(mode === "api" ? "is-api" : mode === "demo" ? "is-demo" : "is-error");
  elements.connectionLabel.textContent =
    mode === "api" ? "Синхронизация включена" : mode === "demo" ? "Демо-режим · API недоступен" : "Ошибка подключения";
}

function setTasks(tasks) {
  if (!Array.isArray(tasks)) {
    throw new Error("Сервер вернул неверный формат списка задач.");
  }
  state.tasks = [...tasks].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  render();
}

async function loadTasks() {
  try {
    const tasks = await apiRequest("/todos");
    setConnectionMode("api");
    setTasks(tasks);
    await loadCategories();
  } catch (error) {
    if (error instanceof TypeError) {
      setConnectionMode("demo");
      state.categories = DEFAULT_CATEGORIES.map((category) => ({ ...category }));
      state.categoryApiAvailable = true;
      state.tasks = seedTasks().sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
      render();
      return;
    }
    setConnectionMode("error");
    render();
    showToast(`Не удалось загрузить задачи: ${error.message}`, true);
  }
}

function normalizeCategories(categories) {
  if (!Array.isArray(categories) || categories.some((category) =>
    !category || (typeof category.id !== "string" && typeof category.id !== "number") ||
    typeof category.name !== "string" || !category.name.trim()
  )) {
    throw new Error("Сервер вернул неверный формат категорий.");
  }
  const normalized = categories.map((category) => ({
    id: String(category.id),
    name: category.name.trim(),
    color: CATEGORY_COLORS.includes(category.color) ? category.color : "sage",
  }));
  const ids = new Set(normalized.map((category) => category.id));
  if (ids.size !== normalized.length || ids.has("all")) {
    throw new Error("Сервер вернул повторяющиеся или зарезервированные ID категорий.");
  }
  return normalized;
}

async function loadCategories() {
  try {
    state.categories = normalizeCategories(await apiRequest("/categories"));
    state.categoryApiAvailable = true;
  } catch (error) {
    state.categories = DEFAULT_CATEGORIES.map((category) => ({ ...category }));
    state.categoryApiAvailable = false;
    if (error.status !== 404) {
      showToast(`Не удалось загрузить категории: ${error.message}`, true);
    }
  }
  render();
}

function findCategory(id) {
  return state.categories.find((category) => String(category.id) === String(id));
}

function categoryName(id) {
  return findCategory(id)?.name ?? "Без категории";
}

function categoryColor(id) {
  const color = findCategory(id)?.color;
  return CATEGORY_COLORS.includes(color) ? color : "sage";
}

function normalizeSearchText(value) {
  return String(value ?? "")
    .toLocaleLowerCase("ru")
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function editDistance(left, right) {
  const rows = left.length + 1;
  const columns = right.length + 1;
  const distance = Array.from({ length: rows }, () => new Array(columns).fill(0));
  for (let row = 0; row < rows; row += 1) distance[row][0] = row;
  for (let column = 0; column < columns; column += 1) distance[0][column] = column;

  for (let row = 1; row < rows; row += 1) {
    for (let column = 1; column < columns; column += 1) {
      const substitutionCost = left[row - 1] === right[column - 1] ? 0 : 1;
      distance[row][column] = Math.min(
        distance[row - 1][column] + 1,
        distance[row][column - 1] + 1,
        distance[row - 1][column - 1] + substitutionCost,
      );
      if (
        row > 1 &&
        column > 1 &&
        left[row - 1] === right[column - 2] &&
        left[row - 2] === right[column - 1]
      ) {
        distance[row][column] = Math.min(distance[row][column], distance[row - 2][column - 2] + 1);
      }
    }
  }
  return distance[left.length][right.length];
}

function matchesSearch(query, text) {
  const queryTokens = normalizeSearchText(query).split(" ").filter(Boolean);
  const textTokens = normalizeSearchText(text).split(" ").filter(Boolean);
  if (!queryTokens.length) return true;

  return queryTokens.every((queryToken) => {
    const maxDistance = queryToken.length < 3 ? 0 : queryToken.length < 6 ? 1 : queryToken.length < 11 ? 2 : 3;
    return textTokens.some((textToken) =>
      textToken.includes(queryToken) ||
      (maxDistance > 0 &&
        Math.abs(textToken.length - queryToken.length) <= maxDistance &&
        editDistance(queryToken, textToken) <= maxDistance)
    );
  });
}

function taskCountLabel(count) {
  const lastTwo = count % 100;
  const last = count % 10;
  const noun = lastTwo >= 11 && lastTwo <= 14
    ? "задач"
    : last === 1
      ? "задача"
      : last >= 2 && last <= 4
        ? "задачи"
        : "задач";
  return `${count} ${noun}`;
}

function renderCategories() {
  const selectedCategoryExists = state.category === "all" || findCategory(state.category);
  if (!selectedCategoryExists) state.category = "all";

  const links = state.categories.map((category) => {
    const count = state.tasks.filter((task) => String(task.tag) === String(category.id)).length;
    const selected = String(state.category) === String(category.id) ? " is-selected" : "";
    return `<button class="category-link${selected}" type="button" data-category="${escapeHtml(category.id)}"><span class="category-dot dot-${categoryColor(category.id)}"></span><span>${escapeHtml(category.name)}</span><span class="category-count">${count}</span></button>`;
  }).join("");

  document.querySelector("#category-links").innerHTML = links;
  const allButton = document.querySelector('[data-category="all"]');
  allButton.classList.toggle("is-selected", state.category === "all");

  const select = document.querySelector("#task-tag");
  const currentValue = select.value;
  select.innerHTML = state.categories.map((category) =>
    `<option value="${escapeHtml(category.id)}">${escapeHtml(category.name)}</option>`
  ).join("");
  if (findCategory(currentValue)) select.value = currentValue;
  else if (state.categories.length) select.value = String(state.categories[0].id);

  renderCategoryManager();
}

function renderCategoryManager() {
  const list = document.querySelector("#category-manager-list");
  list.innerHTML = state.categories.map((category) => {
    const count = state.tasks.filter((task) => String(task.tag) === String(category.id)).length;
    const actionsDisabled = state.mode !== "demo" && !state.categoryApiAvailable;
    const deleteDisabled = actionsDisabled || state.categories.length <= 1 || (state.mode === "api" && count > 0);
    const deleteTitle = state.mode === "api" && count > 0 ? "Перенеси задачи в другой список перед удалением" : "Удалить";
    return `<div class="category-manager-item"><span class="category-dot dot-${categoryColor(category.id)}"></span><span class="category-manager-name">${escapeHtml(category.name)}</span><span class="category-manager-count">${taskCountLabel(count)}</span><span class="category-manager-actions"><button class="category-manager-action" type="button" data-category-action="edit" data-category-id="${escapeHtml(category.id)}" aria-label="Изменить категорию ${escapeHtml(category.name)}" title="Изменить" ${actionsDisabled ? "disabled" : ""}>✎</button><button class="category-manager-action delete" type="button" data-category-action="delete" data-category-id="${escapeHtml(category.id)}" aria-label="Удалить категорию ${escapeHtml(category.name)}" title="${deleteTitle}" ${deleteDisabled ? "disabled" : ""}>×</button></span></div>`;
  }).join("");

  const notice = document.querySelector("#categories-api-notice");
  const unavailable = state.mode !== "demo" && !state.categoryApiAvailable;
  notice.hidden = !unavailable;
  notice.textContent = unavailable
    ? "Текущий API пока не поддерживает категории. Интерфейс управления готов, но для сохранения изменений нужны методы GET, POST, PATCH и DELETE /categories и поддержка новых категорий в задачах."
    : "";
  document.querySelector("#add-category-button").disabled = unavailable;
}

function openCategoryManager() {
  renderCategoryManager();
  elements.categoriesModal.hidden = false;
  document.body.classList.add("modal-open");
  document.querySelector("#add-category-button").focus();
}

function closeCategoryManager() {
  elements.categoriesModal.hidden = true;
  elements.categoryEditor.hidden = true;
  elements.categoryFormError.textContent = "";
  state.editingCategoryId = null;
  document.body.classList.remove("modal-open");
}

function showCategoryEditor(category = null) {
  state.editingCategoryId = category?.id ?? null;
  elements.categoryForm.reset();
  elements.categoryFormError.textContent = "";
  document.querySelector("#category-name").value = category?.name ?? "";
  document.querySelector("#category-color").value = category?.color ?? "sage";
  elements.categorySaveButton.innerHTML = category
    ? 'Сохранить изменения <span aria-hidden="true">→</span>'
    : 'Сохранить категорию <span aria-hidden="true">→</span>';
  elements.categoryEditor.hidden = false;
  window.setTimeout(() => document.querySelector("#category-name").focus(), 30);
}

async function submitCategory(event) {
  event.preventDefault();
  elements.categoryFormError.textContent = "";
  const isEditing = state.editingCategoryId !== null;
  const formData = new FormData(elements.categoryForm);
  const name = String(formData.get("name") ?? "").trim();
  const color = String(formData.get("color") ?? "sage");
  if (!name) {
    elements.categoryFormError.textContent = "Укажи название категории.";
    document.querySelector("#category-name").focus();
    return;
  }
  if (!CATEGORY_COLORS.includes(color)) {
    elements.categoryFormError.textContent = "Выбери цвет из списка.";
    return;
  }
  if (state.categories.some((category) =>
    category.name.toLocaleLowerCase("ru") === name.toLocaleLowerCase("ru") &&
    String(category.id) !== String(state.editingCategoryId)
  )) {
    elements.categoryFormError.textContent = "Категория с таким названием уже есть.";
    return;
  }

  const payload = { name, color };
  elements.categorySaveButton.disabled = true;
  try {
    if (state.mode === "demo") {
      if (isEditing) {
        state.categories = state.categories.map((category) =>
          String(category.id) === String(state.editingCategoryId) ? { ...category, ...payload } : category
        );
      } else {
        state.categories.push({ id: `preview-${Date.now()}`, ...payload });
      }
    } else {
      if (!state.categoryApiAvailable) {
        throw new Error("Сначала нужно добавить поддержку категорий в API.");
      }
      const path = isEditing
        ? `/categories/${encodeURIComponent(state.editingCategoryId)}`
        : "/categories";
      const saved = await apiRequest(path, {
        method: isEditing ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      const category = normalizeCategories([saved])[0];
      if (isEditing) {
        state.categories = state.categories.map((item) =>
          String(item.id) === String(state.editingCategoryId) ? category : item
        );
      } else {
        state.categories.push(category);
      }
    }

    state.editingCategoryId = null;
    elements.categoryEditor.hidden = true;
    render();
    renderCategoryManager();
    showToast(isEditing ? "Категория обновлена." : "Категория добавлена.");
  } catch (error) {
    elements.categoryFormError.textContent = `Не удалось сохранить категорию: ${error.message}`;
  } finally {
    elements.categorySaveButton.disabled = false;
  }
}

async function deleteCategory(id) {
  const category = findCategory(id);
  if (!category || state.categories.length <= 1) return;
  const usageCount = state.tasks.filter((task) => String(task.tag) === String(id)).length;
  if (state.mode === "api" && usageCount > 0) {
    showToast("Сначала перенеси задачи в другой список, затем удали категорию.", true);
    return;
  }
  const message = usageCount
    ? `Удалить категорию «${category.name}»? В демо-задачах задачи перейдут в другой список.`
    : `Удалить категорию «${category.name}»?`;
  if (!window.confirm(message)) return;

  try {
    if (state.mode === "demo") {
      const replacement = state.categories.find((item) => String(item.id) !== String(id));
      state.tasks = state.tasks.map((task) =>
        String(task.tag) === String(id) ? { ...task, tag: replacement.id } : task
      );
    } else {
      if (!state.categoryApiAvailable) {
        throw new Error("Сначала нужно добавить поддержку категорий в API.");
      }
      await apiRequest(`/categories/${encodeURIComponent(id)}`, { method: "DELETE" });
    }
    state.categories = state.categories.filter((item) => String(item.id) !== String(id));
    if (String(state.category) === String(id)) state.category = "all";
    if (state.editingCategoryId !== null && String(state.editingCategoryId) === String(id)) {
      state.editingCategoryId = null;
      elements.categoryEditor.hidden = true;
    }
    render();
    renderCategoryManager();
    showToast("Категория удалена.");
  } catch (error) {
    showToast(`Не удалось удалить категорию: ${error.message}`, true);
  }
}

function formatDeadline(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const today = localDateKey(new Date());
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const dateKey = localDateKey(date);
  const clock = new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(date);
  if (dateKey === today) return { text: `Сегодня, ${clock}`, type: isOverdue({ deadline: value, is_completed: false }) ? "overdue" : "today" };
  if (dateKey === localDateKey(tomorrowDate)) return { text: `Завтра, ${clock}`, type: "" };
  return {
    text: `${new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short" }).format(date)}, ${clock}`,
    type: isOverdue({ deadline: value, is_completed: false }) ? "overdue" : "",
  };
}

function filteredTasks() {
  const query = state.query.trim();
  return state.tasks.filter((task) => {
    if (state.category !== "all" && task.tag !== state.category) return false;
    if (state.view === "today" && (!task.deadline || localDateKey(new Date(task.deadline)) !== localDateKey(new Date()))) return false;
    if (state.view === "upcoming" && (!task.deadline || new Date(task.deadline).getTime() < Date.now() || task.is_completed)) return false;
    if (state.view === "completed" && !task.is_completed) return false;
    if (state.status === "open" && task.is_completed) return false;
    if (state.status === "overdue" && !isOverdue(task)) return false;
    if (query) {
      const searchableText = [task.title, task.description, categoryName(task.tag)].join(" ");
      if (!matchesSearch(query, searchableText)) return false;
    }
    return true;
  });
}

function renderTask(task, canReorder) {
  const tag = { label: categoryName(task.tag), className: `tag-${categoryColor(task.tag)}` };
  const deadline = formatDeadline(task.deadline);
  const completedClass = task.is_completed ? " is-completed" : "";
  const overdueBadge = isOverdue(task)
    ? '<span class="task-deadline is-overdue">Просрочено</span>'
    : "";
  const deadlineBadge = deadline
    ? `<span class="task-deadline ${deadline.type === "overdue" ? "is-overdue" : deadline.type === "today" ? "is-today" : ""}">${escapeHtml(deadline.text)}</span>`
    : "";
  const description = task.description
    ? `<p class="task-description">${escapeHtml(task.description)}</p>`
    : "";

  return `
    <article class="task-card${completedClass}" data-task-id="${escapeHtml(task.id)}" ${canReorder && !task.is_completed ? 'draggable="true"' : ""}>
      <button class="task-checkbox${task.is_completed ? " is-checked" : ""}" type="button" data-action="toggle" aria-label="${task.is_completed ? "Вернуть задачу в активные" : "Отметить задачу выполненной"}" aria-pressed="${Boolean(task.is_completed)}"></button>
      <div class="task-main">
        <p class="task-title">${escapeHtml(task.title)}</p>
        ${description}
        <div class="task-meta">
          <span class="task-tag ${tag.className}">${escapeHtml(tag.label)}</span>
          ${deadlineBadge}
          ${overdueBadge}
        </div>
      </div>
      <div class="task-actions">
        ${canReorder && !task.is_completed ? '<span class="drag-handle" aria-label="Перетащить задачу" title="Перетащить задачу">⠿</span>' : ""}
        <button class="task-action" type="button" data-action="edit" aria-label="Редактировать задачу" title="Редактировать">✎</button>
        <button class="task-action delete" type="button" data-action="delete" aria-label="Удалить задачу" title="Удалить">×</button>
      </div>
    </article>`;
}

function renderList() {
  const tasks = filteredTasks();
  const canReorder =
    state.sort === "position" &&
    state.query === "" &&
    state.category === "all" &&
    state.view === "all" &&
    state.status === "all";

  if (state.sort === "deadline") {
    tasks.sort((a, b) => (a.deadline ? new Date(a.deadline).getTime() : Infinity) - (b.deadline ? new Date(b.deadline).getTime() : Infinity));
  } else if (state.sort === "created") {
    tasks.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
  } else {
    tasks.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  }

  document.querySelector("#visible-count").textContent = String(tasks.length);
  document.querySelector("#list-footnote").textContent = canReorder && tasks.some((task) => !task.is_completed)
    ? "Перетаскивай задачи, чтобы расположить их в своём порядке."
    : state.query || state.category !== "all" || state.status !== "all" || state.view !== "all"
      ? "Поиск работает по названию, описанию и категории."
      : "";

  if (state.mode === "error" && state.tasks.length === 0) {
    elements.tasksList.innerHTML = `<div class="task-empty"><div><div class="empty-illustration">!</div><p class="empty-title">Не удалось загрузить задачи</p><p class="empty-copy">Проверь, запущен ли API на ${API_BASE}, и обнови страницу.</p><button class="empty-add" type="button" data-action="retry">Попробовать ещё раз</button></div></div>`;
    return;
  }

  if (tasks.length === 0) {
    const hasFilters = state.query || state.category !== "all" || state.status !== "all" || state.view !== "all";
    elements.tasksList.innerHTML = `
      <div class="task-empty">
        <div>
          <div class="empty-illustration">${hasFilters ? "⌕" : "✓"}</div>
          <p class="empty-title">${hasFilters ? "Ничего не нашлось" : "Пока всё спокойно"}</p>
          <p class="empty-copy">${hasFilters ? "Попробуй изменить запрос или фильтр — нужная задача обязательно найдётся." : "Добавь первую задачу, а дальше будем двигаться шаг за шагом."}</p>
          ${hasFilters ? "" : '<button class="empty-add" type="button" data-action="add">+ Добавить задачу</button>'}
        </div>
      </div>`;
    return;
  }

  elements.tasksList.innerHTML = tasks.map((task) => renderTask(task, canReorder)).join("");
}

function renderSummary() {
  const total = state.tasks.length;
  const completed = state.tasks.filter((task) => task.is_completed).length;
  const overdue = state.tasks.filter(isOverdue).length;
  const open = total - completed;
  const donePercent = total ? Math.round((completed / total) * 100) : 0;

  document.querySelector("#total-count").textContent = String(total);
  document.querySelector("#completed-count").textContent = String(completed);
  document.querySelector("#open-count").textContent = String(open);
  document.querySelector("#overdue-count").textContent = String(overdue);
  document.querySelector("#nav-all-count").textContent = String(total);
  document.querySelector("#completed-note").textContent = total ? `${donePercent}% от списка` : "классно идёшь";
  document.querySelector("#completion-bar").style.width = `${donePercent}%`;
  document.querySelector("#focus-progress-bar").style.width = `${donePercent}%`;
  document.querySelector("#focus-caption").textContent = total ? `Готово ${donePercent}% — так держать` : "Начни с одной задачи";

}

function renderHeading() {
  const date = new Date();
  const greetingDate = new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "long" }).format(date);
  const topbarDate = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" }).format(date);
  document.querySelector("#greeting-date").textContent = greetingDate.toLocaleUpperCase("ru");
  document.querySelector("#topbar-date").textContent = topbarDate;

  const title = state.view === "today" ? "План на сегодня" :
    state.view === "upcoming" ? "Всё, что впереди" :
      state.view === "completed" ? "Уже сделано" : "Всё под контролем";
  document.querySelector("#page-title").innerHTML = `${title}<span class="title-spark">✳</span>`;
  document.querySelector("#list-title").textContent =
    state.view === "today" ? "Задачи на сегодня" :
      state.view === "upcoming" ? "Предстоящие задачи" :
        state.view === "completed" ? "Выполненные задачи" :
          state.category === "all" ? "Мои задачи" : `Список «${categoryName(state.category)}»`;
  document.querySelector("#page-subtitle").textContent =
    state.view === "completed" ? "Каждая галочка — это маленькая победа." :
      state.view === "today" ? "Выбери свой темп и двигайся по порядку." :
        "Небольшой план — уже хороший старт.";
}

function render() {
  renderCategories();
  renderSummary();
  renderHeading();
  renderList();
}

function showToast(message, isError = false) {
  window.clearTimeout(state.toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.toggle("is-error", isError);
  elements.toast.classList.add("is-visible");
  state.toastTimer = window.setTimeout(() => elements.toast.classList.remove("is-visible"), 3400);
}

function getTask(id) {
  return state.tasks.find((task) => String(task.id) === String(id));
}

async function runMutation(action, successMessage) {
  try {
    await action();
    render();
    showToast(successMessage);
  } catch (error) {
    showToast(`Не удалось сохранить изменения: ${error.message}`, true);
  }
}

function openModal(task = null) {
  state.editingId = task ? task.id : null;
  elements.form.reset();
  elements.formError.textContent = "";
  document.querySelector("#modal-title").textContent = task ? "Изменить задачу" : "Добавить задачу";
  elements.saveButton.innerHTML = task ? 'Сохранить изменения <span aria-hidden="true">→</span>' : 'Сохранить задачу <span aria-hidden="true">→</span>';
  document.querySelector("#task-title").value = task?.title ?? "";
  document.querySelector("#task-description").value = task?.description ?? "";
  document.querySelector("#task-tag").value = task?.tag ?? (state.category !== "all" ? state.category : "study");
  document.querySelector("#task-deadline").value = task?.deadline
    ? new Date(new Date(task.deadline).getTime() - new Date(task.deadline).getTimezoneOffset() * 60000).toISOString().slice(0, 16)
    : "";
  elements.modal.hidden = false;
  document.body.classList.add("modal-open");
  window.setTimeout(() => document.querySelector("#task-title").focus(), 30);
}

function closeModal() {
  elements.modal.hidden = true;
  document.body.classList.remove("modal-open");
  state.editingId = null;
}

function formatFormDeadline(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("Проверь формат срока выполнения.");
  return date.toISOString();
}

async function submitTask(event) {
  event.preventDefault();
  elements.formError.textContent = "";
  const isEditing = state.editingId !== null;
  const formData = new FormData(elements.form);
  const title = String(formData.get("title") ?? "").trim();
  if (!title) {
    elements.formError.textContent = "Напиши, что нужно сделать.";
    document.querySelector("#task-title").focus();
    return;
  }
  const payload = {
    title,
    description: String(formData.get("description") ?? "").trim() || null,
    deadline: formatFormDeadline(String(formData.get("deadline") ?? "")),
    tag: String(formData.get("tag")),
  };

  elements.saveButton.disabled = true;
  try {
    if (state.mode === "demo") {
      if (state.editingId !== null) {
        state.tasks = state.tasks.map((task) => task.id === state.editingId ? { ...task, ...payload } : task);
      } else {
        const nextId = state.tasks.reduce((min, task) => Math.min(min, Number(task.id) || 0), 0) - 1;
        state.tasks.push({ id: nextId, ...payload, is_completed: false, position: state.tasks.length, created_at: new Date().toISOString() });
      }
    } else {
      const task = state.editingId === null
        ? await apiRequest("/todos", { method: "POST", body: JSON.stringify(payload) })
        : await apiRequest(`/todos/${encodeURIComponent(state.editingId)}`, { method: "PATCH", body: JSON.stringify(payload) });
      if (state.editingId === null) state.tasks.push(task);
      else state.tasks = state.tasks.map((item) => item.id === state.editingId ? task : item);
    }
    closeModal();
    render();
    showToast(isEditing ? "Изменения сохранены." : "Задача добавлена — так держать!");
  } catch (error) {
    elements.formError.textContent = `Не удалось сохранить задачу: ${error.message}`;
  } finally {
    elements.saveButton.disabled = false;
  }
}

async function toggleTask(task) {
  await runMutation(async () => {
    const isCompleted = !task.is_completed;
    if (state.mode === "demo") {
      state.tasks = state.tasks.map((item) => item.id === task.id ? { ...item, is_completed: isCompleted } : item);
    } else {
      const updated = await apiRequest(`/todos/${encodeURIComponent(task.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ is_completed: isCompleted }),
      });
      state.tasks = state.tasks.map((item) => item.id === task.id ? updated : item);
    }
  }, task.is_completed ? "Задача снова в активном списке." : "Отлично! Ещё одно дело готово.");
}

async function deleteTask(task) {
  if (!window.confirm(`Удалить задачу «${task.title}»?`)) return;
  await runMutation(async () => {
    if (state.mode !== "demo") {
      await apiRequest(`/todos/${encodeURIComponent(task.id)}`, { method: "DELETE" });
    }
    state.tasks = state.tasks.filter((item) => item.id !== task.id);
    state.tasks.forEach((item, index) => { item.position = index; });
  }, "Задача удалена.");
}

async function reorderTasks(sourceId, targetId) {
  if (sourceId === targetId) return;
  const remaining = state.tasks.filter((task) => !task.is_completed);
  const completed = state.tasks.filter((task) => task.is_completed);
  const from = remaining.findIndex((task) => String(task.id) === String(sourceId));
  const to = remaining.findIndex((task) => String(task.id) === String(targetId));
  if (from < 0 || to < 0) return;
  const [moved] = remaining.splice(from, 1);
  remaining.splice(to, 0, moved);
  const reordered = [...remaining, ...completed].map((task, position) => ({ ...task, position }));

  await runMutation(async () => {
    if (state.mode !== "demo") {
      await apiRequest("/todos/order", {
        method: "PUT",
        body: JSON.stringify({ task_ids: reordered.map((task) => task.id) }),
      });
    }
    state.tasks = reordered;
  }, "Порядок задач обновлён.");
}

function setActiveButton(selector, attribute, value) {
  document.querySelectorAll(selector).forEach((button) => {
    button.classList.toggle("is-active", button.dataset[attribute] === value);
    if (button.dataset[attribute] === value) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  });
}

document.querySelector("#add-task-button").addEventListener("click", () => openModal());
document.querySelector("#modal-close").addEventListener("click", closeModal);
document.querySelector("#cancel-task-button").addEventListener("click", closeModal);
document.querySelector("#manage-categories-button").addEventListener("click", openCategoryManager);
document.querySelector("#categories-modal-close").addEventListener("click", closeCategoryManager);
document.querySelector("#add-category-button").addEventListener("click", () => showCategoryEditor());
document.querySelector("#cancel-category-button").addEventListener("click", () => {
  elements.categoryEditor.hidden = true;
  state.editingCategoryId = null;
  elements.categoryFormError.textContent = "";
});
elements.modal.addEventListener("click", (event) => {
  if (event.target === elements.modal) closeModal();
});
elements.categoriesModal.addEventListener("click", (event) => {
  if (event.target === elements.categoriesModal) closeCategoryManager();
});
elements.form.addEventListener("submit", submitTask);
elements.categoryForm.addEventListener("submit", submitCategory);
elements.search.addEventListener("input", (event) => {
  state.query = event.target.value;
  renderList();
});

document.querySelector("#category-nav").addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  state.category = button.dataset.category;
  render();
});

document.querySelector("#category-manager-list").addEventListener("click", (event) => {
  const button = event.target.closest("[data-category-action]");
  if (!button) return;
  const category = findCategory(button.dataset.categoryId);
  if (!category) return;
  if (button.dataset.categoryAction === "edit") showCategoryEditor(category);
  if (button.dataset.categoryAction === "delete") void deleteCategory(category.id);
});

document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => {
    state.view = button.dataset.view;
    setActiveButton("[data-view]", "view", state.view);
    if (state.view === "completed") state.status = "all";
    setActiveButton("[data-status]", "status", state.status);
    render();
  });
});

document.querySelectorAll("[data-status]").forEach((button) => {
  button.addEventListener("click", () => {
    state.status = button.dataset.status;
    if (state.view === "completed") {
      state.view = "all";
      setActiveButton("[data-view]", "view", state.view);
    }
    setActiveButton("[data-status]", "status", state.status);
    render();
  });
});

document.querySelector("#sort-button").addEventListener("click", () => {
  const sorts = ["position", "deadline", "created"];
  state.sort = sorts[(sorts.indexOf(state.sort) + 1) % sorts.length];
  document.querySelector("#sort-label").textContent =
    state.sort === "position" ? "Мой порядок" : state.sort === "deadline" ? "По сроку" : "Сначала новые";
  renderList();
});

elements.tasksList.addEventListener("click", (event) => {
  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;
  const { action } = actionButton.dataset;
  const card = actionButton.closest("[data-task-id]");
  if (action === "add") {
    openModal();
    return;
  }
  if (action === "retry") {
    loadTasks();
    return;
  }
  if (!card) return;
  const task = getTask(card.dataset.taskId);
  if (!task) return;
  if (action === "toggle") toggleTask(task);
  if (action === "edit") openModal(task);
  if (action === "delete") deleteTask(task);
});

elements.tasksList.addEventListener("dragstart", (event) => {
  const card = event.target.closest(".task-card[draggable='true']");
  if (!card) return;
  state.draggedId = card.dataset.taskId;
  card.classList.add("is-dragging");
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", state.draggedId);
});

elements.tasksList.addEventListener("dragover", (event) => {
  const card = event.target.closest(".task-card[draggable='true']");
  if (!card || card.dataset.taskId === state.draggedId) return;
  event.preventDefault();
  card.classList.add("is-drop-target");
});

elements.tasksList.addEventListener("dragleave", (event) => {
  event.target.closest(".task-card")?.classList.remove("is-drop-target");
});

elements.tasksList.addEventListener("drop", (event) => {
  const card = event.target.closest(".task-card[draggable='true']");
  if (!card || !state.draggedId) return;
  event.preventDefault();
  void reorderTasks(state.draggedId, card.dataset.taskId);
});

elements.tasksList.addEventListener("dragend", () => {
  state.draggedId = null;
  elements.tasksList.querySelectorAll(".is-dragging, .is-drop-target").forEach((card) => {
    card.classList.remove("is-dragging", "is-drop-target");
  });
});

document.addEventListener("keydown", (event) => {
  const target = event.target;
  const typing = target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
  if (event.key === "Escape") {
    if (!elements.categoriesModal.hidden) closeCategoryManager();
    else if (!elements.modal.hidden) closeModal();
  }
  if (!elements.categoriesModal.hidden && !typing) return;
  if (typing || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key.toLocaleLowerCase("ru") === "n") openModal();
  if (event.key === "/" && elements.modal.hidden) {
    event.preventDefault();
    elements.search.focus();
  }
});

renderHeading();
loadTasks();
