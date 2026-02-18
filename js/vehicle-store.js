/**
 * CAPEYE Vehicle Store Module
 * Central vehicle data management using localStorage
 * Used by workflow stages, search, and operations pages
 */

const VehicleStore = {
    STORAGE_KEY: 'capeye_vehicles',
    WORKFLOW_KEY_PREFIX: 'capeye_workflow_stage_',

    STAGES: {
        1: { name: 'Vehicle Intake', dept: 'Sales' },
        2: { name: 'Bodywork', dept: 'Bodyshop' },
        3: { name: 'Paint Repairs', dept: 'Bodyshop' },
        4: { name: 'Legal & Docs', dept: 'Accounts' },
        5: { name: 'Mechanical', dept: 'Workshop' },
        6: { name: 'External', dept: 'Workshop' },
        7: { name: 'Valeting', dept: 'Valeting' },
        8: { name: 'Fault Overview', dept: 'Workshop' },
        9: { name: 'Advertising', dept: 'Sales' },
        10: { name: 'Delivery', dept: 'Sales' },
        11: { name: 'Accounts', dept: 'Accounts' },
        12: { name: 'Management', dept: 'Management' }
    },

    getAll() {
        try {
            return JSON.parse(localStorage.getItem(this.STORAGE_KEY) || '[]');
        } catch (e) {
            console.error('VehicleStore.getAll error:', e);
            return [];
        }
    },

    saveAll(vehicles) {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(vehicles));
        } catch (e) {
            console.error('VehicleStore.saveAll error:', e);
        }
    },

    get(query) {
        if (!query) return null;
        const q = query.toString().toUpperCase().trim();
        const vehicles = this.getAll();
        return vehicles.find(v =>
            (v.stockNo && v.stockNo.toString().toUpperCase() === q) ||
            (v.registration && v.registration.toUpperCase().replace(/\s/g, '') === q.replace(/\s/g, ''))
        ) || null;
    },

    getByStage(stageId) {
        return this.getAll().filter(v => v.workflowStage === stageId);
    },

    search(query) {
        if (!query || query.length < 2) return [];
        const q = query.toLowerCase();
        return this.getAll().filter(v =>
            (v.stockNo && v.stockNo.toLowerCase().includes(q)) ||
            (v.registration && v.registration.toLowerCase().includes(q)) ||
            (v.make && v.make.toLowerCase().includes(q)) ||
            (v.model && v.model.toLowerCase().includes(q))
        );
    },

    add(vehicleData) {
        try {
            const vehicles = this.getAll();
            if (!vehicleData.stockNo) {
                const maxNum = vehicles.reduce((max, v) => {
                    const num = parseInt((v.stockNo || '').replace(/\D/g, '')) || 0;
                    return Math.max(max, num);
                }, 1000);
                vehicleData.stockNo = 'AC' + (maxNum + 1);
            }
            const existing = this.get(vehicleData.stockNo);
            if (existing) {
                return { success: false, error: 'Vehicle with this stock number already exists' };
            }
            const vehicle = {
                ...vehicleData,
                workflowStage: vehicleData.workflowStage || 1,
                dateInStock: vehicleData.dateInStock || new Date().toISOString().split('T')[0],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            vehicles.push(vehicle);
            this.saveAll(vehicles);
            return { success: true, vehicle };
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    update(stockNo, updates) {
        try {
            const vehicles = this.getAll();
            const idx = vehicles.findIndex(v =>
                v.stockNo && v.stockNo.toString().toUpperCase() === stockNo.toString().toUpperCase()
            );
            if (idx === -1) {
                return { success: false, error: 'Vehicle not found: ' + stockNo };
            }
            vehicles[idx] = {
                ...vehicles[idx],
                ...updates,
                stockNo: vehicles[idx].stockNo,
                updatedAt: new Date().toISOString()
            };
            this.saveAll(vehicles);
            return { success: true, vehicle: vehicles[idx] };
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    advance(stockNo, stageData = {}) {
        try {
            const vehicles = this.getAll();
            const idx = vehicles.findIndex(v =>
                v.stockNo && v.stockNo.toString().toUpperCase() === stockNo.toString().toUpperCase()
            );
            if (idx === -1) {
                return { success: false, error: 'Vehicle not found: ' + stockNo };
            }
            const vehicle = vehicles[idx];
            const currentStage = vehicle.workflowStage || 1;
            const nextStage = currentStage + 1;
            const stageRecord = {
                completedAt: new Date().toISOString(),
                timestamp: new Date().toISOString(),
                data: stageData,
                completedBy: stageData.staff || stageData.assignedTo || 'Unknown'
            };
            localStorage.setItem(
                `${this.WORKFLOW_KEY_PREFIX}${currentStage}_${vehicle.stockNo}`,
                JSON.stringify(stageRecord)
            );
            vehicles[idx] = {
                ...vehicle,
                workflowStage: nextStage,
                updatedAt: new Date().toISOString()
            };
            this.saveAll(vehicles);
            return { success: true, vehicle: vehicles[idx] };
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    setStage(stockNo, stageId) {
        return this.update(stockNo, { workflowStage: stageId });
    },

    getStageData(stockNo, stageId) {
        try {
            const key = `${this.WORKFLOW_KEY_PREFIX}${stageId}_${stockNo}`;
            return JSON.parse(localStorage.getItem(key) || '{}');
        } catch (e) {
            return {};
        }
    },

    getStaff(department) {
        if (typeof STAFF_DATA !== 'undefined') {
            const deptKey = department.toLowerCase();
            return STAFF_DATA.staffByDepartment[deptKey] || [];
        }
        const fallback = {
            'Sales': [
                { id: 'ibrahim', name: 'Ibrahim Ata', role: 'Sales Manager' },
                { id: 'keith', name: 'Keith Hardy', role: 'General Manager' }
            ],
            'Workshop': [
                { id: 'ali', name: 'Ali Amood', role: 'Workshop Lead' },
                { id: 'morteza', name: 'Morteza Rahamian', role: 'Technician' },
                { id: 'marcin', name: 'Marcin Kiljan', role: 'Technician' },
                { id: 'sia', name: 'Sia Vajihi', role: 'Technician' },
                { id: 'iman', name: 'Iman Zarien', role: 'Technician' }
            ],
            'Bodyshop': [
                { id: 'stash', name: 'Stash', role: 'Bodyshop Specialist' }
            ],
            'Valeting': [
                { id: 'marcin_v', name: 'Marcin Kiljan', role: 'Valeting Specialist' }
            ],
            'Accounts': [
                { id: 'keith_a', name: 'Keith Hardy', role: 'General Manager' }
            ],
            'Management': [
                { id: 'ajay', name: 'Ajay Kawa', role: 'Business Transition Officer' },
                { id: 'keith_m', name: 'Keith Hardy', role: 'General Manager' },
                { id: 'ali_m', name: 'Ali Amood', role: 'Workshop Lead' }
            ]
        };
        return fallback[department] || [];
    },

    importFromCSV(parsedVehicles, merge = true) {
        let added = 0, updated = 0, skipped = 0;
        parsedVehicles.forEach(v => {
            if (!v.stockNo && !v.registration) { skipped++; return; }
            const existing = v.stockNo ? this.get(v.stockNo) : this.get(v.registration);
            if (existing) {
                this.update(existing.stockNo, v);
                updated++;
            } else {
                const result = this.add({ ...v, workflowStage: 1 });
                if (result.success) added++;
                else skipped++;
            }
        });
        return { added, updated, skipped };
    },

    delete(stockNo) {
        try {
            const vehicles = this.getAll().filter(v =>
                v.stockNo && v.stockNo.toString().toUpperCase() !== stockNo.toString().toUpperCase()
            );
            this.saveAll(vehicles);
            return true;
        } catch (e) {
            return false;
        }
    },

    getKPIs() {
        const vehicles = this.getAll();
        const now = new Date();
        const thisMonth = now.getMonth();
        const thisYear = now.getFullYear();
        return {
            total: vehicles.length,
            inStock: vehicles.filter(v => v.status === 'In Stock').length,
            inProgress: vehicles.filter(v => v.workflowStage && v.workflowStage < 9).length,
            readyForSale: vehicles.filter(v => v.workflowStage >= 9 && v.status !== 'Sold').length,
            sold: vehicles.filter(v => v.status === 'Sold').length,
            soldThisMonth: vehicles.filter(v => {
                if (!v.saleDate) return false;
                const d = new Date(v.saleDate);
                return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
            }).length,
            totalStockValue: vehicles.reduce((sum, v) => sum + (parseFloat(v.costPrice) || 0), 0),
            totalRetailValue: vehicles.reduce((sum, v) => sum + (parseFloat(v.retailPrice) || 0), 0)
        };
    }
};

window.VehicleStore = VehicleStore;
