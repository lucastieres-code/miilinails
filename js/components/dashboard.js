/**
 * Milinails CRM - Dashboard Component
 */
import store from '../store.js';
import { formatCurrency, getTodayDateString, formatDate, formatTime } from '../utils.js';
import { showToast } from './toast.js';

export function renderDashboard(container) {
    const clients = store.getClients();
    const visits = store.getVisits();
    const appointmentsToday = store.getAppointments(getTodayDateString());
    const settings = store.getSettings();
    const maxStamps = settings.loyaltyThreshold || 10;
    
    // Calculate monthly earnings
    const today = new Date();
    const currentMonthPrefix = today.toISOString().substring(0, 7); // "YYYY-MM"
    const monthlyVisits = visits.filter(v => v.date.startsWith(currentMonthPrefix));
    const monthlyEarnings = monthlyVisits.reduce((sum, v) => sum + v.price, 0);

    // Clients near reward (8 or 9 stamps)
    const nearRewardClients = clients.filter(c => c.loyaltyStamps >= maxStamps - 2 && c.loyaltyStamps < maxStamps);

    // Dynamic greeting based on hour
    const hour = today.getHours();
    const greeting = hour < 18 ? 'Bonjour' : 'Bonsoir';

    container.innerHTML = `
        <div class="dashboard-header animated fadeIn">
            <div>
                <h1 class="page-title">${greeting}, Miilinails ✨</h1>
                <p class="subtitle">Aperçu général de l'activité du salon</p>
            </div>
            <div class="header-date">
                <span>📅 ${formatDate(getTodayDateString())}</span>
            </div>
        </div>

        <!-- STATS GRID -->
        <div class="stats-grid animated fadeIn">
            <div class="stat-card glass">
                <div class="stat-icon-wrapper client-icon">👤</div>
                <div class="stat-details">
                    <span class="stat-label">Total Clients</span>
                    <h2 class="stat-value">${clients.length}</h2>
                </div>
            </div>
            <div class="stat-card glass">
                <div class="stat-icon-wrapper revenue-icon">💶</div>
                <div class="stat-details">
                    <span class="stat-label">Revenus ce mois</span>
                    <h2 class="stat-value">${formatCurrency(monthlyEarnings)}</h2>
                    <span class="stat-sub">${monthlyVisits.length} prestation(s)</span>
                </div>
            </div>
            <div class="stat-card glass">
                <div class="stat-icon-wrapper app-icon">📅</div>
                <div class="stat-details">
                    <span class="stat-label">Rendez-vous aujourd'hui</span>
                    <h2 class="stat-value">${appointmentsToday.length}</h2>
                </div>
            </div>
            <div class="stat-card glass">
                <div class="stat-icon-wrapper reward-icon">🎁</div>
                <div class="stat-details">
                    <span class="stat-label">Fidélités à récompenser</span>
                    <h2 class="stat-value">${nearRewardClients.length}</h2>
                    <span class="stat-sub">Clients avec ≥ ${maxStamps - 2} tampons</span>
                </div>
            </div>
        </div>

        <!-- QUICK ACTIONS & AGENDA SECTION -->
        <div class="dashboard-section-grid animated fadeIn">
            
            <!-- LEFT COLUMN: Agenda & Activity -->
            <div class="main-column">
                <!-- TODAY AGENDA -->
                <div class="card glass">
                    <div class="card-header">
                        <h3 class="card-title">📅 Rendez-vous du jour</h3>
                        <button class="btn btn-sm btn-text" id="go-to-calendar">Voir l'agenda complet &rarr;</button>
                    </div>
                    <div class="card-body">
                        ${appointmentsToday.length === 0 ? `
                            <div class="empty-state">
                                <span class="empty-icon">☕</span>
                                <p>Aucun rendez-vous planifié pour aujourd'hui.</p>
                                <button class="btn btn-outline" id="quick-add-app-btn-empty">Planifier un RDV</button>
                            </div>
                        ` : `
                            <div class="agenda-list">
                        ${appointmentsToday.map(app => {
                                    const client = store.getClient(app.clientId);
                                    const safeName = app.clientName.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
                                    const safeServices = app.services.map(s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')).join(', ');
                                    const safeNotes = (app.notes || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
                                    return `
                                        <div class="agenda-item status-${app.status}">
                                            <div class="agenda-time">${formatTime(app.time)}</div>
                                            <div class="agenda-info">
                                                <h4 class="agenda-client-name">
                                                    ${client ? `<a href="#client/${client.id}" class="client-link">${safeName}</a>` : safeName}
                                                </h4>
                                                <p class="agenda-services">${safeServices}</p>
                                                ${app.notes ? `<p class="agenda-notes">📝 ${safeNotes}</p>` : ''}
                                            </div>
                                            <div class="agenda-actions">
                                                ${app.status === 'scheduled' ? `
                                                    <button class="btn-icon btn-complete" data-id="${app.id}" title="Marquer comme effectué" aria-label="Compléter le rendez-vous">✓</button>
                                                    <button class="btn-icon btn-cancel" data-id="${app.id}" title="Annuler le rendez-vous" aria-label="Annuler le rendez-vous">✕</button>
                                                ` : `
                                                    <span class="badge badge-${app.status === 'completed' ? 'success' : 'danger'}">
                                                        ${app.status === 'completed' ? 'Effectué' : 'Annulé'}
                                                    </span>
                                                `}
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        `}
                    </div>
                </div>

                <!-- RECENT VISITS -->
                <div class="card glass">
                    <div class="card-header">
                        <h3 class="card-title">💅 Activité récente (Passages)</h3>
                        <button class="btn btn-sm btn-text" id="go-to-clients">Voir tous les clients &rarr;</button>
                    </div>
                    <div class="card-body">
                        ${visits.length === 0 ? `
                            <div class="empty-state">
                                <span class="empty-icon">💅</span>
                                <p>Aucun passage n'a encore été enregistré.</p>
                            </div>
                        ` : `
                            <div class="recent-visits-list">
                                ${visits.slice(0, 3).map(v => {
                                    const client = store.getClient(v.clientId);
                                    const safeName = client ? client.name.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') : '';
                                    const safeServices = v.services.map(s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')).join(', ');
                                    return `
                                        <div class="recent-visit-item" style="cursor: pointer;" onclick="window.location.hash='#client/${v.clientId}'">
                                            <div class="visit-avatar">💅</div>
                                            <div class="visit-details">
                                                <div class="visit-row">
                                                    <span class="visit-client">
                                                        ${client ? `<a href="#client/${client.id}" class="client-link">${safeName}</a>` : 'Client inconnu'}
                                                    </span>
                                                    <span class="visit-date">${formatDate(v.date)}</span>
                                                </div>
                                                <div class="visit-row">
                                                    <span class="visit-services">${safeServices}</span>
                                                    <span class="visit-price font-bold">${formatCurrency(v.price)}</span>
                                                </div>
                                                ${v.rewardUsed ? `<span class="badge badge-success">🎁 Fidélité appliquée !</span>` : ''}
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        `}
                    </div>
                </div>
            </div>

            <!-- RIGHT COLUMN: Quick Actions & Alerts -->
            <div class="side-column">
                <!-- QUICK ACTIONS -->
                <div class="card glass">
                    <div class="card-header">
                        <h3 class="card-title">⚡ Actions Rapides</h3>
                    </div>
                    <div class="card-body quick-actions-body">
                        <button class="btn btn-primary btn-block" id="quick-add-client-btn">
                                            <span class="btn-icon-left">👤</span> Ajouter une cliente
                                        </button>
                                        <button class="btn btn-primary btn-block" id="quick-add-visit-btn" style="background: linear-gradient(135deg, var(--color-primary-dark) 0%, var(--color-primary) 100%);">
                                            <span class="btn-icon-left">💅</span> Enregistrer un passage
                                        </button>
                                        <button class="btn btn-outline btn-block" id="quick-add-app-btn">
                                            <span class="btn-icon-left">📅</span> Planifier un RDV
                                        </button>
                    </div>
                </div>

                <!-- ALERTS & REWARDS -->
                <div class="card glass">
                    <div class="card-header">
                        <h3 class="card-title">🎁 Prochaines fidélités</h3>
                    </div>
                    <div class="card-body">
                        ${nearRewardClients.length === 0 ? `
                            <p class="text-muted text-sm text-center">Aucune cliente proche de la récompense de fidélité pour le moment.</p>
                        ` : `
                            <div class="near-rewards-list">
                                ${nearRewardClients.map(c => `
                                    <div class="near-reward-item">
                                        <div class="near-reward-info">
                                            <a href="#client/${c.id}" class="client-link font-bold">${c.name}</a>
                                            <span class="near-reward-stamps">${c.loyaltyStamps} / ${maxStamps} tampons</span>
                                        </div>
                                        <div class="progress-bar-container">
                                            <div class="progress-bar" style="width: ${(c.loyaltyStamps / maxStamps) * 100}%"></div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        `}
                    </div>
                </div>
            </div>

        </div>
    `;

    // Event listeners
    container.querySelector('#go-to-calendar')?.addEventListener('click', () => {
        window.location.hash = '#calendar';
    });
    
    container.querySelector('#go-to-clients')?.addEventListener('click', () => {
        window.location.hash = '#clients';
    });

    container.querySelector('#quick-add-client-btn')?.addEventListener('click', () => {
        // Trigger client dialog opening
        const dialog = document.getElementById('add-client-dialog');
        if (dialog) dialog.showModal();
    });

    container.querySelector('#quick-add-visit-btn')?.addEventListener('click', () => {
        const dialog = document.getElementById('add-visit-dialog');
        if (dialog) {
            // Reset dropdown to default
            const select = dialog.querySelector('#visit-client-id');
            if (select) {
                select.value = '';
                select.dispatchEvent(new Event('change'));
            }
            
            const dateInput = dialog.querySelector('#visit-date');
            if (dateInput) dateInput.value = getTodayDateString();
            
            // Clean checkboxes
            dialog.querySelectorAll('input[name="visit-services"]').forEach(cb => cb.checked = false);
            
            const priceInput = dialog.querySelector('#visit-price');
            if (priceInput) priceInput.value = '';
            
            const notesInput = dialog.querySelector('#visit-notes');
            if (notesInput) notesInput.value = '';
            
            dialog.showModal();
        }
    });

    const addAppBtn = container.querySelector('#quick-add-app-btn') || container.querySelector('#quick-add-app-btn-empty');
    addAppBtn?.addEventListener('click', () => {
        const dialog = document.getElementById('add-appointment-dialog');
        if (dialog) {
            // Pre-fill date input with today
            const dateInput = dialog.querySelector('#app-date');
            if (dateInput) dateInput.value = getTodayDateString();
            dialog.showModal();
        }
    });

    // Complete appointment click
    container.querySelectorAll('.btn-complete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const appId = e.target.dataset.id;
            const app = store.getAppointments().find(a => a.id === appId);
            if (app) {
                // If it's a scheduled appointment, we complete it. We'll open the "log visit" dialog
                // and prefill it with client and services!
                const dialog = document.getElementById('add-visit-dialog');
                if (dialog) {
                    const clientSelect = dialog.querySelector('#visit-client-id');
                    const notesInput = dialog.querySelector('#visit-notes');
                    const priceInput = dialog.querySelector('#visit-price');
                    const dateInput = dialog.querySelector('#visit-date');
                    
                    if (clientSelect) {
                        clientSelect.value = app.clientId || '';
                        // Trigger change event to load current client details (stamps/loyalty)
                        clientSelect.dispatchEvent(new Event('change'));
                    }
                    
                    if (notesInput) notesInput.value = `Rendez-vous honoré. ${app.notes || ''}`.trim();
                    if (dateInput) dateInput.value = app.date;

                    // Prefill services checklist
                    const checkboxes = dialog.querySelectorAll('input[name="visit-services"]');
                    let estimatedPrice = 0;
                    checkboxes.forEach(cb => {
                        const isSelected = app.services.includes(cb.value);
                        cb.checked = isSelected;
                        if (isSelected) {
                            estimatedPrice += parseFloat(cb.dataset.price) || 0;
                        }
                    });

                    if (priceInput) {
                        priceInput.value = estimatedPrice > 0 ? estimatedPrice : '';
                    }

                    // Store appointment ID in a data attribute to mark it completed upon visit logging
                    dialog.dataset.completeAppId = appId;
                    dialog.showModal();
                }
            }
        });
    });

    // Cancel appointment click
    container.querySelectorAll('.btn-cancel').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const appId = e.target.dataset.id;
            if (confirm('Voulez-vous vraiment annuler ce rendez-vous ?')) {
                store.updateAppointmentStatus(appId, 'cancelled');
                showToast('Rendez-vous annulé', 'info');
            }
        });
    });
}
