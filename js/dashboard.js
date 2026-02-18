// CAPEYE Dashboard Module
// Fixed: replaced CapeyeData/CapeyeCharts with VehicleStore

document.addEventListener('DOMContentLoaded', function() {
    updateKPIs();
    setupNavigation();
});

// Update KPI displays
function updateKPIs() {
    const kpis = (typeof VehicleStore !== 'undefined') ? VehicleStore.getKPIs() : null;
    if (!kpis) return;

    const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setEl('totalStock', kpis.total);
    setEl('readyStock', kpis.readyForSale);
    setEl('overdueStock', kpis.inProgress);
    const valM = (kpis.totalStockValue / 1000000).toFixed(1);
    setEl('stockValue', '£' + valM + 'M');
}

// Show notification
function showNotification(message, type = 'info') {
    const colors = {
        success: 'bg-green-500',
        error: 'bg-red-500',
        warning: 'bg-yellow-500',
        info: 'bg-blue-500'
    };
    const notification = document.createElement('div');
    notification.className = `fixed top-20 right-4 ${colors[type]} text-white px-6 py-3 rounded-lg shadow-lg z-50`;
    const icon = type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle';
    notification.innerHTML = `<div class="flex items-center space-x-2"><i class="fas ${icon}"></i><span>${message}</span></div>`;
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 3000);
}

// View vehicle details
function viewVehicle(query) {
    const vehicle = (typeof VehicleStore !== 'undefined') ? VehicleStore.get(query) : null;
    if (vehicle) {
        sessionStorage.setItem('selectedVehicle', JSON.stringify(vehicle));
        window.location.href = 'inventory.html';
    }
}

// Setup navigation highlighting
function setupNavigation() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-item').forEach(item => {
        const href = item.getAttribute('href');
        if (href === currentPage) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

// Export functions for global access
window.updateKPIs = updateKPIs;
window.viewVehicle = viewVehicle;
window.showNotification = showNotification;
