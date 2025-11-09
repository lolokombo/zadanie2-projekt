// TaskManager - Główna logika aplikacji

// Model danych dla zadania
class Task {
    constructor(title, description = '', priority = 'medium', deadline = '') {
        this.id = Date.now().toString(36) + Math.random().toString(36).substr(2);
        this.title = title;
        this.description = description;
        this.priority = priority;
        this.deadline = deadline;
        this.completed = false;
        this.createdAt = new Date().toISOString();
        this.updatedAt = new Date().toISOString();
    }
}

// Klasa zarządzająca aplikacją
class TodoApp {
    constructor() {
        this.tasks = [];
        this.currentFilter = 'all';
        this.searchQuery = '';
        this.sortBy = 'created';
        this.editingTaskId = null;
        this.deleteTaskId = null;
        this.darkMode = false;
        
        this.init();
    }

    // Inicjalizacja aplikacji
    init() {
        this.loadTasks();
        this.loadDarkModePreference();
        this.setupEventListeners();
        this.initMaterializeComponents();
        this.applyDarkMode(); // Najpierw zastosuj tryb nocny
        this.renderTasks();
        this.updateTaskCounter();
    }

    // Inicjalizacja komponentów Materialize
    initMaterializeComponents() {
        // Date picker
        const datePickerOptions = {
            format: 'yyyy-mm-dd',
            autoClose: true,
            showClearBtn: true,
            i18n: {
                cancel: 'Anuluj',
                clear: 'Wyczyść',
                done: 'OK',
                months: ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'],
                monthsShort: ['Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze', 'Lip', 'Sie', 'Wrz', 'Paź', 'Lis', 'Gru'],
                weekdays: ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'],
                weekdaysShort: ['Nie', 'Pon', 'Wto', 'Śro', 'Czw', 'Pią', 'Sob'],
                weekdaysAbbrev: ['N', 'P', 'W', 'Ś', 'C', 'P', 'S']
            }
        };
        M.Datepicker.init(document.querySelectorAll('.datepicker'), datePickerOptions);

        // Select
        M.FormSelect.init(document.querySelectorAll('select'));

        // Modal
        M.Modal.init(document.querySelectorAll('.modal'));
        
        // Tooltip
        M.Tooltip.init(document.querySelectorAll('.tooltipped'));
    }

    // Ustawienie nasłuchiwaczy zdarzeń
    setupEventListeners() {
        // Formularz dodawania/edycji zadania
        const taskForm = document.getElementById('task-form');
        taskForm.addEventListener('submit', (e) => this.handleFormSubmit(e));

        // Przycisk anulowania edycji
        document.getElementById('cancel-edit').addEventListener('click', () => this.cancelEdit());

        // Filtry
        document.querySelectorAll('.filter-chip').forEach(chip => {
            chip.addEventListener('click', (e) => {
                e.preventDefault();
                this.setFilter(chip.dataset.filter);
            });
        });

        // Wyszukiwarka
        document.getElementById('search-input').addEventListener('input', (e) => {
            this.searchQuery = e.target.value.toLowerCase();
            this.renderTasks();
        });

        // Sortowanie
        document.getElementById('sort-select').addEventListener('change', (e) => {
            this.sortBy = e.target.value;
            this.renderTasks();
        });

        // Potwierdzenie usunięcia
        document.getElementById('confirm-delete').addEventListener('click', () => {
            if (this.deleteTaskId) {
                this.deleteTask(this.deleteTaskId);
                this.deleteTaskId = null;
            }
        });

        // Przełączanie trybu nocnego
        document.getElementById('dark-mode-toggle').addEventListener('click', (e) => {
            e.preventDefault();
            this.toggleDarkMode();
        });
    }

    // Obsługa submit formularza
    handleFormSubmit(e) {
        e.preventDefault();

        const title = document.getElementById('task-title').value.trim();
        if (!title) {
            M.toast({html: 'Tytuł zadania jest wymagany!', classes: 'red'});
            return;
        }

        const description = document.getElementById('task-description').value.trim();
        const priority = document.getElementById('task-priority').value || 'medium';
        const deadline = document.getElementById('task-deadline').value;

        if (this.editingTaskId) {
            // Edycja istniejącego zadania
            this.updateTask(this.editingTaskId, {
                title,
                description,
                priority,
                deadline
            });
            this.cancelEdit();
            M.toast({html: 'Zadanie zaktualizowane!', classes: 'green'});
        } else {
            // Dodanie nowego zadania
            const task = new Task(title, description, priority, deadline);
            this.addTask(task);
            M.toast({html: 'Zadanie dodane!', classes: 'green'});
        }

        // Reset formularza
        taskForm.reset();
        M.FormSelect.init(document.querySelectorAll('select'));
        M.updateTextFields();
    }

