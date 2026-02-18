// CAPEYE Workflow Module
// 12-stage vehicle workflow management
// Fixed: replaced CapeyeData with VehicleStore, fixed reference data

let currentVehicle = null;
let currentStage = 0;
let workflowData = {};

// Stage definitions
const stages = [
    { id: 1, name: "Vehicle Intake", dept: "Sales/Logistics", icon: "fa-clipboard-check", color: "blue" },
    { id: 2, name: "Bodywork & Cosmetic", dept: "Workshop", icon: "fa-car-crash", color: "purple" },
    { id: 3, name: "Dent & Paint", dept: "Bodyshop", icon: "fa-fill-drip", color: "pink" },
    { id: 4, name: "Legal & Documentation", dept: "Admin", icon: "fa-file-contract", color: "yellow" },
    { id: 5, name: "Mechanical & Diagnostic", dept: "Workshop", icon: "fa-cogs", color: "red" },
    { id: 6, name: "External & Electrical", dept: "Workshop", icon: "fa-bolt", color: "orange" },
    { id: 7, name: "Interior & Valeting", dept: "Valeting", icon: "fa-spray-can", color: "cyan" },
    { id: 8, name: "Fault Overview", dept: "Workshop Lead", icon: "fa-clipboard-list", color: "indigo" },
    { id: 9, name: "Ready/Advertising", dept: "Sales", icon: "fa-camera", color: "green" },
    { id: 10, name: "Customer Delivery", dept: "Sales", icon: "fa-key", color: "emerald" },
    { id: 11, name: "Accounts & Warranty", dept: "Accounts", icon: "fa-shield-alt", color: "teal" },
    { id: 12, name: "Management Overview", dept: "Management", icon: "fa-chart-line", color: "slate" }
];

// Reference data (used in fault overview form)
const referenceData = {
    faults: [
        'Engine Warning Light', 'Oil Leak', 'Coolant Leak', 'Brake Noise',
        'Suspension Issue', 'Tyre Damage', 'Electrical Fault', 'Battery Fault',
        'Transmission Issue', 'Exhaust Issue', 'AC Not Working', 'Body Damage',
        'Windscreen Damage', 'Interior Damage', 'Missing Keys', 'Missing Documents'
    ],
    repairs: [
        'Engine Service', 'Oil Change', 'Brake Replacement', 'Tyre Change',
        'Bodywork Repair', 'Paint Work', 'Valeting', 'Windscreen Repair',
        'Electrical Work', 'Suspension Work', 'AC Regas', 'Battery Replacement',
        'Service', 'MOT', 'Warranty Work', 'Customer Request'
    ],
    parts: [
        'Engine Oil', 'Oil Filter', 'Air Filter', 'Fuel Filter', 'Pollen Filter',
        'Front Brake Pads', 'Rear Brake Pads', 'Front Brake Discs', 'Rear Brake Discs',
        'Tyres', 'Battery', 'Wiper Blades', 'Coolant', 'Brake Fluid', 'Spark Plugs',
        'Glow Plugs', 'Timing Belt', 'Cambelt Kit', 'Alternator', 'Starter Motor'
    ]
};

document.addEventListener('DOMContentLoaded', function() {
    // Load vehicles using VehicleStore (not CapeyeData)
    populateVehicleSelect();
    renderStageGrid();

    // Check for reg parameter in URL
    const urlParams = new URLSearchParams(window.location.search);
    const reg = urlParams.get('reg');
    if (reg) {
        const regEl = document.getElementById('regSearch');
        if (regEl) regEl.value = reg;
        searchByReg();
    }
});

// Populate vehicle dropdown
function populateVehicleSelect() {
    const select = document.getElementById('vehicleSelect');
    if (!select) return;
    const vehicles = VehicleStore.getAll();
    select.innerHTML = '<option value="">-- Select a vehicle --</option>';
    vehicles.forEach(vehicle => {
        select.innerHTML += `<option value="${vehicle.stockNo}">${vehicle.registration || vehicle.stockNo} - ${vehicle.make || ''} ${vehicle.model || ''}</option>`;
    });
}

