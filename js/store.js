/**
 * Milinails CRM - State Management Store
 */
import { generateId, getTodayDateString } from './utils.js';

// Default preconfigured services
const DEFAULT_SERVICES = [
    { id: 'srv_1', name: 'Pose complète Gel (Capsules/Chablons)', price: 65, duration: 120 },
    { id: 'srv_2', name: 'Remplissage Gel', price: 45, duration: 90 },
    { id: 'srv_3', name: 'Vernis Semi-Permanent (Mains)', price: 35, duration: 60 },
    { id: 'srv_4', name: 'Vernis Semi-Permanent (Pieds)', price: 30, duration: 45 },
    { id: 'srv_5', name: 'Manucure simple / Soin des mains', price: 25, duration: 30 },
    { id: 'srv_6', name: 'Dépose gel / semi-permanent', price: 15, duration: 30 },
    { id: 'srv_7', name: 'Nail Art (par ongle)', price: 2.5, duration: 10 }
];

// Default configuration settings
const DEFAULT_SETTINGS = {
    loyaltyThreshold: 10, // 10th visit is rewarded
    rewardType: 'discount_percent', // discount_percent, discount_value, or free_service
    rewardValue: 10, // 10% discount, 10€, etc.
    rewardDescription: '10% de réduction sur la prestation'
};

// Initial Mock Data to wow the user on first launch
const MOCK_CLIENTS = [
    {
        id: 'cli_1',
        name: 'Sophie Martin',
        phone: '06 12 34 56 78',
        email: 'sophie.martin@example.com',
        notes: 'Préfère les ongles forme Amande. Cuticules très fines, utiliser l\'embout doux. Aime le rouge classique et les paillettes discrètes.',
        createdAt: '2026-03-10',
        loyaltyStamps: 4,
        totalVisits: 14
    },
    {
        id: 'cli_2',
        name: 'Amélie Dubois',
        phone: '07 98 76 54 32',
        email: 'amelie.db@example.com',
        notes: 'Ongles courts, pose semi-permanent uniquement. Peau sensible autour de l\'ongle. Préfère les couleurs nude / pastel.',
        createdAt: '2026-04-05',
        loyaltyStamps: 9, // Next visit will trigger loyalty reward!
        totalVisits: 9
    },
    {
        id: 'cli_3',
        name: 'Camille Leroy',
        phone: '06 87 65 43 21',
        email: 'camille.leroy@example.com',
        notes: 'Pose complète avec chablons de préférence. Adore le Nail Art complexe (effets marbrés, lignes fines).',
        createdAt: '2026-05-12',
        loyaltyStamps: 1,
        totalVisits: 1
    },
    {
        id: 'cli_4',
        name: 'Laura Petit',
        phone: '06 55 44 33 22',
        email: 'laura.p@example.com',
        notes: 'Vient pour dépose + soin uniquement ou manucure simple.',
        createdAt: '2026-05-20',
        loyaltyStamps: 0,
        totalVisits: 0
    }
];

const MOCK_VISITS = [
    // Sophie Martin (14 visits total, let's log recent ones)
    { id: 'vis_1', clientId: 'cli_1', date: '2026-05-02', services: ['Remplissage Gel', 'Nail Art (par ongle)'], price: 50, notes: 'Vernis rouge rubis, nail art marguerite sur les annulaires.', stampsEarned: 1, rewardUsed: false },
    { id: 'vis_2', clientId: 'cli_1', date: '2026-05-24', services: ['Remplissage Gel'], price: 45, notes: 'Couleur nude rose.', stampsEarned: 1, rewardUsed: false },
    { id: 'vis_3', clientId: 'cli_1', date: '2026-06-15', services: ['Remplissage Gel'], price: 40.5, notes: 'Fidélité 10ème visite appliquée (-10% sur 45€). Couleur rose sirène.', stampsEarned: 1, rewardUsed: true },
    
    // Amélie Dubois (9 visits, let's log the last two)
    { id: 'vis_4', clientId: 'cli_2', date: '2026-05-15', services: ['Vernis Semi-Permanent (Mains)'], price: 35, notes: 'Vernis lilas pastel.', stampsEarned: 1, rewardUsed: false },
    { id: 'vis_5', clientId: 'cli_2', date: '2026-06-08', services: ['Vernis Semi-Permanent (Mains)', 'Dépose gel / semi-permanent'], price: 45, notes: 'Dépose de la pose précédente + nouvelle pose vert d\'eau.', stampsEarned: 1, rewardUsed: false },
    
    // Camille Leroy (1 visit)
    { id: 'vis_6', clientId: 'cli_3', date: '2026-05-12', services: ['Pose complète Gel (Capsules/Chablons)', 'Nail Art (par ongle)'], price: 70, notes: 'Chablons, vernis blanc laiteux, nail art lignes d\'or.', stampsEarned: 1, rewardUsed: false }
];

