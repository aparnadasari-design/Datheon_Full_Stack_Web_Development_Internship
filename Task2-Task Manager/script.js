// 1. State: load saved tasks, or start with an empty array
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let filter = 'all';

const form = document.getElementById('task-form');
const input = document.getElementById('task-input');
const category = document.getElementById('category');
const dueDate = document.getElementById('due-date');
const list = document.getElementById('task-list');
const filterBtns = document.querySelectorAll('[data-filter]');

// 2. Save to localStorage (objects must become text first)
function save() {
  localStorage.setItem('tasks', JSON.stringify(tasks));
}

// 3. READ: draw the list on the page
function render() {
  list.innerHTML = '';
  const visible = tasks.filter(t =>
    filter === 'all' || (filter === 'active' ? !t.done : t.done));

  if (visible.length === 0) {
    list.innerHTML = '<li class="empty">No tasks here</li>';
    return;
  }
  visible.forEach(t => {
    const li = document.createElement('li');
    li.dataset.id = t.id;
    if (t.done) li.classList.add('done');
    li.innerHTML = `
      <input type="checkbox" class="toggle" ${t.done ? 'checked' : ''}>
      <div class="info">
        <span class="title"></span>
        <small><span class="tag ${t.category.toLowerCase()}">${t.category}</span>
        ${t.due ? 'Due: ' + t.due : ''}</small>
      </div>
      <button class="edit">Edit</button>
      <button class="delete">Delete</button>`;
    li.querySelector('.title').textContent = t.title; // safe: no HTML injection
    list.appendChild(li);
  });
}

// 4. CREATE
form.addEventListener('submit', e => {
  e.preventDefault();
  const title = input.value.trim();
  if (!title) return;
  tasks.push({ id: Date.now(), title, category: category.value, due: dueDate.value, done: false });
  save();
  render();
  form.reset();
});

// 5. UPDATE (complete/edit) and DELETE, using one click listener on the list
list.addEventListener('click', e => {
  const li = e.target.closest('li[data-id]');
  if (!li) return;
  const id = Number(li.dataset.id);
  const task = tasks.find(t => t.id === id);

  if (e.target.classList.contains('delete')) {
    tasks = tasks.filter(t => t.id !== id);
  } else if (e.target.classList.contains('edit')) {
    const newTitle = prompt('Edit task:', task.title);
    if (newTitle && newTitle.trim()) task.title = newTitle.trim();
  } else if (e.target.classList.contains('toggle')) {
    task.done = !task.done;
  } else {
    return;
  }
  save();
  render();
});

// 6. Filters
filterBtns.forEach(btn => btn.addEventListener('click', () => {
  filter = btn.dataset.filter;
  filterBtns.forEach(b => b.classList.toggle('active', b === btn));
  render();
}));

render(); // draw saved tasks when the page loads