// Search by registration or stock number
function searchByReg() {
    const regEl = document.getElementById('regSearch');
    if (!regEl) return;
    const query = regEl.value.trim();
    if (!query) return;

    const vehicle = VehicleStore.get(query);
    if (vehicle) {
        const select = document.getElementById('vehicleSelect');
        if (select) select.value = vehicle.stockNo;
        loadVehicleWorkflow();
    } else {
        alert('Vehicle not found: ' + query);
    }
}

// Load vehicle workflow
function loadVehicleWorkflow() {
    const select = document.getElementById('vehicleSelect');
    const stockNo = select ? select.value : null;

    if (!stockNo) {
        const info = document.getElementById('vehicleInfo');
        const empty = document.getElementById('emptyState');
        const stageForm = document.getElementById('stageFormContainer');
        if (info) info.classList.add('hidden');
        if (empty) empty.classList.remove('hidden');
        if (stageForm) stageForm.classList.add('hidden');
        return;
    }

    currentVehicle = VehicleStore.get(stockNo);
    if (!currentVehicle) return;

    // Load workflow data from storage or initialize
    const stored = localStorage.getItem(`workflow_${currentVehicle.stockNo}`);
    workflowData = stored ? JSON.parse(stored) : { currentStage: currentVehicle.workflowStage || 1, stages: {} };

    // Update UI
    updateVehicleInfo();
    renderStageGrid();

    const info = document.getElementById('vehicleInfo');
    const empty = document.getElementById('emptyState');
    if (info) info.classList.remove('hidden');
    if (empty) empty.classList.add('hidden');
}

// Update vehicle info display
function updateVehicleInfo() {
    const infoReg = document.getElementById('infoReg');
    const infoVehicle = document.getElementById('infoVehicle');
    const infoStage = document.getElementById('infoStage');
    const progressBar = document.getElementById('progressBar');
    const progressText = document.getElementById('progressText');

    if (infoReg) infoReg.textContent = currentVehicle.registration || currentVehicle.stockNo;
    if (infoVehicle) infoVehicle.textContent = `${currentVehicle.make || ''} ${currentVehicle.model || ''}`;

    const currentStageName = stages[(workflowData.currentStage || 1) - 1]?.name || 'Not Started';
    if (infoStage) infoStage.textContent = currentStageName;

    const progress = (((workflowData.currentStage || 1) - 1) / 12) * 100;
    if (progressBar) progressBar.style.width = progress + '%';
    if (progressText) progressText.textContent = Math.round(progress) + '%';
}

// Render stage grid
function renderStageGrid() {
    const grid = document.getElementById('stageGrid');
    if (!grid) return;

    const currentWfStage = workflowData.currentStage || 1;

    grid.innerHTML = stages.map(stage => {
        const isCompleted = workflowData.stages && workflowData.stages[stage.id]?.completed;
        const isCurrent = currentWfStage === stage.id;

        let borderClass = isCompleted ? 'border-green-500/50' : isCurrent ? 'border-blue-500/50' : 'border-slate-600';
        let statusIcon = isCompleted ? 'fa-check-circle text-green-400' :
                        isCurrent ? 'fa-clock text-blue-400' :
                        'fa-hourglass text-slate-500';
        let statusText = isCompleted ? 'Complete' : isCurrent ? 'In Progress' : 'Pending';
        let statusColor = isCompleted ? 'text-green-400' : isCurrent ? 'text-blue-400' : 'text-slate-500';

        return `
            <div class="workflow-stage glass-panel rounded-lg p-4 border-2 ${borderClass} cursor-pointer hover:opacity-90 transition"
                 onclick="openStage(${stage.id})">
                <div class="flex items-center justify-between mb-2">
                    <span class="text-xs font-bold text-slate-500">STAGE ${stage.id}</span>
                    <i class="fas ${stage.icon} text-${stage.color}-400"></i>
                </div>
                <h4 class="font-semibold text-white text-sm">${stage.name}</h4>
                <p class="text-xs text-slate-400 mt-1">${stage.dept}</p>
                <div class="mt-3 flex items-center text-xs ${statusColor}">
                    <i class="fas ${statusIcon} mr-1"></i> ${statusText}
                </div>
            </div>
        `;
    }).join('');
}

