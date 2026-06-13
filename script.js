// ─── State ───────────────────────────────────────────────────
let todos = JSON.parse(localStorage.getItem('todos')) || [];
let currentFilter = 'all';
let searchQuery = '';
let editingId = null;

// Pomodoro State
const POMO_MODES = {
  work:  { label: 'Focus Time',   mins: 25 },
  short: { label: 'Short Break',  mins: 5  },
  long:  { label: 'Long Break',   mins: 15 }
};
let pomoMode       = 'work';
let pomoRunning    = false;
let pomoInterval   = null;
let pomoTimeLeft   = POMO_MODES.work.mins * 60;
let pomoTotal      = POMO_MODES.work.mins * 60;
let pomoSessions   = parseInt(localStorage.getItem('pomoSessions')) || 0;
let pomoToday      = parseInt(localStorage.getItem('pomoToday'))    || 0;

// ─── DOM ─────────────────────────────────────────────────────
const todoInput       = document.getElementById('todoInput');
const addBtn          = document.getElementById('addBtn');
const todoList        = document.getElementById('todoList');
const taskCount       = document.getElementById('taskCount');
const clearCompleted  = document.getElementById('clearCompleted');
const filterBtns      = document.querySelectorAll('.filter-btn');
const searchInput     = document.getElementById('searchInput');
const themeToggle     = document.getElementById('themeToggle');
const prioritySelect  = document.getElementById('prioritySelect');
const dueDateInput    = document.getElementById('dueDateInput');

// Pomodoro DOM
const pomoTimeEl   = document.getElementById('pomoTime');
const pomoLabel    = document.getElementById('pomoLabel');
const pomoRingFill = document.getElementById('pomoRingFill');
const pomoStart    = document.getElementById('pomoStart');
const pomoReset    = document.getElementById('pomoReset');
const pomoCountEl  = document.getElementById('pomoCount');
const pomoTodayEl  = document.getElementById('pomoToday');
const pomoModeBtns = document.querySelectorAll('.pomo-mode-btn');
const pomoCountSide = document.getElementById('pomoCountSide');

// Modal DOM
const editModal    = document.getElementById('editModal');
const editInput    = document.getElementById('editInput');
const editPriority = document.getElementById('editPriority');
const editDueDate  = document.getElementById('editDueDate');
const editSave     = document.getElementById('editSave');
const editCancel   = document.getElementById('editCancel');

// ─── Theme ───────────────────────────────────────────────────
function initTheme() {
  const t = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', t);
  themeToggle.textContent = t === 'dark' ? '🌙' : '☀️';
}

themeToggle.addEventListener('click', () => {
  const cur = document.documentElement.getAttribute('data-theme');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
  themeToggle.textContent = next === 'dark' ? '🌙' : '☀️';
});

// ─── Todos ───────────────────────────────────────────────────
function saveTodos() {
  localStorage.setItem('todos', JSON.stringify(todos));
}

function addTodo() {
  const text = todoInput.value.trim();
  if (!text) {
    todoInput.style.borderColor = 'var(--danger)';
    setTimeout(() => todoInput.style.borderColor = '', 1000);
    return;
  }

  todos.unshift({
    id: Date.now(),
    text,
    completed: false,
    priority: prioritySelect.value,
    dueDate: dueDateInput.value || null,
    createdAt: new Date().toISOString()
  });

  saveTodos();
  renderTodos();
  todoInput.value = '';
  dueDateInput.value = '';
  prioritySelect.value = 'medium';
  todoInput.focus();
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  saveTodos();
  renderTodos();
}

function toggleTodo(id) {
  todos = todos.map(t =>
    t.id === id ? { ...t, completed: !t.completed } : t
  );
  saveTodos();
  renderTodos();
}

function openEditModal(id) {
  const todo = todos.find(t => t.id === id);
  if (!todo) return;
  editingId = id;
  editInput.value = todo.text;
  editPriority.value = todo.priority;
  editDueDate.value = todo.dueDate || '';
  editModal.classList.add('open');
  editInput.focus();
}

function saveEdit() {
  const text = editInput.value.trim();
  if (!text) return;
  todos = todos.map(t =>
    t.id === editingId
      ? { ...t, text, priority: editPriority.value,
          dueDate: editDueDate.value || null }
      : t
  );
  saveTodos();
  renderTodos();
  closeModal();
}

function closeModal() {
  editModal.classList.remove('open');
  editingId = null;
}

function clearCompletedTodos() {
  todos = todos.filter(t => !t.completed);
  saveTodos();
  renderTodos();
}

// ─── Filtering ───────────────────────────────────────────────
function getFiltered() {
  return todos.filter(t => {
    const matchSearch = t.text.toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchFilter =
      currentFilter === 'all'       ? true :
      currentFilter === 'active'    ? !t.completed :
      currentFilter === 'completed' ? t.completed :
      currentFilter === t.priority;
    return matchSearch && matchFilter;
  });
}

