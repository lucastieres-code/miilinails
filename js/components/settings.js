/**
 * Milinails CRM - Settings Component
 */
import store from '../store.js';
import { formatCurrency, getTodayDateString } from '../utils.js';
import { showToast } from './toast.js';

export function renderSettings(container) {
    const services = store.getServices();
    const settings = store.getSettings();

    function renderServicesTable() {
        const tableBody = container.querySelector('#services-table-body');
        if (!tableBody) return;

        const currentServices = store.getServices();
        if (currentServices.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center text-muted">Aucune prestation configurée.</td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = currentServices.map(s => `
            <tr>
                <td class="font-medium">${s.name}</td>
                <td>${formatCurrency(s.price)}</td>
                <td>${s.duration} min</td>
                <td class="text-right">
                    <button class="btn-icon btn-delete-service" data-id="${s.id}" title="Supprimer la prestation" aria-label="Supprimer la prestation">✕</button>
                </td>
            </tr>
        `).join('');

        // Event listeners for delete
        tableBody.querySelectorAll('.btn-delete-service').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const targetBtn = e.target.closest('button');
                const id = targetBtn.dataset.id;
                const service = store.getServices().find(s => s.id === id);
                if (confirm(`Supprimer la prestation "${service.name}" ?`)) {
                    store.deleteService(id);
                    showToast('Prestation supprimée', 'info');
                    renderSettings(container);
                }
            });
        });
    }

    container.innerHTML = `
        <div class="settings-header animated fadeIn">
            <h1 class="page-title">⚙️ Paramètres</h1>
            <p class="subtitle">Configuration du salon, des tarifs, et sauvegardes de sécurité</p>
        </div>

        <div class="settings-grid animated fadeIn">
            
            <!-- LEFT COLUMN: Prestations & Loyalty -->
            <div class="settings-left">
                <!-- PRESTATIONS (SERVICES) CRUD -->
                <div class="card glass">
                    <div class="card-header">
                        <h3 class="card-title">💅 Catalogue des Prestations</h3>
                    </div>
                    <div class="card-body">
                        <!-- Add Service Form Inline -->
                        <form id="add-service-form" class="inline-add-form mb-4">
                            <div class="form-row-grid">
                                <div class="form-group">
                                    <label for="new-srv-name" class="sr-only">Nom de la prestation</label>
                                    <input type="text" id="new-srv-name" class="form-control" placeholder="Nom (ex: Pose Gel)" required>
                                </div>
                                <div class="form-group">
                                    <label for="new-srv-price" class="sr-only">Tarif (€)</label>
                                    <input type="number" id="new-srv-price" class="form-control" placeholder="Tarif (€)" min="0" step="0.5" required>
                                </div>
                                <div class="form-group">
                                    <label for="new-srv-duration" class="sr-only">Durée (min)</label>
                                    <input type="number" id="new-srv-duration" class="form-control" placeholder="Durée (min)" min="5" step="5" required>
                                </div>
                                <button type="submit" class="btn btn-primary">Ajouter</button>
                            </div>
                        </form>

                        <div class="table-responsive">
                            <table class="table">
                                <thead>
                                    <tr>
                                        <th>Prestation</th>
                                        <th>Tarif</th>
                                        <th>Durée</th>
                                        <th class="text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody id="services-table-body">
                                    <!-- Populated dynamically -->
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <!-- LOYALTY CARD RULES -->
                <div class="card glass">
                    <div class="card-header">
                        <h3 class="card-title">🎁 Règles du Programme de Fidélité</h3>
                    </div>
                    <div class="card-body">
                        <form id="loyalty-settings-form">
                            <div class="form-group mb-3">
                                <label for="setting-threshold" class="form-label">Nombre de tampons requis (Carte de fidélité complète) :</label>
                                <input type="number" id="setting-threshold" class="form-control" min="5" max="20" value="${settings.loyaltyThreshold}" required>
                            </div>
                            <div class="form-group mb-3">
                                <label for="setting-desc" class="form-label">Description de la récompense (ex. offert lors de la visite finale) :</label>
                                <input type="text" id="setting-desc" class="form-control" value="${settings.rewardDescription}" placeholder="Ex: 10% de réduction ou un soin cuticules offert" required>
                            </div>
                            <button type="submit" class="btn btn-primary btn-block">Enregistrer les règles</button>
                        </form>
                    </div>
                </div>
            </div>

            <!-- RIGHT COLUMN: Backup, Restore & Reset -->
            <div class="settings-right">
                <!-- DATA BACKUP / SECURITY -->
                <div class="card glass">
                    <div class="card-header">
                        <h3 class="card-title">💾 Sauvegarde & Sécurité des Données</h3>
                    </div>
                    <div class="card-body settings-actions-list">
                        <p class="text-xs text-muted mb-3">Toutes les informations sont stockées dans le navigateur de cet appareil. Pensez à faire une sauvegarde régulière.</p>
                        
                        <button class="btn btn-outline btn-block mb-3" id="export-db-btn">
                            📤 Exporter les données (Sauvegarde JSON)
                        </button>
                        
                        <div class="import-db-zone mb-4">
                            <label for="import-db-file" class="form-label font-medium text-sm">📥 Importer une sauvegarde :</label>
                            <input type="file" id="import-db-file" class="form-control-file" accept=".json">
                            <p class="text-xs text-muted mt-1">⚠️ L'importation remplacera l'intégralité des données actuelles.</p>
                        </div>
                    </div>
                </div>

                <!-- DATABASE CLEANUP / TROUBLESHOOTING -->
                <div class="card glass border-danger">
                    <div class="card-header bg-danger-light">
                        <h3 class="card-title text-danger">⚠️ Zone de Danger</h3>
                    </div>
                    <div class="card-body settings-actions-list">
                        <p class="text-xs text-muted mb-3">Ces actions suppriment définitivement vos données. À utiliser avec précaution.</p>
                        
                        <button class="btn btn-outline btn-block mb-3" id="reset-mock-btn">
                            🔄 Recharger les données d'exemple (Démo)
                        </button>
                        
                        <button class="btn btn-danger btn-block" id="wipe-db-btn">
                            🗑 Supprimer TOUTES les données clients
                        </button>
                    </div>
                </div>
            </div>

        </div>
    `;

    // Render tables
    renderServicesTable();

    // Event listeners
    
    // Add service
    container.querySelector('#add-service-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = container.querySelector('#new-srv-name').value;
        const price = container.querySelector('#new-srv-price').value;
        const duration = container.querySelector('#new-srv-duration').value;
        
        store.addService({ name, price, duration });
        showToast('Nouvelle prestation ajoutée', 'success');
        
        // Re-render settings page completely
        renderSettings(container);
    });

    // Save loyalty rules
    container.querySelector('#loyalty-settings-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const threshold = parseInt(container.querySelector('#setting-threshold').value);
        const rewardDescription = container.querySelector('#setting-desc').value;
        
        store.updateSettings({
            loyaltyThreshold: threshold,
            rewardDescription: rewardDescription
        });
        
        showToast('Règles de fidélité mises à jour', 'success');
    });

    // Export JSON DB
    container.querySelector('#export-db-btn')?.addEventListener('click', () => {
        const jsonStr = store.exportData();
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `miilinails_crm_sauvegarde_${getTodayDateString()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('Fichier de sauvegarde téléchargé', 'success');
    });

    // Import JSON DB
    container.querySelector('#import-db-file')?.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(evt) {
            const content = evt.target.result;
            const success = store.importData(content);
            if (success) {
                showToast('Sauvegarde restaurée avec succès !', 'success');
                renderSettings(container);
            } else {
                showToast('Erreur lors de la lecture du fichier de sauvegarde', 'error');
            }
        };
        reader.readAsText(file);
    });

    // Reset mockup data
    container.querySelector('#reset-mock-btn')?.addEventListener('click', () => {
        if (confirm('Voulez-vous recharger les données de test ? Vos données actuelles seront écrasées.')) {
            store.resetToMockData();
            showToast('Données de démonstration chargées', 'info');
            renderSettings(container);
        }
    });

    // Wipe all database
    container.querySelector('#wipe-db-btn')?.addEventListener('click', () => {
        if (confirm('ATTENTION ! Voulez-vous supprimer définitivement toutes les données du salon ? Cette action est irréversible.')) {
            if (confirm('Confirmez en cliquant OK pour effacer tout le CRM.')) {
                store.clearAllData();
                showToast('Base de données entièrement réinitialisée', 'error');
                renderSettings(container);
            }
        }
    });
}