// Open stage form
function openStage(stageId) {
    if (!currentVehicle) {
        alert('Please select a vehicle first');
        return;
    }

    if (stageId > (workflowData.currentStage || 1) && !(workflowData.stages && workflowData.stages[stageId]?.completed)) {
        alert('Please complete previous stages first');
        return;
    }

    currentStage = stageId;
    const stage = stages[stageId - 1];

    const formTitle = document.getElementById('formTitle');
    const formSubtitle = document.getElementById('formSubtitle');
    const formContent = document.getElementById('formContent');
    const stageFormContainer = document.getElementById('stageFormContainer');

    if (formTitle) formTitle.textContent = stage.name;
    if (formSubtitle) formSubtitle.textContent = `${stage.dept} - Complete the required information`;
    if (formContent) formContent.innerHTML = generateStageForm(stageId);
    if (stageFormContainer) {
        stageFormContainer.classList.remove('hidden');
        stageFormContainer.scrollIntoView({ behavior: 'smooth' });
    }
}

// Generate stage form HTML
function generateStageForm(stageId) {
    const forms = {
        1: generateIntakeForm(),
        2: generateBodyworkForm(),
        3: generateDentPaintForm(),
        4: generateLegalForm(),
        5: generateMechanicalForm(),
        6: generateExternalForm(),
        7: generateValetForm(),
        8: generateFaultOverviewForm(),
        9: generateAdvertisingForm(),
        10: generateDeliveryForm(),
        11: generateAccountsForm(),
        12: generateManagementForm()
    };
    return forms[stageId] || `<p class="text-slate-400">Form template for Stage ${stageId}</p>`;
}

function generateIntakeForm() {
    const salesStaff = VehicleStore.getStaff('Sales').concat(VehicleStore.getStaff('Management'));
    return `
        <div class="grid grid-cols-2 gap-6">
            <div>
                <label class="block text-sm text-slate-400 mb-2">Staff Member</label>
                <select class="form-input w-full px-4 py-2 rounded-lg text-white">
                    ${salesStaff.map(s => `<option value="${s.name}">${s.name} (${s.role})</option>`).join('')}
                </select>
            </div>
            <div>
                <label class="block text-sm text-slate-400 mb-2">Intake Date</label>
                <input type="date" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${new Date().toISOString().split('T')[0]}">
            </div>
        </div>
        <div class="grid grid-cols-2 gap-6">
            <div>
                <label class="block text-sm text-slate-400 mb-2">Registration</label>
                <input type="text" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${currentVehicle?.registration || ''}">
            </div>
            <div>
                <label class="block text-sm text-slate-400 mb-2">VIN</label>
                <input type="text" class="form-input w-full px-4 py-2 rounded-lg text-white" placeholder="Enter VIN">
            </div>
        </div>
        <div class="grid grid-cols-3 gap-4">
            <div>
                <label class="block text-sm text-slate-400 mb-2">Make</label>
                <input type="text" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${currentVehicle?.make || ''}">
            </div>
            <div>
                <label class="block text-sm text-slate-400 mb-2">Model</label>
                <input type="text" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${currentVehicle?.model || ''}">
            </div>
            <div>
                <label class="block text-sm text-slate-400 mb-2">Mileage</label>
                <input type="number" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${currentVehicle?.mileage || ''}">
            </div>
        </div>
        <div>
            <label class="block text-sm text-slate-400 mb-2">Notes</label>
            <textarea class="form-input w-full px-4 py-2 rounded-lg text-white h-24" placeholder="Condition, damage, special requirements..."></textarea>
        </div>
    `;
}

