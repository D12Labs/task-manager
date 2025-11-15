const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Sample data
let tasks = [
  { id: 1, title: 'Design mockups', status: 'completed', priority: 'high', assignee: 'John Doe', dueDate: '2025-11-10' },
  { id: 2, title: 'Implement authentication', status: 'in-progress', priority: 'high', assignee: 'Jane Smith', dueDate: '2025-11-20' },
  { id: 3, title: 'Write documentation', status: 'pending', priority: 'medium', assignee: 'Bob Johnson', dueDate: '2025-11-25' },
  { id: 4, title: 'Code review', status: 'in-progress', priority: 'medium', assignee: 'Alice Brown', dueDate: '2025-11-18' },
  { id: 5, title: 'Deploy to production', status: 'pending', priority: 'low', assignee: 'Charlie Davis', dueDate: '2025-11-30' },
  { id: 6, title: 'Bug fixes', status: 'completed', priority: 'high', assignee: 'John Doe', dueDate: '2025-11-12' },
  { id: 7, title: 'Performance optimization', status: 'pending', priority: 'medium', assignee: 'Jane Smith', dueDate: '2025-11-28' },
];

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API endpoints for HTMX
app.get('/api/tasks', (req, res) => {
  const { status, priority, sort } = req.query;

  let filteredTasks = [...tasks];

  // Filter by status
  if (status && status !== 'all') {
    filteredTasks = filteredTasks.filter(task => task.status === status);
  }

  // Filter by priority
  if (priority && priority !== 'all') {
    filteredTasks = filteredTasks.filter(task => task.priority === priority);
  }

  // Sort
  if (sort) {
    filteredTasks.sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title);
      if (sort === 'dueDate') return new Date(a.dueDate) - new Date(b.dueDate);
      if (sort === 'priority') {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      }
      return 0;
    });
  }

  res.send(renderTableRows(filteredTasks));
});

app.post('/api/tasks', (req, res) => {
  const newTask = {
    id: tasks.length + 1,
    ...req.body,
    status: 'pending'
  };
  tasks.push(newTask);
  res.send(renderTableRows(tasks));
});

app.delete('/api/tasks/:id', (req, res) => {
  const id = parseInt(req.params.id);
  tasks = tasks.filter(task => task.id !== id);
  res.send(renderTableRows(tasks));
});

app.put('/api/tasks/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const taskIndex = tasks.findIndex(task => task.id === id);

  if (taskIndex !== -1) {
    tasks[taskIndex] = { ...tasks[taskIndex], ...req.body };
    res.send(renderTableRow(tasks[taskIndex]));
  } else {
    res.status(404).send('Task not found');
  }
});

// Helper function to render table rows
function renderTableRows(tasksArray) {
  return tasksArray.map(task => renderTableRow(task)).join('');
}

function renderTableRow(task) {
  const statusBadge = {
    'completed': 'badge-success',
    'in-progress': 'badge-warning',
    'pending': 'badge-info'
  }[task.status] || 'badge-ghost';

  const priorityBadge = {
    'high': 'badge-error',
    'medium': 'badge-warning',
    'low': 'badge-info'
  }[task.priority] || 'badge-ghost';

  return `
    <tr class="group hover:bg-base-200 transition-colors" id="task-${task.id}">
      <td>
        <label>
          <input type="checkbox" class="checkbox checkbox-primary" />
        </label>
      </td>
      <td>
        <div class="font-medium">${task.title}</div>
      </td>
      <td>
        <span class="badge ${statusBadge} badge-sm">${task.status}</span>
      </td>
      <td>
        <span class="badge ${priorityBadge} badge-sm">${task.priority}</span>
      </td>
      <td>${task.assignee}</td>
      <td>${task.dueDate}</td>
      <td>
        <div class="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button class="btn btn-ghost btn-xs" onclick="editTask(${task.id})">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
            </svg>
          </button>
          <button
            class="btn btn-ghost btn-xs text-error"
            hx-delete="/api/tasks/${task.id}"
            hx-target="#tasks-table-body"
            hx-confirm="Are you sure you want to delete this task?">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
            </svg>
          </button>
        </div>
      </td>
    </tr>
  `;
}

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