const MOCK_APPOINTMENTS = [
    { id: 'app_1', clientId: 'cli_2', clientName: 'Amélie Dubois', date: getTodayDateString(), time: '14:30', services: ['Vernis Semi-Permanent (Mains)'], notes: 'Refaire le vert d\'eau ou tester une couleur sable chaud.', status: 'scheduled' },
    { id: 'app_2', clientId: 'cli_1', clientName: 'Sophie Martin', date: getTodayDateString(), time: '16:00', services: ['Remplissage Gel'], notes: 'Penser au remplissage de 3 semaines.', status: 'scheduled' },
    // A future appointment
    { 
        id: 'app_3', 
        clientId: 'cli_3', 
        clientName: 'Camille Leroy', 
        date: (() => {
            const d = new Date();
            d.setDate(d.getDate() + 2);
            return d.toISOString().split('T')[0];
        })(), 
        time: '10:00', 
        services: ['Remplissage Gel', 'Nail Art (par ongle)'], 
        notes: 'Veut tenter un effet marbré bleu marine et or.', 
        status: 'scheduled' 
    }
];

class Store {
    constructor() {
        this.listeners = [];
        this.data = {
            clients: [],
            visits: [],
            appointments: [],
            services: [],
            settings: {}
        };
        this.load();
    }

    /**
     * Subscribe to store updates.
     * @param {Function} listener
     * @returns {Function} Unsubscribe function
     */
    subscribe(listener) {
        this.listeners.push(listener);
        return () => {
            this.listeners = this.listeners.filter(l => l !== listener);
        };
    }

    /**
     * Notify all listeners about changes.
     */
    notify() {
        this.listeners.forEach(listener => listener());
    }

    /**
     * Load data from localStorage or initialize with mock data.
     */
    load() {
        try {
            const localData = localStorage.getItem('miilinails_crm_data') || localStorage.getItem('milinails_crm_data');
            if (localData) {
                this.data = JSON.parse(localData);
                // Ensure all keys exist
                if (!this.data.clients) this.data.clients = [];
                if (!this.data.visits) this.data.visits = [];
                if (!this.data.appointments) this.data.appointments = [];
                if (!this.data.services) this.data.services = [...DEFAULT_SERVICES];
                if (!this.data.settings) this.data.settings = { ...DEFAULT_SETTINGS };
            } else {
                // First run, populate with mock data
                this.data = {
                    clients: [...MOCK_CLIENTS],
                    visits: [...MOCK_VISITS],
                    appointments: [...MOCK_APPOINTMENTS],
                    services: [...DEFAULT_SERVICES],
                    settings: { ...DEFAULT_SETTINGS }
                };
                this.save();
            }
        } catch (e) {
            console.error('Failed to load storage data, initializing defaults', e);
            this.data = {
                clients: [],
                visits: [],
                appointments: [],
                services: [...DEFAULT_SERVICES],
                settings: { ...DEFAULT_SETTINGS }
            };
        }
    }

    /**
     * Save current data state to localStorage.
     */
    save() {
        try {
            localStorage.setItem('miilinails_crm_data', JSON.stringify(this.data));
        } catch (e) {
            console.error('Failed to write to localStorage', e);
        }
    }

    /**
     * Completely clear all data and reset to empty state.
     */
    clearAllData() {
        this.data = {
            clients: [],
            visits: [],
            appointments: [],
            services: [...DEFAULT_SERVICES],
            settings: { ...DEFAULT_SETTINGS }
        };
        this.save();
        this.notify();
    }

    /**
     * Reset database to test mock data.
     */
    resetToMockData() {
        this.data = {
            clients: [...MOCK_CLIENTS],
            visits: [...MOCK_VISITS],
            appointments: [...MOCK_APPOINTMENTS],
            services: [...DEFAULT_SERVICES],
            settings: { ...DEFAULT_SETTINGS }
        };
        this.save();
        this.notify();
    }

