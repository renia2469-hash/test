// State Management
let tasks = JSON.parse(localStorage.getItem('ukladacz_tasks')) || [];
const dayStartInput = document.getElementById('day-start');
const dayEndInput = document.getElementById('day-end');
const taskForm = document.getElementById('task-form');
const isFixedCheckbox = document.getElementById('is-fixed');
const fixedTimeContainer = document.getElementById('fixed-time-container');
const timelineContainer = document.getElementById('timeline');
const clearTasksBtn = document.getElementById('clear-tasks');

// Initialize
function init() {
    setupEventListeners();
    updateSchedule();
}

function setupEventListeners() {
    isFixedCheckbox.addEventListener('change', (e) => {
        fixedTimeContainer.classList.toggle('hidden', !e.target.checked);
        if (e.target.checked) {
            document.getElementById('fixed-time').setAttribute('required', '');
        } else {
            document.getElementById('fixed-time').removeAttribute('required');
        }
    });

    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        addTask();
    });

    clearTasksBtn.addEventListener('click', () => {
        if (confirm('Czy na pewno chcesz wyczyścić wszystkie zadania?')) {
            tasks = [];
            saveAndRender();
        }
    });

    [dayStartInput, dayEndInput].forEach(input => {
        input.addEventListener('change', updateSchedule);
    });
}

function addTask() {
    const name = document.getElementById('task-name').value;
    const duration = parseInt(document.getElementById('task-duration').value);
    const priority = parseInt(document.getElementById('task-priority').value);
    const isFixed = isFixedCheckbox.checked;
    const fixedTime = document.getElementById('fixed-time').value;

    const newTask = {
        id: Date.now(),
        name,
        duration,
        priority,
        isFixed,
        fixedTime: isFixed ? fixedTime : null,
        scheduledStart: null,
        scheduledEnd: null
    };

    tasks.push(newTask);
    taskForm.reset();
    fixedTimeContainer.classList.add('hidden');
    saveAndRender();
}

function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveAndRender();
}

function saveAndRender() {
    localStorage.setItem('ukladacz_tasks', JSON.stringify(tasks));
    updateSchedule();
}

// Scheduling Algorithm
function updateSchedule() {
    const startMins = timeToMins(dayStartInput.value);
    const endMins = timeToMins(dayEndInput.value);
    
    // Reset scheduling
    tasks.forEach(t => {
        t.scheduledStart = null;
        t.scheduledEnd = null;
    });

    // 1. Handle Fixed Tasks
    const fixedTasks = tasks.filter(t => t.isFixed).sort((a, b) => timeToMins(a.fixedTime) - timeToMins(b.fixedTime));
    
    fixedTasks.forEach(task => {
        const tStart = timeToMins(task.fixedTime);
        task.scheduledStart = tStart;
        task.scheduledEnd = tStart + task.duration;
    });

    // 2. Handle Flexible Tasks
    const flexibleTasks = tasks.filter(t => !t.isFixed).sort((a, b) => b.priority - a.priority || b.duration - a.duration);
    
    // Greedy placement
    flexibleTasks.forEach(task => {
        let bestStart = findFirstGap(task.duration, startMins, endMins);
        if (bestStart !== null) {
            task.scheduledStart = bestStart;
            task.scheduledEnd = bestStart + task.duration;
        }
    });

    renderTimeline();
}

function findFirstGap(duration, dayStart, dayEnd) {
    // Get all scheduled intervals sorted
    const occupied = tasks
        .filter(t => t.scheduledStart !== null)
        .map(t => ({ start: t.scheduledStart, end: t.scheduledEnd }))
        .sort((a, b) => a.start - b.start);

    let current = dayStart;

    for (const block of occupied) {
        if (block.start - current >= duration) {
            return current;
        }
        current = Math.max(current, block.end);
    }

    if (dayEnd - current >= duration) {
        return current;
    }

    return null; // No gap found
}

// UI Rendering
function renderTimeline() {
    timelineContainer.innerHTML = '';
    
    const scheduled = tasks
        .filter(t => t.scheduledStart !== null)
        .sort((a, b) => a.scheduledStart - b.scheduledStart);

    if (scheduled.length === 0) {
        timelineContainer.innerHTML = `
            <div class="empty-state">
                <i data-lucide="clipboard-list"></i>
                <p>Brak zaplanowanych zadań na ten dzień.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    scheduled.forEach(task => {
        const item = document.createElement('div');
        item.className = 'task-item';
        
        const startTime = minsToTime(task.scheduledStart);
        const endTime = minsToTime(task.scheduledEnd);
        const priorityLabels = ['Niski', 'Średni', 'Wysoki'];

        item.innerHTML = `
            <div class="task-time">${startTime}</div>
            <div class="task-info">
                <span class="task-title">${task.name}</span>
                <div class="task-meta">
                    <span class="priority-badge priority-${task.priority}">${priorityLabels[task.priority-1]}</span>
                    <span><i data-lucide="clock" style="width:12px; vertical-align:middle"></i> ${task.duration} min</span>
                    ${task.isFixed ? '<span class="task-type-tag">Stałe</span>' : ''}
                </div>
            </div>
            <button class="btn-delete" onclick="deleteTask(${task.id})">
                <i data-lucide="trash-2"></i>
            </button>
        `;
        
        timelineContainer.appendChild(item);
    });

    // Handle unscheduled tasks (if any)
    const unscheduled = tasks.filter(t => t.scheduledStart === null);
    if (unscheduled.length > 0) {
        const alert = document.createElement('div');
        alert.style.padding = '1rem';
        alert.style.marginTop = '1rem';
        alert.style.borderRadius = '8px';
        alert.style.background = 'rgba(239, 68, 68, 0.1)';
        alert.style.border = '1px solid var(--error)';
        alert.style.color = 'var(--error)';
        alert.innerHTML = `<strong>Uwaga!</strong> ${unscheduled.length} zadań nie zmieściło się w planie.`;
        timelineContainer.appendChild(alert);
    }

    lucide.createIcons();
}

// Helpers
function timeToMins(timeStr) {
    if (!timeStr) return 0;
    const [hrs, mins] = timeStr.split(':').map(Number);
    return hrs * 60 + mins;
}

function minsToTime(mins) {
    const hrs = Math.floor(mins / 60);
    const m = mins % 60;
    return `${hrs.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

init();