// ─── Render ──────────────────────────────────────────────────
function renderTodos() {
  const filtered = getFiltered();
  todoList.innerHTML = '';

  if (!filtered.length) {
    todoList.innerHTML = `
      <div class="empty-state">
        ${currentFilter === 'completed'
          ? '✅ No completed tasks!'
          : searchQuery
          ? '🔍 No tasks match your search'
          : '📝 No tasks yet — add one above!'}
      </div>`;
    updateCount();
    return;
  }

  filtered.forEach(todo => {
    const li      = document.createElement('li');
    const overdue = todo.dueDate && !todo.completed &&
                    new Date(todo.dueDate) < new Date();
    const dueTxt  = todo.dueDate
      ? `📅 ${new Date(todo.dueDate).toLocaleDateString()}`
      : '';

    li.className = `todo-item priority-${todo.priority}
                    ${todo.completed ? 'completed' : ''}`;

    li.innerHTML = `
      <input type="checkbox" ${todo.completed ? 'checked' : ''}>
      <div class="todo-content">
        <span class="todo-text">${escapeHTML(todo.text)}</span>
        <div class="todo-meta">
          <span>${
            todo.priority === 'high'   ? '🔴 High'   :
            todo.priority === 'medium' ? '🟡 Medium' : '🟢 Low'
          }</span>
          ${dueTxt ? `
            <span class="due-date ${overdue ? 'overdue' : ''}">
              ${overdue ? '⚠️ ' : ''}${dueTxt}
            </span>` : ''}
        </div>
      </div>
      <div class="todo-actions">
        <button class="edit-btn" title="Edit">✏️</button>
        <button class="delete-btn" title="Delete">🗑️</button>
      </div>
    `;

    li.querySelector('input[type="checkbox"]')
      .addEventListener('change', () => toggleTodo(todo.id));
    li.querySelector('.edit-btn')
      .addEventListener('click',  () => openEditModal(todo.id));
    li.querySelector('.delete-btn')
      .addEventListener('click',  () => deleteTodo(todo.id));

    todoList.appendChild(li);
  });

  updateCount();
}

function updateCount() {
  const n = todos.filter(t => !t.completed).length;
  taskCount.textContent = `${n} task${n !== 1 ? 's' : ''} left`;
}

// ─── Pomodoro ────────────────────────────────────────────────
const CIRCUMFERENCE = 503;

function updatePomoRing() {
  const offset = CIRCUMFERENCE - (pomoTimeLeft / pomoTotal) * CIRCUMFERENCE;
  pomoRingFill.style.strokeDashoffset = offset;
  pomoRingFill.style.stroke =
    pomoMode !== 'work'              ? 'var(--success)' :
    pomoTimeLeft <= 10               ? 'var(--danger)'  :
                                       'var(--primary)';
}

function updatePomoDisplay() {
  const m = Math.floor(pomoTimeLeft / 60).toString().padStart(2, '0');
  const s = (pomoTimeLeft % 60).toString().padStart(2, '0');
  pomoTimeEl.textContent = `${m}:${s}`;
  document.title = pomoRunning
    ? `${m}:${s} — TaskFlow Pro`
    : 'TaskFlow Pro';
  updatePomoRing();
}

function startPomo() {
  if (pomoRunning) {
    clearInterval(pomoInterval);
    pomoRunning = false;
    pomoStart.textContent = '▶ Resume';
    return;
  }

  pomoRunning = true;
  pomoStart.textContent = '⏸ Pause';

  pomoInterval = setInterval(() => {
    if (pomoTimeLeft > 0) {
      pomoTimeLeft--;
      updatePomoDisplay();
    } else {
      clearInterval(pomoInterval);
      pomoRunning = false;
      pomoStart.textContent = '▶ Start';

      if (pomoMode === 'work') {
        pomoSessions++;
        pomoToday++;
        localStorage.setItem('pomoSessions', pomoSessions);
        localStorage.setItem('pomoToday',    pomoToday);
        updatePomoStats();
        alert('🍅 Pomodoro complete! Take a break!');
      } else {
        alert('✅ Break over! Time to focus!');
      }
    }
  }, 1000);
}

function resetPomo() {
  clearInterval(pomoInterval);
  pomoRunning = false;
  pomoStart.textContent = '▶ Start';
  pomoTimeLeft = pomoTotal;
  updatePomoDisplay();
}

function setPomoMode(mode) {
  clearInterval(pomoInterval);
  pomoRunning = false;
  pomoStart.textContent = '▶ Start';
  pomoMode  = mode;
  pomoTotal = POMO_MODES[mode].mins * 60;
  pomoTimeLeft = pomoTotal;
  pomoLabel.textContent = POMO_MODES[mode].label;
  pomoModeBtns.forEach(b =>
    b.classList.toggle('active', b.dataset.mode === mode)
  );
  updatePomoDisplay();
}

function updatePomoStats() {
  if (pomoCountEl)   pomoCountEl.textContent   = pomoSessions;
  if (pomoCountSide) pomoCountSide.textContent  = pomoSessions;
  if (pomoTodayEl)   pomoTodayEl.textContent    = pomoToday;
}

// ─── Event Listeners ─────────────────────────────────────────
addBtn.addEventListener('click', addTodo);
todoInput.addEventListener('keypress', e => {
  if (e.key === 'Enter') addTodo();
});

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderTodos();
  });
});

searchInput.addEventListener('input', e => {
  searchQuery = e.target.value;
  renderTodos();
});

clearCompleted.addEventListener('click', clearCompletedTodos);
pomoStart.addEventListener('click', startPomo);
pomoReset.addEventListener('click', resetPomo);

pomoModeBtns.forEach(btn =>
  btn.addEventListener('click', () => setPomoMode(btn.dataset.mode))
);

editSave.addEventListener('click', saveEdit);
editCancel.addEventListener('click', closeModal);
editInput.addEventListener('keypress', e => {
  if (e.key === 'Enter') saveEdit();
});

editModal.addEventListener('click', e => {
  if (e.target === editModal) closeModal();
});

// ─── Helper ──────────────────────────────────────────────────
function escapeHTML(str) {
  return str
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#039;');
}

// ─── Init ────────────────────────────────────────────────────
initTheme();
updatePomoDisplay();
updatePomoStats();
renderTodos();