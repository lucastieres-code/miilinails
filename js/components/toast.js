/**
 * Milinails CRM - Toast Notification Component
 */

/**
 * Displays a beautiful, animated notification toast on the screen.
 * @param {string} message - The text to display.
 * @param {'success'|'error'|'info'|'warning'} type - The type of toast.
 */
export function showToast(message, type = 'success') {
    // Check if toast container exists, if not create it
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // Choose icon based on type
    let icon = '✨';
    if (type === 'success') icon = '✓';
    else if (type === 'error') icon = '✕';
    else if (type === 'info') icon = 'ℹ';
    else if (type === 'warning') icon = '⚠';

    toast.innerHTML = `
        <span class="toast-icon">${icon}</span>
        <span class="toast-message">${message}</span>
    `;

    container.appendChild(toast);

    // Animate in (using CSS classes)
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);

    // Animate out and remove
    setTimeout(() => {
        toast.classList.remove('show');
        toast.classList.add('hide');
        
        // Remove from DOM after transition completes
        toast.addEventListener('transitionend', () => {
            toast.remove();
        });
    }, 3000);
}