    // Dodanie zadania
    addTask(task) {
        this.tasks.push(task);
        this.saveTasks();
        this.renderTasks();
        this.updateTaskCounter();
    }

    // Aktualizacja zadania
    updateTask(taskId, updates) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            Object.assign(task, updates);
            task.updatedAt = new Date().toISOString();
            this.saveTasks();
            this.renderTasks();
            this.updateTaskCounter();
        }
    }

    // Usunięcie zadania
    deleteTask(taskId) {
        this.tasks = this.tasks.filter(t => t.id !== taskId);
        this.saveTasks();
        this.renderTasks();
        this.updateTaskCounter();
        M.toast({html: 'Zadanie usunięte!', classes: 'orange'});
    }

    // Przełączenie statusu zadania
    toggleTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            task.updatedAt = new Date().toISOString();
            this.saveTasks();
            this.renderTasks();
            this.updateTaskCounter();
            
            const message = task.completed ? 'Zadanie oznaczone jako zakończone!' : 'Zadanie przywrócone!';
            M.toast({html: message, classes: 'green'});
        }
    }

    // Rozpoczęcie edycji zadania
    startEdit(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            this.editingTaskId = taskId;
            
            // Wypełnienie formularza
            document.getElementById('task-title').value = task.title;
            document.getElementById('task-description').value = task.description;
            document.getElementById('task-priority').value = task.priority;
            document.getElementById('task-deadline').value = task.deadline;

            // Aktualizacja UI
            M.FormSelect.init(document.querySelectorAll('select'));
            M.updateTextFields();
            
            // Pokazanie przycisku anulowania
            document.getElementById('cancel-edit').style.display = 'inline-block';
            
            // Scroll do formularza
            document.getElementById('task-form').scrollIntoView({ behavior: 'smooth' });
            
            // Zmiana tekstu przycisku
            const submitBtn = document.querySelector('#task-form button[type="submit"]');
            submitBtn.innerHTML = '<i class="material-icons left">save</i>Zapisz zmiany';
        }
    }

    // Anulowanie edycji
    cancelEdit() {
        this.editingTaskId = null;
        document.getElementById('task-form').reset();
        document.getElementById('cancel-edit').style.display = 'none';
        M.FormSelect.init(document.querySelectorAll('select'));
        M.updateTextFields();
        
        // Przywrócenie tekstu przycisku
        const submitBtn = document.querySelector('#task-form button[type="submit"]');
        submitBtn.innerHTML = '<i class="material-icons left">add</i>Dodaj zadanie';
    }

    // Otwarcie modala usuwania
    openDeleteModal(taskId) {
        this.deleteTaskId = taskId;
        const modal = M.Modal.getInstance(document.getElementById('delete-modal'));
        modal.open();
    }

    // Ustawienie filtra
    setFilter(filter) {
        this.currentFilter = filter;
        
        // Aktualizacja aktywnych chipów
        document.querySelectorAll('.filter-chip').forEach(chip => {
            chip.classList.remove('active');
            if (chip.dataset.filter === filter) {
                chip.classList.add('active');
            }
        });
        
        this.renderTasks();
    }

    // Filtrowanie zadań
    getFilteredTasks() {
        let filtered = this.tasks;

        // Filtrowanie według statusu
        if (this.currentFilter === 'active') {
            filtered = filtered.filter(t => !t.completed);
        } else if (this.currentFilter === 'completed') {
            filtered = filtered.filter(t => t.completed);
        }

        // Wyszukiwanie
        if (this.searchQuery) {
            filtered = filtered.filter(task => {
                const query = this.searchQuery.toLowerCase();
                return task.title.toLowerCase().includes(query) ||
                       task.description.toLowerCase().includes(query);
            });
        }

        // Sortowanie
        filtered.sort((a, b) => {
            switch (this.sortBy) {
                case 'deadline':
                    if (!a.deadline && !b.deadline) return 0;
                    if (!a.deadline) return 1;
                    if (!b.deadline) return -1;
                    return new Date(a.deadline) - new Date(b.deadline);
                case 'priority':
                    const priorityOrder = { high: 3, medium: 2, low: 1 };
                    return priorityOrder[b.priority] - priorityOrder[a.priority];
                case 'created':
                default:
                    return new Date(b.createdAt) - new Date(a.createdAt);
            }
        });

        return filtered;
    }

    // Renderowanie zadań
    renderTasks() {
        const container = document.getElementById('tasks-container');
        const emptyState = document.getElementById('empty-state');
        const filteredTasks = this.getFilteredTasks();

        if (filteredTasks.length === 0) {
            container.innerHTML = '';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        container.innerHTML = '';

        filteredTasks.forEach(task => {
            const taskElement = this.createTaskElement(task);
            container.appendChild(taskElement);
        });
    }

    // Tworzenie elementu zadania
    createTaskElement(task) {
        const col = document.createElement('div');
        col.className = 'col s12 m6 l4';
        
        // Sprawdzenie czy zadanie jest przeterminowane (porównujemy tylko daty, bez czasu)
        let isOverdue = false;
        if (task.deadline && !task.completed) {
            const deadlineDate = new Date(task.deadline);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            deadlineDate.setHours(0, 0, 0, 0);
            isOverdue = deadlineDate < today;
        }
        
        const priorityClass = `priority-${task.priority}`;
        const completedClass = task.completed ? 'completed' : '';
        const overdueClass = isOverdue ? 'overdue' : '';

        col.innerHTML = `
            <div class="card task-card ${completedClass} ${overdueClass} ${priorityClass}" data-id="${task.id}">
                <div class="card-content">
                    <div class="card-header">
                        <label>
                            <input type="checkbox" class="filled-in" ${task.completed ? 'checked' : ''} 
                                   onchange="todoApp.toggleTask('${task.id}')">
                            <span class="task-title ${task.completed ? 'strikethrough' : ''}">${this.escapeHtml(task.title)}</span>
                        </label>
                        <div class="priority-badge priority-${task.priority}">
                            ${this.getPriorityLabel(task.priority)}
                        </div>
                    </div>
                    
                    ${task.description ? `
                        <p class="task-description">${this.escapeHtml(task.description)}</p>
                    ` : ''}
                    
                    ${task.deadline ? `
                        <div class="task-meta">
                            <div class="task-meta-item ${isOverdue ? 'overdue-text' : ''}">
                                <i class="material-icons tiny">event</i>
                                <span>${this.formatDate(task.deadline)}</span>
                                ${isOverdue ? '<span class="overdue-label">Przeterminowane</span>' : ''}
                            </div>
                        </div>
                    ` : ''}
                    
                    <div class="task-footer">
                        <small class="grey-text">
                            Utworzono: ${this.formatDateTime(task.createdAt)}
                        </small>
                        ${task.updatedAt !== task.createdAt ? `
                            <small class="grey-text">
                                Zmodyfikowano: ${this.formatDateTime(task.updatedAt)}
                            </small>
                        ` : ''}
                    </div>
                </div>
                
                <div class="card-action">
                    <a href="#" class="waves-effect waves-light btn-small blue" onclick="todoApp.startEdit('${task.id}'); return false;">
                        <i class="material-icons left tiny">edit</i>Edytuj
                    </a>
                    <a href="#" class="waves-effect waves-light btn-small red" onclick="todoApp.openDeleteModal('${task.id}'); return false;">
                        <i class="material-icons left tiny">delete</i>Usuń
                    </a>
                </div>
            </div>
        `;

        return col;
    }

    // Aktualizacja licznika zadań
    updateTaskCounter() {
        const activeCount = this.tasks.filter(t => !t.completed).length;
        document.getElementById('active-count').textContent = activeCount;
    }

    // Formatowanie daty
    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('pl-PL', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    }

    // Formatowanie daty i czasu
    formatDateTime(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleString('pl-PL', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    // Etykieta priorytetu
    getPriorityLabel(priority) {
        const labels = {
            high: 'Wysoki',
            medium: 'Średni',
            low: 'Niski'
        };
        return labels[priority] || 'Średni';
    }

    // Escapowanie HTML
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Zapisywanie zadań do localStorage
    saveTasks() {
        try {
            if (typeof(Storage) !== "undefined") {
                localStorage.setItem('todoTasks', JSON.stringify(this.tasks));
            } else {
                console.warn('localStorage nie jest dostępne');
                M.toast({html: 'Przeglądarka nie obsługuje localStorage!', classes: 'orange'});
            }
        } catch (e) {
            console.error('Błąd zapisywania do localStorage:', e);
            M.toast({html: 'Błąd zapisywania danych! Sprawdź czy localStorage jest dostępne.', classes: 'red'});
        }
    }

    // Ładowanie zadań z localStorage
    loadTasks() {
        try {
            if (typeof(Storage) !== "undefined") {
                const saved = localStorage.getItem('todoTasks');
                if (saved) {
                    this.tasks = JSON.parse(saved);
                    // Walidacja załadowanych danych
                    if (!Array.isArray(this.tasks)) {
                        this.tasks = [];
                    } else {
                        // Migracja danych - usunięcie pól assignee i category z istniejących zadań
                        let needsMigration = false;
                        this.tasks = this.tasks.map(task => {
                            // Sprawdzenie czy zadanie ma pola do usunięcia
                            if (task.hasOwnProperty('assignee') || task.hasOwnProperty('category')) {
                                needsMigration = true;
                                // Usunięcie pól assignee i category jeśli istnieją
                                const { assignee, category, ...rest } = task;
                                return rest;
                            }
                            return task;
                        });
                        // Zapis zmigrowanych danych tylko jeśli była potrzeba migracji
                        if (needsMigration) {
                            this.saveTasks();
                        }
                    }
                } else {
                    this.tasks = [];
                }
            } else {
                console.warn('localStorage nie jest dostępne');
                this.tasks = [];
                M.toast({html: 'Przeglądarka nie obsługuje localStorage! Dane nie będą zapisywane.', classes: 'orange'});
            }
        } catch (e) {
            console.error('Błąd ładowania z localStorage:', e);
            M.toast({html: 'Błąd ładowania danych!', classes: 'red'});
            this.tasks = [];
        }
    }

    // Eksport zadań do JSON
    exportTasks() {
        const dataStr = JSON.stringify(this.tasks, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `todo-tasks-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        URL.revokeObjectURL(url);
        M.toast({html: 'Zadania wyeksportowane!', classes: 'green'});
    }

    // Import zadań z JSON
    importTasks(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const imported = JSON.parse(e.target.result);
                if (Array.isArray(imported)) {
                    this.tasks = imported;
                    this.saveTasks();
                    this.renderTasks();
                    this.updateTaskCounter();
                    M.toast({html: 'Zadania zaimportowane!', classes: 'green'});
                } else {
                    throw new Error('Nieprawidłowy format pliku');
                }
            } catch (error) {
                M.toast({html: 'Błąd importu danych!', classes: 'red'});
            }
        };
        reader.readAsText(file);
    }

    // Przełączanie trybu nocnego
    toggleDarkMode() {
        this.darkMode = !this.darkMode;
        this.applyDarkMode();
        this.saveDarkModePreference();
    }

    // Zastosowanie trybu nocnego
    applyDarkMode() {
        const body = document.body;
        if (this.darkMode) {
            body.classList.add('dark-mode');
        } else {
            body.classList.remove('dark-mode');
        }
        this.updateDarkModeIcon();
    }

    // Aktualizacja ikony trybu nocnego
    updateDarkModeIcon() {
        const iconElement = document.querySelector('#dark-mode-toggle i');
        if (iconElement) {
            if (this.darkMode) {
                iconElement.textContent = 'light_mode';
                const toggle = document.querySelector('#dark-mode-toggle');
                if (toggle) {
                    toggle.setAttribute('data-tooltip', 'Przełącz tryb dzienny');
                }
            } else {
                iconElement.textContent = 'dark_mode';
                const toggle = document.querySelector('#dark-mode-toggle');
                if (toggle) {
                    toggle.setAttribute('data-tooltip', 'Przełącz tryb nocny');
                }
            }
            // Reinicjalizacja tooltipów po zmianie
            const tooltips = document.querySelectorAll('.tooltipped');
            if (tooltips.length > 0) {
                M.Tooltip.init(tooltips);
            }
        }
    }

    // Zapisywanie preferencji trybu nocnego
    saveDarkModePreference() {
        try {
            if (typeof(Storage) !== "undefined") {
                localStorage.setItem('todoDarkMode', JSON.stringify(this.darkMode));
            }
        } catch (e) {
            console.error('Błąd zapisywania preferencji trybu nocnego:', e);
        }
    }

    // Ładowanie preferencji trybu nocnego
    loadDarkModePreference() {
        try {
            if (typeof(Storage) !== "undefined") {
                const saved = localStorage.getItem('todoDarkMode');
                if (saved !== null) {
                    this.darkMode = JSON.parse(saved);
                }
            }
        } catch (e) {
            console.error('Błąd ładowania preferencji trybu nocnego:', e);
            this.darkMode = false;
        }
    }
}

// Inicjalizacja aplikacji po załadowaniu DOM
let todoApp;
document.addEventListener('DOMContentLoaded', () => {
    todoApp = new TodoApp();
    
    // Obsługa eksportu/importu
    document.getElementById('export-btn').addEventListener('click', () => {
        todoApp.exportTasks();
    });
    
    document.getElementById('import-btn').addEventListener('click', () => {
        document.getElementById('import-file').click();
    });
    
    document.getElementById('import-file').addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            todoApp.importTasks(e.target.files[0]);
            e.target.value = ''; // Reset input
        }
    });
});