    /**
     * Import JSON data string into CRM.
     * @param {string} jsonString
     * @returns {boolean} Success
     */
    importData(jsonString) {
        try {
            const parsed = JSON.parse(jsonString);
            if (parsed && typeof parsed === 'object') {
                this.data.clients = Array.isArray(parsed.clients) ? parsed.clients : this.data.clients;
                this.data.visits = Array.isArray(parsed.visits) ? parsed.visits : this.data.visits;
                this.data.appointments = Array.isArray(parsed.appointments) ? parsed.appointments : this.data.appointments;
                this.data.services = Array.isArray(parsed.services) ? parsed.services : this.data.services;
                this.data.settings = (parsed.settings && typeof parsed.settings === 'object') ? { ...DEFAULT_SETTINGS, ...parsed.settings } : this.data.settings;
                
                this.save();
                this.notify();
                return true;
            }
            return false;
        } catch (e) {
            console.error('Import failed', e);
            return false;
        }
    }

    /**
     * Export all data as JSON string.
     * @returns {string}
     */
    exportData() {
        return JSON.stringify(this.data, null, 2);
    }

    /* --- CLIENTS CRUD --- */

    getClients() {
        return this.data.clients;
    }

    getClient(id) {
        return this.data.clients.find(c => c.id === id);
    }

    addClient(clientData) {
        const client = {
            id: generateId(),
            name: clientData.name.trim(),
            phone: (clientData.phone || '').trim(),
            email: (clientData.email || '').trim(),
            notes: (clientData.notes || '').trim(),
            createdAt: getTodayDateString(),
            loyaltyStamps: 0,
            totalVisits: 0
        };
        this.data.clients.push(client);
        this.save();
        this.notify();
        return client;
    }

    updateClient(id, updatedFields) {
        const index = this.data.clients.findIndex(c => c.id === id);
        if (index !== -1) {
            this.data.clients[index] = {
                ...this.data.clients[index],
                ...updatedFields,
                // Sanitize string inputs if they are being updated
                name: updatedFields.name !== undefined ? updatedFields.name.trim() : this.data.clients[index].name,
                phone: updatedFields.phone !== undefined ? updatedFields.phone.trim() : this.data.clients[index].phone,
                email: updatedFields.email !== undefined ? updatedFields.email.trim() : this.data.clients[index].email,
                notes: updatedFields.notes !== undefined ? updatedFields.notes.trim() : this.data.clients[index].notes
            };
            this.save();
            this.notify();
            return this.data.clients[index];
        }
        return null;
    }

    deleteClient(id) {
        this.data.clients = this.data.clients.filter(c => c.id !== id);
        // Also clean up appointments and visits for this client
        this.data.visits = this.data.visits.filter(v => v.clientId !== id);
        this.data.appointments = this.data.appointments.filter(a => a.clientId !== id);
        this.save();
        this.notify();
    }

    /* --- VISITS CRUD --- */

    getVisits(clientId = null) {
        if (clientId) {
            return [...this.data.visits]
                .filter(v => v.clientId === clientId)
                .sort((a, b) => b.date.localeCompare(a.date)); // sorted newest first
        }
        return [...this.data.visits].sort((a, b) => b.date.localeCompare(a.date));
    }

    addVisit(visitData) {
        const client = this.getClient(visitData.clientId);
        if (!client) return null;

        const maxStamps = this.data.settings.loyaltyThreshold || 10;
        
        // Determine stamps earned and reward logic
        let stampsEarned = 1;
        let rewardUsed = false;
        
        // If client already reached maximum stamps, this visit uses the reward
        if (client.loyaltyStamps >= maxStamps - 1) {
            rewardUsed = true;
            // The client gets the reward, stamp card is reset (after this visit, stamps will be 0)
        }

        const visit = {
            id: generateId(),
            clientId: visitData.clientId,
            date: visitData.date || getTodayDateString(),
            services: visitData.services || [],
            price: parseFloat(visitData.price) || 0,
            notes: (visitData.notes || '').trim(),
            stampsEarned: rewardUsed ? 0 : stampsEarned, // no new stamp if reward used, or resets
            rewardUsed: rewardUsed
        };

        this.data.visits.push(visit);

        // Update Client loyalty & visit counters
        const newTotalVisits = client.totalVisits + 1;
        let newLoyaltyStamps = client.loyaltyStamps;

        if (rewardUsed) {
            newLoyaltyStamps = 0; // Reset card
        } else {
            newLoyaltyStamps = (newLoyaltyStamps + stampsEarned);
        }

        this.updateClient(client.id, {
            totalVisits: newTotalVisits,
            loyaltyStamps: newLoyaltyStamps
        });

        // Save and notify
        this.save();
        this.notify();
        return visit;
    }

