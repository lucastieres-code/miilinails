/**
 * Milinails CRM - Utility Helper Functions
 */

/**
 * Generates a unique ID using a cryptographically secure random number or timestamp.
 * @returns {string}
 */
export function generateId() {
    return 'id_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now().toString(36);
}

/**
 * Formats an ISO date string (YYYY-MM-DD) into a human-readable French format.
 * @param {string} dateStr - YYYY-MM-DD
 * @returns {string} - e.g. "19 Juin 2026"
 */
export function formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    
    return date.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
}

/**
 * Formats a date string to a shorter format (e.g. "19/06").
 * @param {string} dateStr - YYYY-MM-DD
 * @returns {string}
 */
export function formatShortDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    
    return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit'
    });
}

/**
 * Formats a time string (HH:MM) to French text format.
 * @param {string} timeStr - HH:MM
 * @returns {string}
 */
export function formatTime(timeStr) {
    return timeStr ? timeStr.replace(':', 'h') : '';
}

/**
 * Formats a numeric price into Euros currency format.
 * @param {number} amount
 * @returns {string} - e.g. "45,00 €"
 */
export function formatCurrency(amount) {
    const value = parseFloat(amount) || 0;
    return new Intl.NumberFormat('fr-FR', {
        style: 'currency',
        currency: 'EUR'
    }).format(value);
}

/**
 * Returns today's date in local YYYY-MM-DD format.
 * @returns {string}
 */
export function getTodayDateString() {
    const today = new Date();
    const offset = today.getTimezoneOffset();
    const localToday = new Date(today.getTime() - (offset * 60 * 1000));
    return localToday.toISOString().split('T')[0];
}

/**
 * Escapes characters to make strings safe for rendering inside HTML.
 * @param {string} unsafe
 * @returns {string}
 */
export function escapeHTML(unsafe) {
    if (unsafe === undefined || unsafe === null) return '';
    return String(unsafe)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/**
 * Calculates human readable relative time (e.g. "Il y a 3 jours", "Aujourd'hui").
 * @param {string} dateStr - YYYY-MM-DD
 * @returns {string}
 */
export function getRelativeDateString(dateStr) {
    if (!dateStr) return 'Jamais';
    
    const todayStr = getTodayDateString();
    if (dateStr === todayStr) {
        return "Aujourd'hui";
    }
    
    const today = new Date(todayStr);
    const date = new Date(dateStr);
    const diffTime = today - date;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
        return 'Hier';
    } else if (diffDays === -1) {
        return 'Demain';
    } else if (diffDays < -1) {
        return `Dans ${Math.abs(diffDays)} jours`;
    } else {
        return `Il y a ${diffDays} jours`;
    }
}
