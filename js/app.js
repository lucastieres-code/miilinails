/**
 * Milinails CRM - Main SPA Application Controller
 */
import store from './store.js';
import { renderDashboard } from './components/dashboard.js';
import { renderClientList } from './components/client-list.js';
import { renderClientDetail } from './components/client-detail.js';
import { renderCalendar } from './components/calendar.js';
import { renderSettings } from './components/settings.js';
import { showToast } from './components/toast.js';

document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

function initApp() {
    const mainContent = document.getElementById('main-content');
    
    // 1. Setup SPA Routing
    function handleRouting() {
        // Run cleanup on old subscriptions if they exist
        // Run cleanup on old subscriptions if they exist
        if (mainContent.unsubscribe) {
            try {
                mainContent.unsubscribe();
            } catch (e) {
                console.warn('Subscription cleanup failed', e);
            }
            delete mainContent.unsubscribe;
        }

        const hash = window.location.hash || '#dashboard';
        
        // Highlight active nav link (both desktop sidebar and mobile bottom bar)
        document.querySelectorAll('.nav-link, .mobile-nav-link').forEach(link => {
            const linkHash = link.getAttribute('href');
            // Check if current hash starts with linkHash (to handle sub-paths like #client/123 matching #clients)
            if (hash === linkHash || (linkHash !== '#dashboard' && hash.startsWith(linkHash.substring(0, linkHash.length - 1)))) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });

        // Render page based on hash route
        if (hash === '#dashboard') {
            renderDashboard(mainContent);
        } else if (hash === '#clients') {
            renderClientList(mainContent);
        } else if (hash.startsWith('#client/')) {
            const clientId = hash.split('/')[1];
            renderClientDetail(mainContent, clientId);
        } else if (hash === '#calendar') {
            renderCalendar(mainContent);
        } else if (hash === '#settings') {
            renderSettings(mainContent);
        } else {
            renderDashboard(mainContent);
        }
    }

    window.addEventListener('hashchange', handleRouting);
    
    // Initial routing call
    handleRouting();

    // 2. Subscribe to general store updates to redraw active route if model changes
    store.subscribe(() => {
        // We only redraw the dashboard here. Client list and calendar handle their own store updates locally to preserve UI state.
        const hash = window.location.hash || '#dashboard';
        if (hash === '#dashboard') {
            handleRouting();
        }
    });

    // 3. Setup Modal Managers & Dropdown population
    setupModalManagers();
}

