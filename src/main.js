import './index.css';

// --- Вспомогательные функции ---
const generateId = () => Math.random().toString(36).substring(2, 9);

const randomColor = () => {
  const colors = ['#ffffff', '#ffe9c4', '#d4fbff', '#ffc4c4'];
  return colors[Math.floor(Math.random() * colors.length)];
};

// Ниже описаны функции обновления состояния. Они принимают текущее состояние (state)
// и возвращают строго НОВОЕ состояние. Они не имеют побочных эффектов (side effects)
// и не изменяют (не мутируют) переданный им объект state.

const addTask = (state, text) => ({
  ...state, // Поверхностное копирование свойств старого состояния
  tasks: [...state.tasks, { // Создание нового массива вместо push() (иммутабельность)
    id: generateId(),
    text,
    completed: false,
    x: Math.random() * 90 + 5, // 5% to 95%
    y: Math.random() * 80 + 5, // 5% to 85%
    size: Math.random() * 8 + 6, // 6px to 14px 
    color: randomColor()
  }],
  isAddModalOpen: false
});

const toggleTask = (state, id) => ({
  ...state,
  // Использование метода .map() позволяет декларативно описать трансформацию массива.
  // Мы не пишем циклы (for/while), а передаем функцию-коллбэк, которая применяется к каждому элементу.
  tasks: state.tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t),
  selectedTaskId: null
});

const deleteTask = (state, id) => ({
  ...state,
  // Использование .filter() — еще одной функции высшего порядка.
  // Она возвращает новый массив, отбрасывая элементы, не прошедшие проверку.
  tasks: state.tasks.filter(t => t.id !== id),
  selectedTaskId: null
});

const setFilter = (state, filter) => ({
  ...state,
  filter
});

const openAddModal = (state) => ({
  ...state,
  isAddModalOpen: true
});

const closeAddModal = (state) => ({
  ...state,
  isAddModalOpen: false
});

const selectTask = (state, id) => ({
  ...state,
  selectedTaskId: id
});

// Функция filterTasks отделяет логику фильтрации от логики отображения.
// Она принимает данные и возвращает новые данные, не меняя исходные.
const filterTasks = (tasks, filter) => {
  // Словарь функций-предикатов для фильтрации
  const filters = {
    ALL: () => true,
    ACTIVE: (t) => !t.completed,
    COMPLETED: (t) => t.completed
  };
  // Передаем нужную функцию-предикат в функцию высшего порядка .filter()
  return tasks.filter(filters[filter]);
};

// --- Управление состоянием (State Management) ---
// Единственное мутабельное место в приложении, где хранится текущее состояние.
let state = {
  tasks: [],
  filter: 'ALL',
  isAddModalOpen: false,
  selectedTaskId: null
};

const loadState = () => {
  const saved = localStorage.getItem('space-tasks');
  if (saved) {
    try {
      const parsedTasks = JSON.parse(saved);
      const updatedTasks = parsedTasks.map(t => ({
        ...t,
        size: t.size < 6 ? t.size + 4 : t.size
      }));
      return { ...state, tasks: updatedTasks };
    } catch (e) {}
  }
  return state;
};

const saveState = (newState) => {
  localStorage.setItem('space-tasks', JSON.stringify(newState.tasks));
};

// Функция updateState действует как диспетчер (похоже на Redux).
// Она принимает функцию-обновлятор (чистую функцию), применяет ее к текущему состоянию,
// сохраняет результат и вызывает перерисовку UI.
const updateState = (updater) => {
  state = updater(state);
  saveState(state);
  render();
};

