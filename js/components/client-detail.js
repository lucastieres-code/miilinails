/**
 * Milinails CRM - Client Detail Component
 */
import store from '../store.js';
import { formatDate, formatCurrency, getTodayDateString } from '../utils.js';
import { showToast } from './toast.js';

export function renderClientDetail(container, clientId) {
    const client = store.getClient(clientId);
    if (!client) {
        container.innerHTML = `
            <div class="card glass text-center animated fadeIn">
                <h3>Cliente introuvable</h3>
                <p>Cette fiche n'existe pas ou a été supprimée.</p>
                <a href="#clients" class="btn btn-primary mt-4">Retour à la liste</a>
            </div>
        `;
        return;
    }

    const settings = store.getSettings();
    const maxStamps = settings.loyaltyThreshold || 10;
    const visits = store.getVisits(clientId);

    // Build loyalty card stamps markup
    let stampsMarkup = '';
    for (let i = 0; i < maxStamps; i++) {
        const isStamped = i < client.loyaltyStamps;
        const isLast = i === maxStamps - 1;
        
        stampsMarkup += `
            <div class="stamp-slot ${isStamped ? 'stamped' : ''} ${isLast ? 'reward-slot' : ''}" title="${isLast ? 'Cadeau de fidélité !' : `Tampon n°${i + 1}`}">
                <div class="stamp-inner">
                    ${isStamped ? '<span class="stamp-icon">💅</span>' : isLast ? '<span class="reward-icon">🎁</span>' : `<span class="stamp-number">${i + 1}</span>`}
                </div>
            </div>
        `;
    }

    container.innerHTML = `
        <div class="detail-header animated fadeIn">
            <a href="#clients" class="btn btn-outline btn-sm">&larr; Retour aux clients</a>
            <div class="detail-actions">
                <button class="btn btn-outline btn-sm" id="edit-client-btn">Modifier</button>
                <button class="btn btn-danger btn-sm" id="delete-client-btn">Supprimer la fiche</button>
            </div>
        </div>

        <div class="detail-layout animated fadeIn">
            <!-- LEFT COLUMN: Profile Info & Notes -->
            <div class="detail-left">
                <!-- CLIENT PROFILE CARD -->
                <div class="card glass client-profile-main">
                    <div class="profile-main-header">
                        <div class="client-avatar-large">${client.name.charAt(0)}</div>
                        <h2 class="profile-name">${client.name}</h2>
                        <span class="profile-join-date">Membre depuis : ${formatDate(client.createdAt)}</span>
                    </div>
                    <div class="profile-contact-details">
                        <div class="contact-row">
                            <span class="label">Téléphone :</span>
                            <span class="value">${client.phone ? `<a href="tel:${client.phone.replace(/\s+/g, '')}">${client.phone}</a>` : 'Non renseigné'}</span>
                        </div>
                        <div class="contact-row">
                            <span class="label">Email :</span>
                            <span class="value">${client.email ? `<a href="mailto:${client.email}">${client.email}</a>` : 'Non renseigné'}</span>
                        </div>
                        <div class="contact-row">
                            <span class="label">Visites totales :</span>
                            <span class="value font-bold">${client.totalVisits}</span>
                        </div>
                    </div>
                </div>

                <!-- CLIENT NOTES / CLINICAL OBSERVATIONS -->
                <div class="card glass">
                    <div class="card-header">
                        <h3 class="card-title">📝 Préférences & Notes Techniques</h3>
                    </div>
                    <div class="card-body">
                        <p class="text-xs text-muted mb-2">Saisissez ici ses préférences (couleurs, formes d'ongles) ou sensibilités particulières.</p>
                        <textarea id="client-notes-textarea" class="form-control" rows="6" placeholder="Ex: Préfère les ongles amande, cuticules très sensibles, aime les couleurs nudes...">${client.notes || ''}</textarea>
                        <button class="btn btn-primary btn-sm btn-block mt-3" id="save-notes-btn">
                            💾 Enregistrer les notes
                        </button>
                    </div>
                </div>
            </div>

            <!-- RIGHT COLUMN: Loyalty Card & History -->
            <div class="detail-right-col">
                <!-- LOYALTY CARD CONTAINER -->
                <div class="card glass">
                    <div class="card-header">
                        <h3 class="card-title">🎁 Programme de Fidélité</h3>
                    </div>
                    <div class="card-body loyalty-card-section">
                        <div class="loyalty-card-wrapper">
                            <div class="physical-loyalty-card">
                                <div class="card-brand-logo">Miilinails</div>
                                <div class="card-subtitle">CARTE DE FIDÉLITÉ</div>
                                
                                <div class="stamps-container-grid max-stamps-${maxStamps}">
                                    ${stampsMarkup}
                                </div>
                                
                                <div class="card-footer-info">
                                    <span>${client.loyaltyStamps} sur ${maxStamps} tampons</span>
                                    <span>${maxStamps - client.loyaltyStamps} restants avant cadeau</span>
                                </div>
                            </div>
                        </div>

                        <div class="loyalty-actions-row mt-4">
                            <button class="btn btn-primary" id="add-visit-client-btn">
                                💅 Enregistrer un passage
                            </button>
                        </div>
                    </div>
                </div>

                <!-- VISIT HISTORY -->
                <div class="card glass">
                    <div class="card-header">
                        <h3 class="card-title">💅 Historique des passages</h3>
                    </div>
                    <div class="card-body">
                        ${visits.length === 0 ? `
                            <div class="empty-state">
                                <span class="empty-icon">☕</span>
                                <p>Aucune visite enregistrée pour cette cliente.</p>
                            </div>
                        ` : `
                            <div class="visits-timeline">
                                ${visits.map(v => `
                                    <div class="timeline-item">
                                        <div class="timeline-marker ${v.rewardUsed ? 'marker-reward' : ''}">
                                            ${v.rewardUsed ? '🎁' : '✓'}
                                        </div>
                                        <div class="timeline-content">
                                            <div class="timeline-header-row">
                                                <h4 class="visit-date">${formatDate(v.date)}</h4>
                                                <div class="timeline-right-info">
                                                    <span class="visit-price font-bold">${formatCurrency(v.price)}</span>
                                                    <button class="btn-delete-visit" data-id="${v.id}" title="Supprimer la visite" aria-label="Supprimer la visite">✕</button>
                                                </div>
                                            </div>
                                            <p class="visit-services">${v.services.join(', ')}</p>
                                            ${v.notes ? `<p class="visit-notes">📝 ${v.notes}</p>` : ''}
                                            ${v.rewardUsed ? `<span class="badge badge-success text-xs mt-1 inline-block">🎁 Fidélité récompensée (${settings.rewardDescription})</span>` : ''}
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

    // Event handlers
    
    // Save Notes
    container.querySelector('#save-notes-btn')?.addEventListener('click', () => {
        const textarea = container.querySelector('#client-notes-textarea');
        if (textarea) {
            store.updateClient(clientId, { notes: textarea.value });
            showToast('Notes enregistrées avec succès', 'success');
        }
    });

    // Delete Client
    container.querySelector('#delete-client-btn')?.addEventListener('click', () => {
        if (confirm(`Voulez-vous vraiment supprimer la fiche de ${client.name} ainsi que tout son historique de visites ?`)) {
            store.deleteClient(clientId);
            showToast('Client supprimé', 'info');
            window.location.hash = '#clients';
        }
    });

    // Edit Client (opens a pre-filled client dialog)
    container.querySelector('#edit-client-btn')?.addEventListener('click', () => {
        const dialog = document.getElementById('edit-client-dialog');
        if (dialog) {
            dialog.querySelector('#edit-client-id').value = client.id;
            dialog.querySelector('#edit-client-name').value = client.name;
            dialog.querySelector('#edit-client-phone').value = client.phone;
            dialog.querySelector('#edit-client-email').value = client.email;
            dialog.showModal();
        }
    });

    // Add Visit
    container.querySelector('#add-visit-client-btn')?.addEventListener('click', () => {
        const dialog = document.getElementById('add-visit-dialog');
        if (dialog) {
            const select = dialog.querySelector('#visit-client-id');
            if (select) {
                select.value = client.id;
                // Trigger change event to load details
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

    // Delete Visit
    container.querySelectorAll('.btn-delete-visit').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const visitId = e.target.dataset.id;
            if (confirm('Voulez-vous vraiment supprimer ce passage ? Cette action recalculera également les tampons de fidélité.')) {
                store.deleteVisit(visitId);
                showToast('Passage supprimé', 'info');
                // Reload current client detail view
                renderClientDetail(container, clientId);
            }
        });
    });
}
