const taskInput = document.getElementById('taskInput');
const addTaskBtn = document.getElementById('addTaskBtn');
const taskList = document.getElementById('taskList');
const taskCounter = document.getElementById('taskCounter');
const clearCompletedBtn = document.getElementById('clearCompletedBtn');
const toast = document.getElementById('toast');
const filterButtons = document.querySelectorAll('.filter-btn');
const themeToggle = document.getElementById('themeToggle');

let tasks = [];
let activeFilter = 'all';
let theme = localStorage.getItem('todoTheme') || 'light';

function saveTasks() {
  localStorage.setItem('todoTasks', JSON.stringify(tasks));
}

function loadTasks() {
  const stored = localStorage.getItem('todoTasks');
  if (stored) {
    try {
      tasks = JSON.parse(stored);
    } catch (err) {
      tasks = [];
    }
  }
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', theme);
  const icon = theme === 'dark' ? 'fa-sun' : 'fa-moon';
  themeToggle.innerHTML = `<i class="fa-solid ${icon}"></i>`;
  localStorage.setItem('todoTheme', theme);
}

function countActiveTasks() {
  return tasks.filter(task => !task.completed).length;
}

function updateCounter() {
  const remaining = countActiveTasks();
  taskCounter.textContent = `${remaining} item${remaining === 1 ? '' : 's'} left`;
}

function updateFilterButtons() {
  filterButtons.forEach((button) => {
    button.classList.toggle('active', button.dataset.filter === activeFilter);
  });
}

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(showToast.timeoutId);
  showToast.timeoutId = window.setTimeout(() => toast.classList.remove('visible'), 2600);
}

function getFilteredTasks() {
  if (activeFilter === 'active') return tasks.filter(task => !task.completed);
  if (activeFilter === 'completed') return tasks.filter(task => task.completed);
  return tasks;
}

function createTaskItem(task) {
  const li = document.createElement('li');
  li.className = 'task-item';
  li.draggable = true;
  li.dataset.id = task.id;

  const checkboxWrapper = document.createElement('label');
  checkboxWrapper.className = 'task-checkbox';
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = task.completed;
  const checkboxFill = document.createElement('span');
  checkboxFill.className = 'checkbox-custom';
  checkboxWrapper.appendChild(checkbox);
  checkboxWrapper.appendChild(checkboxFill);

  const contentDiv = document.createElement('div');
  contentDiv.className = 'task-content';
  const taskLabel = document.createElement('span');
  taskLabel.className = 'task-label';
  taskLabel.textContent = task.title;
  if (task.completed) taskLabel.classList.add('completed');
  taskLabel.tabIndex = 0;
  taskLabel.dataset.id = task.id;
  taskLabel.title = 'Double-click to edit';

  const meta = document.createElement('div');
  meta.className = 'task-meta';
  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'delete-btn';
  deleteBtn.type = 'button';
  deleteBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
  deleteBtn.title = 'Delete task';

  contentDiv.appendChild(taskLabel);
  meta.appendChild(deleteBtn);

  li.appendChild(checkboxWrapper);
  li.appendChild(contentDiv);
  li.appendChild(meta);

  checkbox.addEventListener('change', () => {
    task.completed = checkbox.checked;
    taskLabel.classList.toggle('completed', task.completed);
    saveTasks();
    updateCounter();
    renderTasks();
  });

  deleteBtn.addEventListener('click', () => {
    tasks = tasks.filter((item) => item.id !== task.id);
    saveTasks();
    renderTasks();
  });

  taskLabel.addEventListener('dblclick', () => enableEditing(task, taskLabel));
  taskLabel.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      enableEditing(task, taskLabel);
    }
  });

  li.addEventListener('dragstart', () => li.classList.add('dragging'));
  li.addEventListener('dragend', () => li.classList.remove('dragging'));

  return li;
}

function enableEditing(task, label) {
  const originalText = task.title;
  label.contentEditable = 'true';
  label.focus();
  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(label);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);

  const finishEdit = () => {
    label.contentEditable = 'false';
    const newText = label.textContent.trim();
    if (!newText) {
      task.title = originalText;
      label.textContent = originalText;
    } else {
      task.title = newText;
      label.textContent = newText;
      saveTasks();
    }
  };

  const cancelEdit = (event) => {
    if (event.key === 'Escape') {
      label.textContent = originalText;
      finishEdit();
    }
  };

  label.addEventListener('blur', finishEdit, { once: true });
  label.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      finishEdit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancelEdit(event);
    }
  }, { once: true });
}

function renderTasks() {
  taskList.innerHTML = '';
  const filtered = getFilteredTasks();
  if (filtered.length === 0) {
    const emptyMessage = document.createElement('li');
    emptyMessage.className = 'task-item';
    emptyMessage.style.justifyContent = 'center';
    emptyMessage.textContent = activeFilter === 'completed' ? 'No completed tasks yet.' : activeFilter === 'active' ? 'No active tasks left.' : 'Add your first task to get started.';
    taskList.appendChild(emptyMessage);
  } else {
    filtered.forEach((task) => taskList.appendChild(createTaskItem(task)));
  }
  updateCounter();
  updateFilterButtons();
}

function addTask() {
  const title = taskInput.value.trim();
  if (!title) return;
  tasks.unshift({ id: Date.now().toString(), title, completed: false });
  taskInput.value = '';
  saveTasks();
  renderTasks();
}

taskInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    addTask();
  }
});

addTaskBtn.addEventListener('click', addTask);

clearCompletedBtn.addEventListener('click', () => {
  // When clicked, this MUST:
  // 1. Filter out ALL completed tasks (checked=true)
  // 2. Update tasks array with only active tasks
  // 3. Re-render entire list
  // 4. Save to localStorage
  // 5. Update counter to 0
  // 6. Show confirmation (visual feedback/toast)
  // 7. Switch filter to "All" automatically
  activeFilter = 'all';
  tasks = tasks.filter(task => !task.completed);
  saveTasks();
  renderTasks();
  updateCounter();
  showToast('Completed tasks removed');
});

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    renderTasks();
  });
});

function initDragAndDrop() {
  let dragOverElement = null;

  taskList.addEventListener('dragover', (event) => {
    event.preventDefault();
    const draggingItem = document.querySelector('.dragging');
    const afterElement = getDragAfterElement(taskList, event.clientY);
    if (!afterElement) {
      taskList.appendChild(draggingItem);
      return;
    }
    taskList.insertBefore(draggingItem, afterElement);
  });

  taskList.addEventListener('drop', () => {
    const order = Array.from(taskList.querySelectorAll('.task-item')).map((item) => item.dataset.id);
    tasks = order.map((id) => tasks.find((task) => task.id === id)).filter(Boolean);
    saveTasks();
    renderTasks();
  });
}

function getDragAfterElement(container, y) {
  const draggableElements = [...container.querySelectorAll('.task-item:not(.dragging)')];
  return draggableElements.reduce((closest, child) => {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;
    if (offset < 0 && offset > closest.offset) {
      return { offset, element: child };
    }
    return closest;
  }, { offset: Number.NEGATIVE_INFINITY }).element;
}

themeToggle.addEventListener('click', () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  applyTheme();
});

function init() {
  loadTasks();
  applyTheme();
  renderTasks();
  initDragAndDrop();
}

init();