// --- Инициализация DOM ---
const app = document.getElementById('app');
app.innerHTML = `
  <div id="space" class="absolute inset-0 overflow-hidden">
    <!-- Background stars (static) -->
    <div id="bg-stars" class="absolute inset-0 pointer-events-none opacity-70"></div>
    <!-- Task stars -->
    <div id="task-stars" class="absolute inset-0"></div>
  </div>
  
  <!-- Логотип / Название -->
  <div class="absolute top-6 left-6 text-white text-2xl font-bold tracking-widest z-10 opacity-80 pointer-events-none select-none">
    COSMO-TASKS
  </div>
  
  <!-- Filter Controls -->
  <div class="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 z-10 bg-slate-900/80 p-1.5 rounded-full backdrop-blur-md border border-slate-700/50">
    <button id="filter-all" class="px-4 py-2 rounded-full text-sm font-medium transition-colors text-white bg-slate-700">Все</button>
    <button id="filter-active" class="px-4 py-2 rounded-full text-sm font-medium transition-colors text-slate-400 hover:text-white">Актуальные</button>
    <button id="filter-completed" class="px-4 py-2 rounded-full text-sm font-medium transition-colors text-slate-400 hover:text-white">Выполненные</button>
  </div>
  
  <!-- Add Button -->
  <button id="add-btn" class="absolute bottom-6 right-6 w-14 h-14 rounded-full bg-slate-700 text-white text-3xl flex items-center justify-center z-10 hover:bg-slate-600 transition-all shadow-[0_0_20px_rgba(51,65,85,0.6)] hover:shadow-[0_0_30px_rgba(51,65,85,0.8)] hover:scale-105 pb-1">+</button>
  
  <!-- Add Task Modal -->
  <div id="add-modal" class="hidden absolute inset-0 bg-black/60 backdrop-blur-sm z-20 items-center justify-center opacity-0 transition-opacity duration-300">
    <div class="bg-slate-900 p-6 rounded-2xl border border-slate-700 w-80 shadow-2xl transform scale-95 transition-transform duration-300" id="add-modal-content">
      <h2 class="text-white text-xl mb-4 font-medium">Новая задача</h2>
      <input id="task-input" type="text" class="w-full bg-slate-800 text-white border border-slate-600 rounded-xl p-3 mb-5 outline-none focus:border-slate-500 focus:ring-1 focus:ring-slate-500 transition-all" placeholder="Что нужно сделать?">
      <div class="flex justify-end gap-3">
        <button id="cancel-btn" class="px-4 py-2 text-slate-400 hover:text-white transition-colors">Отмена</button>
        <button id="save-btn" class="px-5 py-2 bg-slate-700 text-white rounded-xl hover:bg-slate-600 transition-colors shadow-lg shadow-slate-900/50">Создать</button>
      </div>
    </div>
  </div>

  <!-- Task Details Modal -->
  <div id="task-modal" class="hidden absolute inset-0 bg-black/60 backdrop-blur-sm z-20 items-center justify-center opacity-0 transition-opacity duration-300">
    <div class="bg-slate-900 p-8 rounded-2xl border border-slate-700 w-96 shadow-2xl text-center transform scale-95 transition-transform duration-300" id="task-modal-content">
      <div id="task-status-badge" class="inline-block px-3 py-1 rounded-full text-xs font-medium mb-4"></div>
      <h2 id="task-detail-text" class="text-white text-2xl mb-8 break-words font-medium"></h2>
      <div class="flex justify-center gap-3">
        <button id="toggle-task-btn" class="flex-1 py-3 rounded-xl font-medium transition-colors"></button>
        <button id="delete-task-btn" class="px-4 py-3 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-xl transition-colors" title="Удалить">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>
        </button>
      </div>
      <button id="close-task-btn" class="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>
    </div>
  </div>
`;

// Фон
const bgStarsContainer = document.getElementById('bg-stars');
for (let i = 0; i < 250; i++) {
  const star = document.createElement('div');
  star.className = 'absolute rounded-full bg-white';
  star.style.left = `${Math.random() * 100}%`;
  star.style.top = `${Math.random() * 100}%`;
  const size = Math.random() * 2 ; 
  star.style.width = `${size}px`;
  star.style.height = `${size}px`;
  star.style.opacity = `${Math.random() * 0.6 + 0.2}`; 
  bgStarsContainer.appendChild(star);
}

const taskStarsContainer = document.getElementById('task-stars');
const filterAllBtn = document.getElementById('filter-all');
const filterActiveBtn = document.getElementById('filter-active');
const filterCompletedBtn = document.getElementById('filter-completed');
const addBtn = document.getElementById('add-btn');
const addModal = document.getElementById('add-modal');
const addModalContent = document.getElementById('add-modal-content');
const taskInput = document.getElementById('task-input');
const cancelBtn = document.getElementById('cancel-btn');
const saveBtn = document.getElementById('save-btn');

const taskModal = document.getElementById('task-modal');
const taskModalContent = document.getElementById('task-modal-content');
const taskDetailText = document.getElementById('task-detail-text');
const taskStatusBadge = document.getElementById('task-status-badge');
const toggleTaskBtn = document.getElementById('toggle-task-btn');
const deleteTaskBtn = document.getElementById('delete-task-btn');
const closeTaskBtn = document.getElementById('close-task-btn');

addBtn.addEventListener('click', () => {
  updateState(s => openAddModal(s));
  setTimeout(() => taskInput.focus(), 100);
});

cancelBtn.addEventListener('click', () => updateState(s => closeAddModal(s)));

const handleSave = () => {
  const text = taskInput.value.trim();
  if (text) {
    updateState(s => addTask(s, text));
    taskInput.value = '';
  }
};
saveBtn.addEventListener('click', handleSave);
taskInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleSave();
  if (e.key === 'Escape') updateState(s => closeAddModal(s));
});

filterAllBtn.addEventListener('click', () => updateState(s => setFilter(s, 'ALL')));
filterActiveBtn.addEventListener('click', () => updateState(s => setFilter(s, 'ACTIVE')));
filterCompletedBtn.addEventListener('click', () => updateState(s => setFilter(s, 'COMPLETED')));

closeTaskBtn.addEventListener('click', () => updateState(s => selectTask(s, null)));
taskModal.addEventListener('click', (e) => {
  if (e.target === taskModal) updateState(s => selectTask(s, null));
});
addModal.addEventListener('click', (e) => {
  if (e.target === addModal) updateState(s => closeAddModal(s));
});

