document.addEventListener('DOMContentLoaded', () => {
    // Selectors
    const taskInput = document.getElementById('taskInput');
    const dateInput = document.getElementById('dateInput');
    const addBtn = document.getElementById('addBtn');
    const searchInput = document.getElementById('searchInput');
    const taskList = document.getElementById('taskList');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const clearBtn = document.getElementById('clearBtn');
    const taskCount = document.getElementById('taskCount');
    const toastContainer = document.getElementById('toastContainer');

    // State
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    let editId = null; // Track kung may ine-edit na task

    // Initialize
    renderTasks(tasks);

    // Event Listeners
    addBtn.addEventListener('click', addTask);
    
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });

    searchInput.addEventListener('input', () => {
        const activeFilter = document.querySelector('.filter-btn.active').getAttribute('data-filter');
        filterTasks(activeFilter);
    });

    clearBtn.addEventListener('click', () => {
        if(confirm('Are you sure you want to clear all tasks?')) {
            tasks = [];
            saveAndRender();
            showToast('All tasks cleared', 'info');
        }
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all
            filterBtns.forEach(b => b.classList.remove('active'));
            // Add active to clicked
            btn.classList.add('active');
            
            const filter = btn.getAttribute('data-filter');
            filterTasks(filter);
        });
    });

    // Functions
    function addTask() {
        const text = taskInput.value.trim();
        const date = dateInput.value;

        if (text === '') {
            showToast('Please enter a task!', 'error');
            return;
        }

        if (editId) {
            // Update existing task
            tasks = tasks.map(task => {
                if (task.id === editId) {
                    return { ...task, text: text, dueDate: date };
                }
                return task;
            });
            editId = null;
            addBtn.innerHTML = '<i class="fas fa-plus"></i>';
            showToast('Task updated successfully', 'success');
        } else {
            // Add new task
            const newTask = {
                id: Date.now(),
                text: text,
                completed: false,
                createdAt: new Date().toISOString(),
                dueDate: date
            };
            tasks.push(newTask);
            showToast('Task added successfully', 'success');
        }

        saveAndRender();
        taskInput.value = '';
        dateInput.value = '';
    }

    function deleteTask(id) {
        if(confirm('Delete this task?')) {
            tasks = tasks.filter(task => task.id !== id);
            // Kung binura yung task habang ine-edit ito, i-reset ang form
            if (editId === id) {
                resetForm();
            }
            saveAndRender();
            showToast('Task deleted', 'info');
        }
    }

    function toggleTask(id) {
        tasks = tasks.map(task => {
            if (task.id === id) {
                return { ...task, completed: !task.completed };
            }
            return task;
        });
        saveAndRender();
    }

    function startEdit(id) {
        const taskToEdit = tasks.find(task => task.id === id);
        if (taskToEdit) {
            taskInput.value = taskToEdit.text;
            dateInput.value = taskToEdit.dueDate || '';
            taskInput.focus();
            editId = id;
            addBtn.innerHTML = '<i class="fas fa-save"></i>'; // Change icon to save
        }
    }

    function resetForm() {
        editId = null;
        taskInput.value = '';
        dateInput.value = '';
        addBtn.innerHTML = '<i class="fas fa-plus"></i>';
    }

    function saveAndRender() {
        localStorage.setItem('tasks', JSON.stringify(tasks));
        // Re-apply current filter logic
        const activeFilter = document.querySelector('.filter-btn.active').getAttribute('data-filter');
        filterTasks(activeFilter);
    }

    function filterTasks(filter) {
        let filteredTasks = tasks;
        const searchTerm = searchInput.value.toLowerCase();

        if (filter === 'pending') {
            filteredTasks = tasks.filter(task => !task.completed);
        } else if (filter === 'completed') {
            filteredTasks = tasks.filter(task => task.completed);
        }

        if (searchTerm) {
            filteredTasks = filteredTasks.filter(task => task.text.toLowerCase().includes(searchTerm));
        }

        renderTasks(filteredTasks);
        updateCount();
    }

    function updateCount() {
        const pendingCount = tasks.filter(t => !t.completed).length;
        taskCount.innerText = `You have ${pendingCount} pending task${pendingCount !== 1 ? 's' : ''}`;
    }

    function renderTasks(tasksToRender) {
        taskList.innerHTML = '';
        
        if (tasksToRender.length === 0) {
            taskList.innerHTML = '<li style="justify-content:center; color:#9ca3af;">No tasks found</li>';
            return;
        }

        tasksToRender.forEach(task => {
            const li = document.createElement('li');
            
            // Check if overdue (Get today's date in YYYY-MM-DD format)
            const now = new Date();
            const todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
            const isOverdue = !task.completed && task.dueDate && task.dueDate < todayStr;

            if (task.completed) {
                li.className = 'completed';
            } else if (isOverdue) {
                li.className = 'overdue';
            }
            
            // Format date
            const date = new Date(task.id).toLocaleDateString('en-US', { 
                month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
            });

            // Format due date if exists
            const dueDateDisplay = task.dueDate 
                ? `<span class="task-due-date"><i class="far fa-calendar-alt"></i> Due: ${task.dueDate}</span>` 
                : '';

            li.innerHTML = `
                <div class="task-content">
                    <span class="task-text">${task.text}</span>
                    <small class="task-date">${dueDateDisplay} <i class="far fa-clock"></i> Created: ${date}</small>
                </div>
                <div class="actions">
                    <button class="edit-btn" title="Edit"><i class="fas fa-edit"></i></button>
                    <button class="delete-btn" title="Delete"><i class="fas fa-trash"></i></button>
                </div>
            `;

            // Toggle completion on click of the text area
            li.querySelector('.task-content').addEventListener('click', () => toggleTask(task.id));
            
            // Edit button logic
            li.querySelector('.edit-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                startEdit(task.id);
            });

            // Delete button logic
            li.querySelector('.delete-btn').addEventListener('click', (e) => {
                e.stopPropagation(); // Prevent toggling when deleting
                deleteTask(task.id);
            });

            taskList.appendChild(li);
        });
    }

    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i> ${message}`;
        
        toastContainer.appendChild(toast);

        // Remove after 3 seconds
        setTimeout(() => {
            toast.style.animation = 'slideIn 0.3s ease-out reverse';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
});