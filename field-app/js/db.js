// js/db.js
// Abstraction for Local Persistence (IndexedDB/Local Storage)
// js/db.js
// Abstraction for Local Persistence (IndexedDB/Local Storage)

const REPORTS_KEY = 'incidentReports';
const SESSION_KEY = 'userSession';
const LAST_LOCATION_KEY = 'lastLocation';

// --- Session Management (Unchanged) ---
export async function setSession(user) { /* ... */ }
export async function getSession() { /* ... */ }
export async function clearSession() { /* ... */ }

// --- Report Management (Unchanged - Core logic relies on stringify/parse) ---
function getReports() {
    const reportsJson = localStorage.getItem(REPORTS_KEY);
    return reportsJson ? JSON.parse(reportsJson) : [];
}

function saveReports(reports) {
    localStorage.setItem(REPORTS_KEY, JSON.stringify(reports));
}

export async function getPendingReports() {
    const reports = getReports();
    return reports.filter(r => r.status === 'pending');
}

export async function saveNewReport(reportData) {
    const reports = getReports();
    const newReport = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        status: 'pending', // Reports start as pending
        ...reportData
    };
    reports.push(newReport);
    saveReports(reports); // <--- Synchronous call to localStorage, but wrapper is async
    return newReport;
}
// ... (other report and location functions)





export async function updateReportStatus(id, status) {
    const reports = getReports();
    const index = reports.findIndex(r => r.id === id);
    if (index !== -1) {
        reports[index].status = status;
        saveReports(reports);
    }
}

export async function getAllReports() {
    return getReports().reverse(); // Show newest first
}

// --- Location Management ---

export async function setLastLocation(location) {
    localStorage.setItem(LAST_LOCATION_KEY, JSON.stringify(location));
}

export async function getLastLocation() {
    const location = localStorage.getItem(LAST_LOCATION_KEY);
    return location ? JSON.parse(location) : null;
}