toggleTaskBtn.addEventListener('click', () => {
  if (state.selectedTaskId) {
    updateState(s => toggleTask(s, state.selectedTaskId));
  }
});

deleteTaskBtn.addEventListener('click', () => {
  if (state.selectedTaskId) {
    updateState(s => deleteTask(s, state.selectedTaskId));
  }
});

// --- Рендер функций ---
const render = () => {

  const activeClass = 'text-white bg-slate-700';
  const inactiveClass = 'text-slate-400 hover:text-white bg-transparent';
  
  filterAllBtn.className = `px-4 py-2 rounded-full text-sm font-medium transition-colors ${state.filter === 'ALL' ? activeClass : inactiveClass}`;
  filterActiveBtn.className = `px-4 py-2 rounded-full text-sm font-medium transition-colors ${state.filter === 'ACTIVE' ? activeClass : inactiveClass}`;
  filterCompletedBtn.className = `px-4 py-2 rounded-full text-sm font-medium transition-colors ${state.filter === 'COMPLETED' ? activeClass : inactiveClass}`;

  
  if (state.isAddModalOpen) {
    addModal.classList.remove('hidden');
    addModal.classList.add('flex');
    requestAnimationFrame(() => {
      addModal.classList.remove('opacity-0');
      addModalContent.classList.remove('scale-95');
    });
  } else {
    addModal.classList.add('opacity-0');
    addModalContent.classList.add('scale-95');
    setTimeout(() => {
      if (!state.isAddModalOpen) {
        addModal.classList.add('hidden');
        addModal.classList.remove('flex');
      }
    }, 300);
  }

  const selectedTask = state.tasks.find(t => t.id === state.selectedTaskId);
  if (selectedTask) {
    taskDetailText.textContent = selectedTask.text;
    
    if (selectedTask.completed) {
      taskStatusBadge.textContent = 'Выполнено';
      taskStatusBadge.className = 'inline-block px-3 py-1 rounded-full text-xs font-medium mb-4 bg-slate-800 text-slate-400 border border-slate-700';
      toggleTaskBtn.textContent = 'Вернуть в работу';
      toggleTaskBtn.className = 'flex-1 py-3 rounded-xl font-medium transition-colors bg-slate-600 text-white hover:bg-slate-500';
    } else {
      taskStatusBadge.textContent = 'Актуально';
      taskStatusBadge.className = 'inline-block px-3 py-1 rounded-full text-xs font-medium mb-4 bg-slate-700 text-slate-300 border border-slate-600';
      toggleTaskBtn.textContent = 'Завершить';
      toggleTaskBtn.className = 'flex-1 py-3 rounded-xl font-medium transition-colors bg-slate-700 text-white hover:bg-slate-600 shadow-lg shadow-slate-900/50';
    }

    taskModal.classList.remove('hidden');
    taskModal.classList.add('flex');
    requestAnimationFrame(() => {
      taskModal.classList.remove('opacity-0');
      taskModalContent.classList.remove('scale-95');
    });
  } else {
    taskModal.classList.add('opacity-0');
    taskModalContent.classList.add('scale-95');
    setTimeout(() => {
      if (!state.selectedTaskId) {
        taskModal.classList.add('hidden');
        taskModal.classList.remove('flex');
      }
    }, 300);
  }

  // Рендер звезд
  const visibleTasks = filterTasks(state.tasks, state.filter);
  
  taskStarsContainer.innerHTML = '';
  
  visibleTasks.forEach(task => {
    const starContainer = document.createElement('div');
    starContainer.className = 'absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-0 hover:z-10';
    starContainer.style.left = `${task.x}%`;
    starContainer.style.top = `${task.y}%`;
    
    const star = document.createElement('div');
    star.className = 'rounded-full transition-all duration-300 group-hover:scale-150';
    star.style.width = `${task.size}px`;
    star.style.height = `${task.size}px`;
    
    if (task.completed) {
      star.style.backgroundColor = '#94a3b8'; 
      star.style.boxShadow = '0 0 8px 2px rgba(148, 163, 184, 0.6)';
      star.style.opacity = '0.8'; 
    } else {
      star.style.backgroundColor = task.color;
      star.style.boxShadow = `0 0 ${task.size * 3}px ${task.size}px ${task.color}80, 0 0 ${task.size * 6}px ${task.size * 2}px ${task.color}40`;
      star.style.animation = `twinkle ${Math.random() * 2 + 2}s infinite alternate`;
    }

    const tooltip = document.createElement('div');
    tooltip.className = 'absolute top-full left-1/2 -translate-x-1/2 mt-3 px-3 py-1.5 bg-slate-900/90 text-white text-xs rounded-lg border border-slate-700 opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity duration-200 shadow-xl backdrop-blur-sm';
    tooltip.textContent = task.text.length > 25 ? task.text.substring(0, 25) + '...' : task.text;
    
    starContainer.appendChild(star);
    starContainer.appendChild(tooltip);

    starContainer.addEventListener('click', () => updateState(s => selectTask(s, task.id)));
    
    taskStarsContainer.appendChild(starContainer);
  });
};

state = loadState();
render();