function generateBodyworkForm() {
    const staff = VehicleStore.getStaff('Workshop');
    return `
        <div class="grid grid-cols-2 gap-6">
            <div>
                <label class="block text-sm text-slate-400 mb-2">Inspector</label>
                <select class="form-input w-full px-4 py-2 rounded-lg text-white">
                    ${staff.map(s => `<option>${s.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label class="block text-sm text-slate-400 mb-2">Inspection Date</label>
                <input type="date" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${new Date().toISOString().split('T')[0]}">
            </div>
        </div>
        <div class="space-y-4">
            <h4 class="font-medium text-white">Bodywork Checklist</h4>
            <div class="grid grid-cols-2 gap-4">
                ${['Dents', 'Scratches', 'Rust', 'Panel Alignment'].map(item => `
                    <div class="bg-slate-800 rounded-lg p-4">
                        <div class="flex justify-between items-center">
                            <span class="text-white">${item}</span>
                            <select class="bg-slate-700 border border-slate-600 rounded px-3 py-1 text-sm text-white">
                                <option>None</option><option>Minor</option><option>Major</option>
                            </select>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
        <div>
            <label class="block text-sm text-slate-400 mb-2">Notes</label>
            <textarea class="form-input w-full px-4 py-2 rounded-lg text-white h-24" placeholder="Detailed observations..."></textarea>
        </div>
    `;
}

function generateMechanicalForm() {
    const staff = VehicleStore.getStaff('Workshop');
    return `
        <div class="grid grid-cols-2 gap-6">
            <div>
                <label class="block text-sm text-slate-400 mb-2">Technician</label>
                <select class="form-input w-full px-4 py-2 rounded-lg text-white">
                    ${staff.map(s => `<option>${s.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label class="block text-sm text-slate-400 mb-2">Inspection Date</label>
                <input type="date" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${new Date().toISOString().split('T')[0]}">
            </div>
        </div>
        <div class="space-y-4">
            <h4 class="font-medium text-white">Fluid Levels</h4>
            <div class="grid grid-cols-2 gap-3">
                ${['Engine Oil', 'Coolant', 'Brake Fluid', 'Power Steering', 'Transmission', 'Washer Fluid'].map(fluid => `
                    <div class="flex justify-between items-center bg-slate-800 p-3 rounded-lg">
                        <span class="text-slate-300">${fluid}</span>
                        <select class="bg-slate-700 border border-slate-600 rounded px-2 py-1 text-sm text-white">
                            <option>OK</option><option>Top Up</option><option>Replace</option>
                        </select>
                    </div>
                `).join('')}
            </div>
        </div>
        <div>
            <label class="block text-sm text-slate-400 mb-2">Notes</label>
            <textarea class="form-input w-full px-4 py-2 rounded-lg text-white h-24" placeholder="Additional mechanical observations..."></textarea>
        </div>
    `;
}

function generateFaultOverviewForm() {
    const staff = VehicleStore.getStaff('Workshop');
    return `
        <div class="grid grid-cols-2 gap-6">
            <div>
                <label class="block text-sm text-slate-400 mb-2">Workshop Lead</label>
                <select class="form-input w-full px-4 py-2 rounded-lg text-white">
                    ${staff.map(s => `<option>${s.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label class="block text-sm text-slate-400 mb-2">Review Date</label>
                <input type="date" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${new Date().toISOString().split('T')[0]}">
            </div>
        </div>
        <div class="space-y-3">
            <label class="block text-sm text-slate-400">Faults Identified</label>
            <div class="grid grid-cols-3 gap-3">
                ${referenceData.faults.map(fault => `
                    <label class="flex items-center space-x-2 bg-slate-800 p-3 rounded-lg cursor-pointer hover:bg-slate-700 transition">
                        <input type="checkbox" class="rounded text-blue-500" value="${fault}">
                        <span class="text-white text-sm">${fault}</span>
                    </label>
                `).join('')}
            </div>
        </div>
        <div class="space-y-3">
            <label class="block text-sm text-slate-400">Works Required</label>
            <div class="grid grid-cols-4 gap-3">
                ${referenceData.repairs.map(repair => `
                    <label class="flex items-center space-x-2 bg-slate-800 p-3 rounded-lg cursor-pointer hover:bg-slate-700 transition">
                        <input type="checkbox" class="rounded text-blue-500" value="${repair}">
                        <span class="text-white text-sm">${repair}</span>
                    </label>
                `).join('')}
            </div>
        </div>
        <div>
            <label class="block text-sm text-slate-400 mb-2">Parts Recommended</label>
            <select multiple class="form-input w-full px-4 py-2 rounded-lg text-white h-32">
                ${referenceData.parts.map(part => `<option>${part}</option>`).join('')}
            </select>
            <p class="text-xs text-slate-500 mt-1">Hold Ctrl/Cmd to select multiple</p>
        </div>
        <div>
            <label class="block text-sm text-slate-400 mb-2">Workshop Notes</label>
            <textarea class="form-input w-full px-4 py-2 rounded-lg text-white h-24" placeholder="Summary of all work completed..."></textarea>
        </div>
    `;
}

function generateDeliveryForm() {
    const staff = VehicleStore.getStaff('Sales');
    return `
        <div class="grid grid-cols-2 gap-6">
            <div>
                <label class="block text-sm text-slate-400 mb-2">Sales Executive</label>
                <select class="form-input w-full px-4 py-2 rounded-lg text-white">
                    ${staff.map(s => `<option>${s.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label class="block text-sm text-slate-400 mb-2">Handover Date</label>
                <input type="date" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${new Date().toISOString().split('T')[0]}">
            </div>
        </div>
        <div>
            <label class="block text-sm text-slate-400 mb-2">Customer Name</label>
            <input type="text" class="form-input w-full px-4 py-2 rounded-lg text-white">
        </div>
        <div class="space-y-3">
            <label class="block text-sm text-slate-400">Documentation Checklist</label>
            <div class="space-y-2">
                ${['V5C Document Handed Over', 'Service Book Stamped', 'Spare Keys Provided', 'Features Demonstrated', 'Road Tax Arranged'].map(item => `
                    <label class="flex items-center space-x-2 bg-slate-800 p-3 rounded-lg cursor-pointer hover:bg-slate-700 transition">
                        <input type="checkbox" class="rounded text-blue-500 w-5 h-5">
                        <span class="text-white">${item}</span>
                    </label>
                `).join('')}
            </div>
        </div>
        <div>
            <label class="block text-sm text-slate-400 mb-2">Notes</label>
            <textarea class="form-input w-full px-4 py-2 rounded-lg text-white h-24" placeholder="Delivery notes..."></textarea>
        </div>
    `;
}

function generateDentPaintForm() {
    const staff = VehicleStore.getStaff('Bodyshop');
    return `
        <div class="grid grid-cols-2 gap-6">
            <div>
                <label class="block text-sm text-slate-400 mb-2">Bodyshop Specialist</label>
                <select class="form-input w-full px-4 py-2 rounded-lg text-white">
                    ${staff.map(s => `<option>${s.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label class="block text-sm text-slate-400 mb-2">Date</label>
                <input type="date" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${new Date().toISOString().split('T')[0]}">
            </div>
        </div>
        <div>
            <label class="block text-sm text-slate-400 mb-2">Work Description</label>
            <textarea class="form-input w-full px-4 py-2 rounded-lg text-white h-32" placeholder="Describe dent and paint work required/completed..."></textarea>
        </div>
        <div>
            <label class="block text-sm text-slate-400 mb-2">Cost (£)</label>
            <input type="number" class="form-input w-full px-4 py-2 rounded-lg text-white" placeholder="0.00">
        </div>
    `;
}

function generateLegalForm() {
    const staff = VehicleStore.getStaff('Accounts');
    return `
        <div class="grid grid-cols-2 gap-6">
            <div>
                <label class="block text-sm text-slate-400 mb-2">Handler</label>
                <select class="form-input w-full px-4 py-2 rounded-lg text-white">
                    ${staff.map(s => `<option>${s.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label class="block text-sm text-slate-400 mb-2">Date</label>
                <input type="date" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${new Date().toISOString().split('T')[0]}">
            </div>
        </div>
        <div class="space-y-2">
            ${['V5C Received', 'MOT Valid', 'Road Tax Paid', 'Insurance Checked', 'HPI Check Done', 'Finance Settled'].map(item => `
                <label class="flex items-center space-x-2 bg-slate-800 p-3 rounded-lg cursor-pointer hover:bg-slate-700 transition">
                    <input type="checkbox" class="rounded text-blue-500 w-5 h-5">
                    <span class="text-white">${item}</span>
                </label>
            `).join('')}
        </div>
        <div>
            <label class="block text-sm text-slate-400 mb-2">Notes</label>
            <textarea class="form-input w-full px-4 py-2 rounded-lg text-white h-24" placeholder="Legal/documentation notes..."></textarea>
        </div>
    `;
}

function generateExternalForm() {
    const staff = VehicleStore.getStaff('Workshop');
    return `
        <div class="grid grid-cols-2 gap-6">
            <div>
                <label class="block text-sm text-slate-400 mb-2">Technician</label>
                <select class="form-input w-full px-4 py-2 rounded-lg text-white">
                    ${staff.map(s => `<option>${s.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label class="block text-sm text-slate-400 mb-2">Date</label>
                <input type="date" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${new Date().toISOString().split('T')[0]}">
            </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
            ${['Lights Working', 'Indicators', 'Horn', 'Wipers', 'AC', 'Electric Windows', 'Central Locking', 'Reverse Camera'].map(item => `
                <div class="flex justify-between items-center bg-slate-800 p-3 rounded-lg">
                    <span class="text-white">${item}</span>
                    <select class="bg-slate-700 border border-slate-600 rounded px-2 py-1 text-sm text-white">
                        <option>OK</option><option>Fault</option><option>N/A</option>
                    </select>
                </div>
            `).join('')}
        </div>
        <div>
            <label class="block text-sm text-slate-400 mb-2">Notes</label>
            <textarea class="form-input w-full px-4 py-2 rounded-lg text-white h-24" placeholder="External/electrical notes..."></textarea>
        </div>
    `;
}

function generateValetForm() {
    const staff = VehicleStore.getStaff('Valeting');
    return `
        <div class="grid grid-cols-2 gap-6">
            <div>
                <label class="block text-sm text-slate-400 mb-2">Valeter</label>
                <select class="form-input w-full px-4 py-2 rounded-lg text-white">
                    ${staff.map(s => `<option>${s.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label class="block text-sm text-slate-400 mb-2">Date</label>
                <input type="date" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${new Date().toISOString().split('T')[0]}">
            </div>
        </div>
        <div class="space-y-2">
            ${['Full Interior Valet', 'Exterior Wash & Polish', 'Engine Bay Clean', 'Tyres Dressed', 'Windows Cleaned', 'Carpets Shampooed'].map(item => `
                <label class="flex items-center space-x-2 bg-slate-800 p-3 rounded-lg cursor-pointer hover:bg-slate-700 transition">
                    <input type="checkbox" class="rounded text-blue-500 w-5 h-5">
                    <span class="text-white">${item}</span>
                </label>
            `).join('')}
        </div>
        <div>
            <label class="block text-sm text-slate-400 mb-2">Notes</label>
            <textarea class="form-input w-full px-4 py-2 rounded-lg text-white h-24" placeholder="Valeting notes..."></textarea>
        </div>
    `;
}

function generateAdvertisingForm() {
    const staff = VehicleStore.getStaff('Sales');
    return `
        <div class="grid grid-cols-2 gap-6">
            <div>
                <label class="block text-sm text-slate-400 mb-2">Sales Staff</label>
                <select class="form-input w-full px-4 py-2 rounded-lg text-white">
                    ${staff.map(s => `<option>${s.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label class="block text-sm text-slate-400 mb-2">Listed Date</label>
                <input type="date" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${new Date().toISOString().split('T')[0]}">
            </div>
        </div>
        <div>
            <label class="block text-sm text-slate-400 mb-2">Asking Price (£)</label>
            <input type="number" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${currentVehicle?.retailPrice || ''}">
        </div>
        <div class="space-y-2">
            ${['Photos Taken', 'Description Written', 'Listed on ClickDealer', 'Listed on AutoTrader', 'Listed on Motors.co.uk'].map(item => `
                <label class="flex items-center space-x-2 bg-slate-800 p-3 rounded-lg cursor-pointer hover:bg-slate-700 transition">
                    <input type="checkbox" class="rounded text-blue-500 w-5 h-5">
                    <span class="text-white">${item}</span>
                </label>
            `).join('')}
        </div>
    `;
}

function generateAccountsForm() {
    const staff = VehicleStore.getStaff('Accounts');
    return `
        <div class="grid grid-cols-2 gap-6">
            <div>
                <label class="block text-sm text-slate-400 mb-2">Accounts Handler</label>
                <select class="form-input w-full px-4 py-2 rounded-lg text-white">
                    ${staff.map(s => `<option>${s.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label class="block text-sm text-slate-400 mb-2">Date</label>
                <input type="date" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${new Date().toISOString().split('T')[0]}">
            </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
            <div>
                <label class="block text-sm text-slate-400 mb-2">Sale Price (£)</label>
                <input type="number" class="form-input w-full px-4 py-2 rounded-lg text-white">
            </div>
            <div>
                <label class="block text-sm text-slate-400 mb-2">Payment Method</label>
                <select class="form-input w-full px-4 py-2 rounded-lg text-white">
                    <option>Cash</option><option>Finance</option><option>Bank Transfer</option><option>Card</option>
                </select>
            </div>
        </div>
        <div>
            <label class="block text-sm text-slate-400 mb-2">Notes</label>
            <textarea class="form-input w-full px-4 py-2 rounded-lg text-white h-24" placeholder="Accounts notes..."></textarea>
        </div>
    `;
}

function generateManagementForm() {
    const staff = VehicleStore.getStaff('Management');
    return `
        <div class="grid grid-cols-2 gap-6">
            <div>
                <label class="block text-sm text-slate-400 mb-2">Manager</label>
                <select class="form-input w-full px-4 py-2 rounded-lg text-white">
                    ${staff.map(s => `<option>${s.name}</option>`).join('')}
                </select>
            </div>
            <div>
                <label class="block text-sm text-slate-400 mb-2">Date</label>
                <input type="date" class="form-input w-full px-4 py-2 rounded-lg text-white" value="${new Date().toISOString().split('T')[0]}">
            </div>
        </div>
        <div>
            <label class="block text-sm text-slate-400 mb-2">Management Notes</label>
            <textarea class="form-input w-full px-4 py-2 rounded-lg text-white h-32" placeholder="Management sign-off and comments..."></textarea>
        </div>
        <div class="flex items-center space-x-2 bg-green-500/10 border border-green-500/20 p-4 rounded-lg">
            <input type="checkbox" id="finalApproval" class="rounded text-green-500 w-5 h-5">
            <label for="finalApproval" class="text-white font-medium">Final Management Approval - Vehicle Complete</label>
        </div>
    `;
}

// Save stage draft
function saveStageDraft() {
    const formData = collectFormData();
    if (!workflowData.stages) workflowData.stages = {};
    workflowData.stages[currentStage] = { ...workflowData.stages[currentStage], ...formData, draft: true };
    saveWorkflowData();
    alert('Draft saved successfully!');
}

// Submit stage
function submitStage() {
    const formData = collectFormData();

    if (!workflowData.stages) workflowData.stages = {};
    workflowData.stages[currentStage] = { ...formData, completed: true, completedDate: new Date().toISOString() };

    if (currentStage < 12) {
        workflowData.currentStage = currentStage + 1;
    }

    // Also update vehicle in VehicleStore
    if (currentVehicle) {
        VehicleStore.setStage(currentVehicle.stockNo, workflowData.currentStage);
    }

    saveWorkflowData();
    handleStageAutomation(currentStage);
    updateVehicleInfo();
    renderStageGrid();

    alert(`Stage ${currentStage} completed successfully!`);

    if (currentStage < 12) {
        openStage(currentStage + 1);
    } else {
        const stageFormContainer = document.getElementById('stageFormContainer');
        if (stageFormContainer) stageFormContainer.classList.add('hidden');
    }
}

function collectFormData() {
    const form = document.getElementById('formContent');
    if (!form) return {};
    const data = {};
    form.querySelectorAll('input, select, textarea').forEach(field => {
        if (field.type === 'checkbox') {
            if (!data[field.name || 'checks']) data[field.name || 'checks'] = [];
            if (field.checked) data[field.name || 'checks'].push(field.value);
        } else if (field.type === 'radio') {
            if (field.checked) data[field.name] = field.value;
        } else {
            data[field.name || field.id || 'field'] = field.value;
        }
    });
    return data;
}

function saveWorkflowData() {
    if (currentVehicle) {
        localStorage.setItem(`workflow_${currentVehicle.stockNo}`, JSON.stringify(workflowData));
    }
}

function handleStageAutomation(stageId) {
    const triggers = {
        1: () => console.log('Notify Workshop Lead: New vehicle intake'),
        7: () => console.log('Valet complete - Vehicle sent to Sales'),
        10: () => console.log('Notify Accounts: Vehicle delivered'),
        12: () => console.log('Vehicle workflow complete')
    };
    if (triggers[stageId]) triggers[stageId]();
}

// Global access
window.loadVehicleWorkflow = loadVehicleWorkflow;
window.searchByReg = searchByReg;
window.openStage = openStage;
window.saveStageDraft = saveStageDraft;
window.submitStage = submitStage;
window.populateVehicleSelect = populateVehicleSelect;