    deleteVisit(visitId) {
        const visitIndex = this.data.visits.findIndex(v => v.id === visitId);
        if (visitIndex === -1) return;

        const visit = this.data.visits[visitIndex];
        const client = this.getClient(visit.clientId);
        
        if (client) {
            // Revert client statistics
            const maxStamps = this.data.settings.loyaltyThreshold || 10;
            let prevStamps = client.loyaltyStamps;
            
            if (visit.rewardUsed) {
                // If reward was used, client stamps should go back to threshold - 1
                prevStamps = maxStamps - 1;
            } else {
                // Reduce stamps by what was earned (ensure not negative)
                prevStamps = Math.max(0, prevStamps - visit.stampsEarned);
            }

            this.updateClient(client.id, {
                totalVisits: Math.max(0, client.totalVisits - 1),
                loyaltyStamps: prevStamps
            });
        }

        this.data.visits.splice(visitIndex, 1);
        this.save();
        this.notify();
    }

    /* --- APPOINTMENTS CRUD --- */

    getAppointments(date = null) {
        if (date) {
            return [...this.data.appointments]
                .filter(a => a.date === date)
                .sort((a, b) => a.time.localeCompare(b.time));
        }
        return [...this.data.appointments].sort((a, b) => {
            // Sort by date, then time
            const dateCompare = a.date.localeCompare(b.date);
            if (dateCompare !== 0) return dateCompare;
            return a.time.localeCompare(b.time);
        });
    }

    addAppointment(appData) {
        const app = {
            id: generateId(),
            clientId: appData.clientId || null,
            clientName: appData.clientName ? appData.clientName.trim() : 'Client Anonyme',
            date: appData.date || getTodayDateString(),
            time: appData.time || '12:00',
            services: appData.services || [],
            notes: (appData.notes || '').trim(),
            status: 'scheduled' // scheduled, completed, cancelled
        };

        this.data.appointments.push(app);
        this.save();
        this.notify();
        return app;
    }

    updateAppointmentStatus(id, status) {
        const index = this.data.appointments.findIndex(a => a.id === id);
        if (index !== -1) {
            const app = this.data.appointments[index];
            this.data.appointments[index].status = status;
            
            // If appointment is marked completed, and we have a client ID, we could auto-fill a visit record
            // However, it's better to prompt the user or let client-detail handle it.
            // We just update the appointment status.
            
            this.save();
            this.notify();
            return this.data.appointments[index];
        }
        return null;
    }

    deleteAppointment(id) {
        this.data.appointments = this.data.appointments.filter(a => a.id !== id);
        this.save();
        this.notify();
    }

    /* --- SERVICES CRUD --- */

    getServices() {
        return this.data.services;
    }

    addService(serviceData) {
        const service = {
            id: generateId(),
            name: serviceData.name.trim(),
            price: parseFloat(serviceData.price) || 0,
            duration: parseInt(serviceData.duration) || 30
        };
        this.data.services.push(service);
        this.save();
        this.notify();
        return service;
    }

    updateService(id, updatedFields) {
        const index = this.data.services.findIndex(s => s.id === id);
        if (index !== -1) {
            this.data.services[index] = {
                ...this.data.services[index],
                ...updatedFields,
                name: updatedFields.name !== undefined ? updatedFields.name.trim() : this.data.services[index].name,
                price: updatedFields.price !== undefined ? parseFloat(updatedFields.price) : this.data.services[index].price,
                duration: updatedFields.duration !== undefined ? parseInt(updatedFields.duration) : this.data.services[index].duration
            };
            this.save();
            this.notify();
            return this.data.services[index];
        }
        return null;
    }

    deleteService(id) {
        this.data.services = this.data.services.filter(s => s.id !== id);
        this.save();
        this.notify();
    }

    /* --- SETTINGS CRUD --- */

    getSettings() {
        return this.data.settings;
    }

    updateSettings(newSettings) {
        this.data.settings = {
            ...this.data.settings,
            ...newSettings
        };
        this.save();
        this.notify();
        return this.data.settings;
    }
}

// Single instance export
const store = new Store();
export default store;
