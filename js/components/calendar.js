/**
 * Milinails CRM - Calendar Agenda Component
 */
import store from '../store.js';
import { formatDate, formatTime, getTodayDateString } from '../utils.js';
import { showToast } from './toast.js';

export function renderCalendar(container) {
    // Local state for selected week start
    let currentDate = new Date();
    
    // Set to Monday of the current week
    function getMonday(d) {
        const date = new Date(d);
        const day = date.getDay();
        const diff = date.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
        return new Date(date.setDate(diff));
    }
    
    let monday = getMonday(currentDate);

    function getWeekDays(startMonday) {
        const days = [];
        for (let i = 0; i < 7; i++) {
            const nextDay = new Date(startMonday);
            nextDay.setDate(startMonday.getDate() + i);
            days.push({
                dateStr: nextDay.toISOString().split('T')[0],
                jsDate: nextDay
            });
        }
        return days;
    }

    function renderWeek() {
        const weekDays = getWeekDays(monday);
        const calendarGrid = container.querySelector('#calendar-grid');
        if (!calendarGrid) return;

        // Label for the active week (e.g. "Semaine du 15 au 21 Juin 2026")
        const startLabel = formatDate(weekDays[0].dateStr);
        const endLabel = formatDate(weekDays[6].dateStr);
        const rangeText = `Semaine du ${weekDays[0].jsDate.getDate()} au ${formatDate(weekDays[6].dateStr)}`;
        
        const weekLabelElement = container.querySelector('#current-week-label');
        if (weekLabelElement) weekLabelElement.textContent = rangeText;

        const todayStr = getTodayDateString();

        calendarGrid.innerHTML = weekDays.map(dayInfo => {
            const isToday = dayInfo.dateStr === todayStr;
            const appointments = store.getAppointments(dayInfo.dateStr);
            
            // Format day header
            const dayName = dayInfo.jsDate.toLocaleDateString('fr-FR', { weekday: 'long' });
            const capitalizedDay = dayName.charAt(0).toUpperCase() + dayName.slice(1);
            const dayNum = dayInfo.jsDate.getDate();

            return `
                <div class="calendar-day-column glass ${isToday ? 'today-highlight' : ''}">
                    <div class="calendar-day-header">
                        <span class="day-num">${dayNum}</span>
                        <span class="day-name">${capitalizedDay}</span>
                        ${isToday ? '<span class="today-badge">Aujourd\'hui</span>' : ''}
                    </div>
                    
                    <div class="calendar-day-appointments">
                        ${appointments.length === 0 ? `
                            <div class="calendar-empty-slot" data-date="${dayInfo.dateStr}">
                                <span class="plus-icon">+</span>
                                <span class="slot-text">Planifier</span>
                            </div>
                        ` : appointments.map(app => {
                            const client = store.getClient(app.clientId);
                            const safeName = app.clientName.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
                            const safeServices = app.services.map(s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')).join(', ');
                            const safeNotes = (app.notes || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
                            return `
                                <div class="calendar-app-card status-${app.status}" data-id="${app.id}">
                                    <div class="app-card-time">${formatTime(app.time)}</div>
                                    <div class="app-card-title">
                                        ${client ? `<a href="#client/${client.id}" class="client-link">${safeName}</a>` : safeName}
                                    </div>
                                    <div class="app-card-services">${safeServices}</div>
                                    ${app.notes ? `<div class="app-card-notes" title="${safeNotes}">📝 ${safeNotes}</div>` : ''}
                                    
                                    <div class="app-card-actions">
                                        ${app.status === 'scheduled' ? `
                                            <button class="btn-app-action btn-app-complete" data-id="${app.id}" title="Marquer effectué">✓</button>
                                            <button class="btn-app-action btn-app-cancel" data-id="${app.id}" title="Annuler">✕</button>
                                        ` : `
                                            <span class="badge badge-sm badge-${app.status === 'completed' ? 'success' : 'danger'}">
                                                ${app.status === 'completed' ? 'Fait' : 'Annulé'}
                                            </span>
                                            <button class="btn-app-action btn-app-delete" data-id="${app.id}" title="Supprimer">🗑</button>
                                        `}
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        }).join('');

        setupGridEventListeners();
    }

    function setupGridEventListeners() {
        // Click on empty slot to add appointment
        container.querySelectorAll('.calendar-empty-slot').forEach(slot => {
            slot.addEventListener('click', (e) => {
                const date = e.currentTarget.dataset.date;
                const dialog = document.getElementById('add-appointment-dialog');
                if (dialog) {
                    dialog.querySelector('#app-date').value = date;
                    dialog.showModal();
                }
            });
        });

        // Click complete appointment
        container.querySelectorAll('.btn-app-complete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const appId = e.target.dataset.id;
                const app = store.getAppointments().find(a => a.id === appId);
                if (app) {
                    const dialog = document.getElementById('add-visit-dialog');
                    if (dialog) {
                        const select = dialog.querySelector('#visit-client-id');
                        if (select) {
                            select.value = app.clientId || '';
                            select.dispatchEvent(new Event('change'));
                        }
                        dialog.querySelector('#visit-notes').value = `Rendez-vous honoré. ${app.notes || ''}`.trim();
                        dialog.querySelector('#visit-date').value = app.date;

                        // Prefill services
                        dialog.querySelectorAll('input[name="visit-services"]').forEach(cb => {
                            const isSelected = app.services.includes(cb.value);
                            cb.checked = isSelected;
                        });

                        // Calculate total price
                        let price = 0;
                        dialog.querySelectorAll('input[name="visit-services"]:checked').forEach(cb => {
                            price += parseFloat(cb.dataset.price) || 0;
                        });
                        dialog.querySelector('#visit-price').value = price > 0 ? price : '';

                        dialog.dataset.completeAppId = appId;
                        dialog.showModal();
                    }
                }
            });
        });

        // Click cancel appointment
        container.querySelectorAll('.btn-app-cancel').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const appId = e.target.dataset.id;
                if (confirm('Annuler ce rendez-vous ?')) {
                    store.updateAppointmentStatus(appId, 'cancelled');
                    showToast('Rendez-vous annulé', 'info');
                    renderWeek();
                }
            });
        });

        // Click delete appointment
        container.querySelectorAll('.btn-app-delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const appId = e.target.dataset.id;
                if (confirm('Supprimer définitivement ce rendez-vous de l\'historique ?')) {
                    store.deleteAppointment(appId);
                    showToast('Rendez-vous supprimé', 'info');
                    renderWeek();
                }
            });
        });
    }

    // Main layout
    container.innerHTML = `
        <div class="calendar-header-bar animated fadeIn">
            <div>
                <h1 class="page-title">📅 Agenda Miilinails</h1>
                <p class="subtitle" id="current-week-label">Chargement de la semaine...</p>
            </div>
            
            <div class="calendar-nav-controls">
                <button class="btn btn-outline btn-sm" id="cal-prev-btn">&larr; Semaine préc.</button>
                <button class="btn btn-outline btn-sm" id="cal-today-btn">Aujourd'hui</button>
                <button class="btn btn-outline btn-sm" id="cal-next-btn">Semaine suiv. &rarr;</button>
                
                <button class="btn btn-primary" id="cal-add-app-btn">
                    <span class="btn-icon-left">➕</span> Planifier un RDV
                </button>
            </div>
        </div>

        <!-- CALENDAR WEEK GRID -->
        <div class="calendar-week-grid" id="calendar-grid">
            <!-- Rendered dynamically -->
        </div>
    `;

    // Render calendar grid
    renderWeek();

    // Event listeners
    container.querySelector('#cal-prev-btn')?.addEventListener('click', () => {
        monday.setDate(monday.getDate() - 7);
        renderWeek();
    });

    container.querySelector('#cal-next-btn')?.addEventListener('click', () => {
        monday.setDate(monday.getDate() + 7);
        renderWeek();
    });

    container.querySelector('#cal-today-btn')?.addEventListener('click', () => {
        monday = getMonday(new Date());
        renderWeek();
    });

    container.querySelector('#cal-add-app-btn')?.addEventListener('click', () => {
        const dialog = document.getElementById('add-appointment-dialog');
        if (dialog) {
            dialog.querySelector('#app-date').value = getTodayDateString();
            dialog.showModal();
        }
    });

    // Subscribe to store updates to keep calendar in sync
    const unsubscribe = store.subscribe(() => {
        renderWeek();
    });

    // Store unsubscribe function directly on the container element (NOT dataset which only holds strings)
    container.unsubscribe = unsubscribe;
}
