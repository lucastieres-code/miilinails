/**
 * Milinails CRM - Client List Component
 */
import store from '../store.js';
import { formatDate } from '../utils.js';

export function renderClientList(container) {
    const clients = store.getClients();
    const settings = store.getSettings();
    const maxStamps = settings.loyaltyThreshold || 10;
    
    // State for local filtering and sorting
    let searchQuery = '';
    let filterType = 'all'; // all, active, near-reward
    let sortBy = 'name-asc'; // name-asc, name-desc, new-first
    
    function filterAndSortClients() {
        let result = [...clients];
        
        // 1. Search Query filter
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase().trim();
            result = result.filter(c => 
                c.name.toLowerCase().includes(query) || 
                c.phone.includes(query) || 
                c.email.toLowerCase().includes(query)
            );
        }
        
        // 2. Filter Type filter
        if (filterType === 'active') {
            result = result.filter(c => c.loyaltyStamps > 0);
        } else if (filterType === 'near-reward') {
            result = result.filter(c => c.loyaltyStamps >= maxStamps - 2 && c.loyaltyStamps < maxStamps);
        }
        
        // 3. Sorting
        result.sort((a, b) => {
            if (sortBy === 'name-asc') {
                return a.name.localeCompare(b.name);
            } else if (sortBy === 'name-desc') {
                return b.name.localeCompare(a.name);
            } else if (sortBy === 'new-first') {
                return b.createdAt.localeCompare(a.createdAt);
            }
            return 0;
        });
        
        return result;
    }
    
    function renderGrid() {
        const filteredClients = filterAndSortClients();
        const gridContainer = container.querySelector('#clients-grid-container');
        
        if (!gridContainer) return;
        
        if (filteredClients.length === 0) {
            gridContainer.innerHTML = `
                <div class="empty-state card glass w-full text-center">
                    <span class="empty-icon">🔍</span>
                    <p class="font-medium text-lg">Aucune cliente trouvée</p>
                    <p class="text-muted text-sm">Modifiez vos filtres ou ajoutez une nouvelle fiche client.</p>
                </div>
            `;
            return;
        }
        
        gridContainer.innerHTML = filteredClients.map(c => {
            const lastVisit = store.getVisits(c.id)[0];
            const percent = (c.loyaltyStamps / maxStamps) * 100;
            
            return `
                <div class="client-card glass animated fadeIn">
                    <div class="client-card-header">
                        <div class="client-avatar">${c.name.charAt(0)}</div>
                        <div class="client-name-details">
                            <h3 class="client-card-name">${c.name}</h3>
                            <span class="client-card-date">Membre depuis le ${formatDate(c.createdAt)}</span>
                        </div>
                    </div>
                    
                    <div class="client-card-body">
                        <div class="client-contact-info">
                            ${c.phone ? `<p class="contact-item"><span class="icon">📞</span> <a href="tel:${c.phone.replace(/\s+/g, '')}">${c.phone}</a></p>` : ''}
                            ${c.email ? `<p class="contact-item"><span class="icon">✉</span> <a href="mailto:${c.email}">${c.email}</a></p>` : ''}
                        </div>
                        
                        <div class="client-card-loyalty">
                            <div class="loyalty-header">
                                <span class="loyalty-title">🎁 Fidélité</span>
                                <span class="loyalty-ratio font-bold">${c.loyaltyStamps} / ${maxStamps}</span>
                            </div>
                            <div class="progress-bar-container">
                                <div class="progress-bar" style="width: ${percent}%"></div>
                            </div>
                            ${c.loyaltyStamps >= maxStamps - 2 && c.loyaltyStamps < maxStamps ? 
                                '<p class="loyalty-alert-text">✨ Presque récompensé !</p>' : ''}
                        </div>
                        
                        <div class="client-last-visit">
                            <span class="text-xs text-muted">Dernière visite :</span>
                            <span class="text-xs font-medium">${lastVisit ? formatDate(lastVisit.date) + ` (${lastVisit.services[0]})` : 'Aucune visite enregistrée'}</span>
                        </div>
                    </div>
                    
                    <div class="client-card-footer">
                        <a href="#client/${c.id}" class="btn btn-outline btn-sm btn-block">Consulter la fiche &rarr;</a>
                    </div>
                </div>
            `;
        }).join('');

        // Make entire client card clickable, except for contact detail links
        gridContainer.querySelectorAll('.client-card').forEach(card => {
            card.style.cursor = 'pointer';
            card.addEventListener('click', (e) => {
                // If clicked on mailto or tel links, let them run normally
                if (e.target.closest('a') && e.target.closest('a') !== card.querySelector('.client-card-footer a')) {
                    return;
                }
                const btnLink = card.querySelector('.client-card-footer a');
                if (btnLink) {
                    window.location.hash = btnLink.getAttribute('href');
                }
            });
        });
    }

    // Main layout
    container.innerHTML = `
        <div class="client-list-header animated fadeIn">
            <div>
                <h1 class="page-title">👤 Gestion Clientèle</h1>
                <p class="subtitle">Suivi des fiches clients, abonnements et fidélité</p>
            </div>
            <button class="btn btn-primary" id="add-client-page-btn">
                <span class="btn-icon-left">➕</span> Nouvelle Cliente
            </button>
        </div>

        <!-- SEARCH AND FILTER BAR -->
        <div class="filter-bar glass animated fadeIn">
            <div class="search-input-wrapper">
                <span class="search-icon">🔍</span>
                <input type="text" id="client-search" placeholder="Rechercher par nom, téléphone, email..." value="${searchQuery}">
            </div>
            
            <div class="filter-controls">
                <div class="filter-select-group">
                    <label for="filter-type" class="sr-only">Filtrer</label>
                    <select id="filter-type">
                        <option value="all" ${filterType === 'all' ? 'selected' : ''}>Toutes les clientes</option>
                        <option value="active" ${filterType === 'active' ? 'selected' : ''}>Cartes actives</option>
                        <option value="near-reward" ${filterType === 'near-reward' ? 'selected' : ''}>Proches de récompense</option>
                    </select>
                </div>
                
                <div class="filter-select-group">
                    <label for="sort-by" class="sr-only">Trier par</label>
                    <select id="sort-by">
                        <option value="name-asc" ${sortBy === 'name-asc' ? 'selected' : ''}>Nom (A &rarr; Z)</option>
                        <option value="name-desc" ${sortBy === 'name-desc' ? 'selected' : ''}>Nom (Z &rarr; A)</option>
                        <option value="new-first" ${sortBy === 'new-first' ? 'selected' : ''}>Inscriptions récentes</option>
                    </select>
                </div>
            </div>
        </div>

        <!-- CLIENTS GRID -->
        <div class="clients-grid" id="clients-grid-container">
            <!-- Populated dynamically -->
        </div>
    `;

    // Render client list immediately
    renderGrid();

    // Subscribe to store updates to keep list in sync without resetting search/filters
    const unsubscribe = store.subscribe(() => {
        renderGrid();
    });
    container.unsubscribe = unsubscribe;

    // Event listeners
    const searchInput = container.querySelector('#client-search');
    searchInput?.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderGrid();
    });

    const filterSelect = container.querySelector('#filter-type');
    filterSelect?.addEventListener('change', (e) => {
        filterType = e.target.value;
        renderGrid();
    });

    const sortSelect = container.querySelector('#sort-by');
    sortSelect?.addEventListener('change', (e) => {
        sortBy = e.target.value;
        renderGrid();
    });

    container.querySelector('#add-client-page-btn')?.addEventListener('click', () => {
        const dialog = document.getElementById('add-client-dialog');
        if (dialog) dialog.showModal();
    });
}