function setupModalManagers() {
    // A. Populate Clients Dropdowns inside Dialogs dynamically when dialogs open
    const visitDialog = document.getElementById('add-visit-dialog');
    const appDialog = document.getElementById('add-appointment-dialog');
    
    function populateClientDropdowns() {
        const clients = store.getClients();
        const clientOptions = `
            <option value="" disabled selected>Choisir une cliente...</option>
            ${clients.map(c => `<option value="${c.id}">${c.name} (${c.phone || 'Sans tel'})</option>`).join('')}
        `;
        
        const visitSelect = document.getElementById('visit-client-id');
        if (visitSelect) {
            const currentVal = visitSelect.value;
            visitSelect.innerHTML = clientOptions;
            if (currentVal && clients.find(c => c.id === currentVal)) {
                visitSelect.value = currentVal;
            }
        }
        
        const appSelect = document.getElementById('app-client-id');
        if (appSelect) {
            const currentVal = appSelect.value;
            appSelect.innerHTML = `
                <option value="" selected>Nouvelle cliente / Sans fiche (Entrer nom ci-dessous)</option>
                ${clients.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
            `;
            if (currentVal && clients.find(c => c.id === currentVal)) {
                appSelect.value = currentVal;
            }
        }
    }

    // Populate service checkboxes in modals
    function populateServiceCheckboxes() {
        const services = store.getServices();
        
        const visitServicesContainer = document.getElementById('visit-services-checklist');
        if (visitServicesContainer) {
            visitServicesContainer.innerHTML = services.map(s => `
                <label class="checkbox-label">
                    <input type="checkbox" name="visit-services" value="${s.name}" data-price="${s.price}">
                    <span>${s.name} (${s.price}€)</span>
                </label>
            `).join('');
            
            // Add automatic price calculation listener
            const checkboxes = visitServicesContainer.querySelectorAll('input[name="visit-services"]');
            const priceInput = document.getElementById('visit-price');
            checkboxes.forEach(cb => {
                cb.addEventListener('change', () => {
                    let total = 0;
                    checkboxes.forEach(c => {
                        if (c.checked) {
                            total += parseFloat(c.dataset.price) || 0;
                        }
                    });
                    
                    // Apply loyalty discount if client is at reward threshold!
                    const clientSelect = document.getElementById('visit-client-id');
                    if (clientSelect && clientSelect.value) {
                        const client = store.getClient(clientSelect.value);
                        const settings = store.getSettings();
                        const maxStamps = settings.loyaltyThreshold || 10;
                        
                        if (client && client.loyaltyStamps >= maxStamps - 1) {
                            if (settings.rewardType === 'discount_percent') {
                                total = total * (1 - (settings.rewardValue / 100));
                            } else if (settings.rewardType === 'discount_value') {
                                total = Math.max(0, total - settings.rewardValue);
                            }
                            // Show alert under price
                            const rewardNotice = document.getElementById('visit-reward-notice');
                            if (rewardNotice) {
                                rewardNotice.style.display = 'block';
                                rewardNotice.textContent = `🎁 Fidélité appliquée : -${settings.rewardValue}% (${settings.rewardDescription})`;
                            }
                        } else {
                            const rewardNotice = document.getElementById('visit-reward-notice');
                            if (rewardNotice) rewardNotice.style.display = 'none';
                        }
                    }
                    
                    priceInput.value = total > 0 ? total.toFixed(2) : '';
                });
            });
        }
        
        const appServicesContainer = document.getElementById('app-services-checklist');
        if (appServicesContainer) {
            appServicesContainer.innerHTML = services.map(s => `
                <label class="checkbox-label">
                    <input type="checkbox" name="app-services" value="${s.name}">
                    <span>${s.name} (${s.price}€)</span>
                </label>
            `).join('');
        }
    }

    // Call populate on load and store changes
    populateClientDropdowns();
    populateServiceCheckboxes();
    store.subscribe(() => {
        populateClientDropdowns();
        populateServiceCheckboxes();
    });

    // Handle loyalty alert check on Client select changes inside visit log
    document.getElementById('visit-client-id')?.addEventListener('change', (e) => {
        const clientId = e.target.value;
        const client = store.getClient(clientId);
        const settings = store.getSettings();
        const maxStamps = settings.loyaltyThreshold || 10;
        
        const rewardNotice = document.getElementById('visit-reward-notice');
        if (!rewardNotice) return;

        if (client && client.loyaltyStamps >= maxStamps - 1) {
            rewardNotice.style.display = 'block';
            rewardNotice.textContent = `🎁 Ce passage complètera la fidélité de ${client.name} ! Récompense de 10ème visite appliquée.`;
            
            // Recalculate price if services are already selected
            const priceInput = document.getElementById('visit-price');
            let total = 0;
            document.querySelectorAll('input[name="visit-services"]:checked').forEach(c => {
                total += parseFloat(c.dataset.price) || 0;
            });
            if (total > 0) {
                if (settings.rewardType === 'discount_percent') {
                    total = total * (1 - (settings.rewardValue / 100));
                } else if (settings.rewardType === 'discount_value') {
                    total = Math.max(0, total - settings.rewardValue);
                }
                priceInput.value = total.toFixed(2);
            }
        } else {
            rewardNotice.style.display = 'none';
        }
    });

    // Close buttons for dialogs
    document.querySelectorAll('dialog .btn-close-dialog, dialog button[command="close"]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const dialog = e.target.closest('dialog');
            if (dialog) dialog.close();
        });
    });

    // Close dialog when clicking outside (on the backdrop)
    document.querySelectorAll('dialog').forEach(dialog => {
        dialog.addEventListener('click', (e) => {
            const rect = dialog.getBoundingClientRect();
            const isInDialog = (
                e.clientX >= rect.left &&
                e.clientX <= rect.right &&
                e.clientY >= rect.top &&
                e.clientY <= rect.bottom
            );
            if (!isInDialog) {
                dialog.close();
            }
        });
    });

    // B. FORMS SUBMIT EVENT BINDINGS
    
    // 1. Add Client Form
    const addClientForm = document.getElementById('add-client-form');
    addClientForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('client-name').value;
        const phone = document.getElementById('client-phone').value;
        const email = document.getElementById('client-email').value;
        const notes = document.getElementById('client-notes').value;

        const newClient = store.addClient({ name, phone, email, notes });
        showToast(`Fiche de ${newClient.name} créée avec succès !`, 'success');
        
        e.target.reset();
        document.getElementById('add-client-dialog').close();

        // Redirect to details of this client directly to wow user!
        window.location.hash = `#client/${newClient.id}`;
    });

    // 2. Edit Client Form
    const editClientForm = document.getElementById('edit-client-form');
    editClientForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('edit-client-id').value;
        const name = document.getElementById('edit-client-name').value;
        const phone = document.getElementById('edit-client-phone').value;
        const email = document.getElementById('edit-client-email').value;

        store.updateClient(id, { name, phone, email });
        showToast('Fiche client mise à jour', 'success');
        
        document.getElementById('edit-client-dialog').close();

        // Refresh current page
        const hash = window.location.hash;
        window.location.hash = '#';
        setTimeout(() => { window.location.hash = hash; }, 5);
    });

    // 3. Log Visit Form
    const addVisitForm = document.getElementById('add-visit-form');
    addVisitForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const clientId = document.getElementById('visit-client-id').value;
        const date = document.getElementById('visit-date').value;
        const price = parseFloat(document.getElementById('visit-price').value) || 0;
        const notes = document.getElementById('visit-notes').value;

        // Collect services
        const services = [];
        document.querySelectorAll('input[name="visit-services"]:checked').forEach(cb => {
            services.push(cb.value);
        });

        if (services.length === 0) {
            alert('Veuillez sélectionner au moins une prestation.');
            return;
        }

        const visit = store.addVisit({ clientId, date, services, price, notes });
        
        if (visit) {
            if (visit.rewardUsed) {
                showToast(`Passage enregistré ! Carte complète 🎉 Réduction appliquée.`, 'success');
            } else {
                showToast(`Passage enregistré (+1 tampon pour la fidélité) !`, 'success');
            }
            
            // Check if this completes a scheduled appointment
            const dialog = document.getElementById('add-visit-dialog');
            const completeAppId = dialog.dataset.completeAppId;
            if (completeAppId) {
                store.updateAppointmentStatus(completeAppId, 'completed');
                delete dialog.dataset.completeAppId;
            }

            e.target.reset();
            dialog.close();
            
            // If on client page, reload it to show new stamps/history
            const hash = window.location.hash;
            if (hash.startsWith('#client/')) {
                const activeId = hash.split('/')[1];
                renderClientDetail(document.getElementById('main-content'), activeId);
            }
        }
    });

    // 4. Schedule Appointment Form
    const addAppForm = document.getElementById('add-appointment-form');
    addAppForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const clientId = document.getElementById('app-client-id').value || null;
        let clientName = '';
        
        if (clientId) {
            clientName = store.getClient(clientId).name;
        } else {
            clientName = document.getElementById('app-guest-name').value;
            if (!clientName.trim()) {
                alert('Veuillez entrer le nom de la cliente.');
                return;
            }
        }

        const date = document.getElementById('app-date').value;
        const time = document.getElementById('app-time').value;
        const notes = document.getElementById('app-notes').value;

        // Collect services
        const services = [];
        document.querySelectorAll('input[name="app-services"]:checked').forEach(cb => {
            services.push(cb.value);
        });

        if (services.length === 0) {
            alert('Veuillez sélectionner au moins une prestation.');
            return;
        }

        store.addAppointment({ clientId, clientName, date, time, services, notes });
        showToast(`Rendez-vous planifié pour ${clientName} !`, 'success');
        
        e.target.reset();
        document.getElementById('add-appointment-dialog').close();
    });

    // Toggle guest input in appointment form based on client dropdown selection
    document.getElementById('app-client-id')?.addEventListener('change', (e) => {
        const guestNameWrapper = document.getElementById('app-guest-name-wrapper');
        if (e.target.value === '') {
            guestNameWrapper.style.display = 'block';
            document.getElementById('app-guest-name').required = true;
        } else {
            guestNameWrapper.style.display = 'none';
            document.getElementById('app-guest-name').required = false;
        }
    });

    // Reset handlers to toggle conditional fields correctly when forms are reset
    document.getElementById('add-appointment-form')?.addEventListener('reset', () => {
        setTimeout(() => {
            const clientSelect = document.getElementById('app-client-id');
            if (clientSelect) {
                clientSelect.dispatchEvent(new Event('change'));
            }
        }, 10);
    });

    document.getElementById('add-visit-form')?.addEventListener('reset', () => {
        setTimeout(() => {
            const clientSelect = document.getElementById('visit-client-id');
            if (clientSelect) {
                clientSelect.dispatchEvent(new Event('change'));
            }
        }, 10);
    });
}
