// js/main.js

import { setSession, getSession, clearSession, saveNewReport, 
         getAllReports, updateReportStatus, getPendingReports,
         setLastLocation, getLastLocation } from "./db.js";
import { firestoreDb } from "./firebase-setup.js";
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// --- DOM ELEMENTS ---
const elements = {
    loginScreen: document.getElementById('loginScreen'),
    mainScreen: document.getElementById('mainScreen'),
    loginForm: document.getElementById('login-form'),
    reportForm: document.getElementById('report-form'),
    userNameDisplay: document.getElementById('userNameDisplay'),
    logoutBtn: document.getElementById('logoutBtn'),
    reportsList: document.getElementById('reportsList'),
    pendingAlert: document.getElementById('pendingAlert'),
    pendingCountText: document.getElementById('pendingCountText'),
    syncNowBtn: document.getElementById('syncNowBtn'),
    networkStatusBadge: document.getElementById('networkStatusBadge'),
    networkStatusText: document.getElementById('networkStatusText'),
    networkStatusIcon: document.getElementById('networkStatusIcon'),
    loginError: document.getElementById('login-error-message'),
    severityRange: document.getElementById('severity'),
    severityBadge: document.getElementById('severityBadge'),
    gpsStatusText: document.getElementById('gpsStatusText'),
    submitBtn: document.getElementById('submitBtn')
};

// --- CONFIGURATION ---
const FIREBASE_COLLECTION = 'incidentReports';
const SEVERITY_LABELS = { 1: 'Critical', 2: 'High', 3: 'Medium', 4: 'Low', 5: 'Very Low' };

// --- STATE ---
let isSyncing = false;
let currentSession = null;
let lastLocation = null;

// --- GEOLOCATION FUNCTION ---

/**
 * Attempts to get live GPS location. Uses last known location on timeout or failure.
 * @param {object} fallbackLocation - The last successfully saved location object.
 * @returns {Promise<object>} - { lat, lng }
 */
async function getCurrentLocation(fallbackLocation) {
    // Timeout set to 30 seconds for better offline success (as discussed previously)
    const options = { enableHighAccuracy: true, timeout: 30000, maximumAge: 1000 };
    
    return new Promise((resolve, reject) => {
        if (navigator.geolocation) {
            elements.gpsStatusText.textContent = 'Location: Acquiring live GPS...';

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const location = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    };
                    setLastLocation(location);
                    elements.gpsStatusText.textContent = `Location: Acquired (Live)`;
                    resolve(location);
                },
                (error) => {
                    console.warn(`GPS Error (${error.code}): ${error.message}`);
                    if (fallbackLocation) {
                        elements.gpsStatusText.textContent = `Location: Offline Fallback`;
                        resolve(fallbackLocation);
                    } else {
                        reject(new Error("Cannot get live GPS, and no previous location found."));
                    }
                },
                options
            );
        } else {
            reject(new Error("Geolocation is not supported by this browser/device."));
        }
    });
}


// --- SYNCHRONIZATION LOGIC (UPDATED) ---

export async function syncReports() {
    if (!navigator.onLine || isSyncing) return;
    
    isSyncing = true;
    elements.submitBtn.disabled = true; // Disable submission while syncing
    elements.syncNowBtn.disabled = true;

    try {
        const session = await getSession();
        if (!session) return;

        const pending = await getPendingReports();
        if (pending.length === 0) return;

        console.log(`Starting sync for ${pending.length} reports.`);
        let syncedCount = 0;

        for (const report of pending) {
            try {
                // FIREBASE WRITE OPERATION
                await addDoc(collection(firestoreDb, FIREBASE_COLLECTION), {
                    incidentType: report.incidentType,
                    severity: report.severity,
                    lat: report.lat,
                    lng: report.lng,
                    timestamp: serverTimestamp(),
                    photo: report.photo || null,
                    userId: session.nic, // Using NIC as stable user ID
                    userName: session.name // Adding name for easy lookup
                });

                await updateReportStatus(report.id, "synced");
                syncedCount++;
            } catch (err) {
                console.error("Failed to sync report", report.id, err);
                if (!navigator.onLine) break; // Stop if connection dropped mid-sync
            }
        }
        
        if (syncedCount > 0) {
            Alert.alert(`Sync Success: ${syncedCount} report(s) uploaded.`);
        }
    } catch (err) {
        console.error("Sync error:", err);
    } finally {
        isSyncing = false;
        elements.submitBtn.disabled = false;
        elements.syncNowBtn.disabled = false;
        renderReportsList(); // Refresh UI after sync attempt
        updatePendingAlert();
    }
}

// Auto sync when online
window.addEventListener("online", syncReports);
// ------------------------------------------

// --- RENDERING & UI FUNCTIONS ---

function updateNetworkStatus(isOnline) {
    const badge = elements.networkStatusBadge;
    const text = elements.networkStatusText;
    const icon = elements.networkStatusIcon;

    if (isOnline) {
        badge.classList.remove('offline');
        badge.classList.add('online');
        text.textContent = 'Online';
        icon.textContent = 'cloud_done';
    } else {
        badge.classList.remove('online');
        badge.classList.add('offline');
        text.textContent = 'Offline';
        icon.textContent = 'cloud_off';
    }
}

function updatePendingAlert() {
    getPendingReports().then(pending => {
        const count = pending.length;
        if (count > 0) {
            elements.pendingCountText.textContent = `${count} report(s) pending sync.`;
            elements.pendingAlert.classList.remove('hidden');
        } else {
            elements.pendingAlert.classList.add('hidden');
        }
    });
}

function renderReportsList() {
    getAllReports().then(reports => {
        elements.reportsList.innerHTML = ''; // Clear existing list
        if (reports.length === 0) {
            elements.reportsList.innerHTML = '<p class="noReportsText">No reports saved locally yet.</p>';
            return;
        }

        reports.forEach(report => {
            const item = document.createElement('div');
            item.className = 'report-item';
            const statusClass = report.status === 'synced' ? 'synced' : 'pending';
            const statusIcon = report.status === 'synced' ? 'check_circle' : 'hourglass_bottom';
            const severityClass = `severity-${report.severity}`;
            const severityLabel = SEVERITY_LABELS[report.severity] || 'Unknown';
            
            item.innerHTML = `
                <div class="report-header">
                    <div class="report-title">
                        <span>${report.incidentType}</span>
                        <div class="severity-badge ${severityClass} report-severity">${severityLabel}</div>
                    </div>
                    <div class="report-status ${statusClass}">
                        <span class="material-icons-round">${statusIcon}</span>
                        ${report.status.toUpperCase()}
                    </div>
                </div>
                <div class="report-details">Reported by: ${report.name}</div>
                <div class="report-location">Location: ${report.lat.toFixed(4)}, ${report.lng.toFixed(4)}</div>
            `;
            elements.reportsList.appendChild(item);
        });
    });
}

function updateSeverityBadge(value) {
    const numericValue = parseInt(value);
    const label = SEVERITY_LABELS[numericValue] || 'Unknown';
    elements.severityBadge.textContent = label;
    
    // Update color class
    elements.severityBadge.className = `severity-badge severity-${numericValue}`;
}

// --- EVENT HANDLERS ---

function handleLogin(e) {
    e.preventDefault();
    const name = elements.loginForm.name.value.trim();
    const nic = elements.loginForm.nic.value.trim();

    if (!name || !nic) {
        elements.loginError.textContent = 'Please enter your Name and NIC/ID.';
        elements.loginError.classList.remove('hidden');
        return;
    }

    // Set session data
    setSession({ name, nic });
    
    // Initialize app view
    initializeAppView({ name, nic });
}

async function handleSubmitReport(e) {
    e.preventDefault();
    elements.submitBtn.disabled = true;
    elements.submitBtn.textContent = 'Getting Location...';

    const incidentType = elements.reportForm.incidentType.value.trim();
    const severity = parseInt(elements.reportForm.severity.value);

    if (!incidentType || !currentSession) {
        alert('Please fill in incident type and ensure you are logged in.');
        elements.submitBtn.disabled = false;
        elements.submitBtn.textContent = 'Submit Report';
        return;
    }

    try {
        // 1. Get Location
        const location = await getCurrentLocation(lastLocation);
        setLastLocation(location);

        // 2. Prepare report data (Photo handling would require complex File/Blob handling and Firebase Storage)
        const reportData = {
            name: currentSession.name,
            nic: currentSession.nic,
            incidentType,
            severity,
            lat: location.lat,
            lng: location.lng,
            photo: null // Simplification: photo upload logic omitted for brevity
        };

        // 3. Save locally
        await saveNewReport(reportData);
        alert('Report saved locally! Will sync when online.');
        
        // 4. Try syncing immediately
        if (navigator.onLine) {
            syncReports();
        }

        // 5. Reset form and UI
        elements.reportForm.reset();
        updateSeverityBadge(3);
        renderReportsList();
        updatePendingAlert();

    } catch (error) {
        alert('Error submitting report: ' + error.message);
    } finally {
        elements.submitBtn.disabled = false;
        elements.submitBtn.textContent = 'Submit Report';
        elements.gpsStatusText.textContent = `Location: Last known (${lastLocation ? lastLocation.lat.toFixed(4) : 'N/A'})`;
    }
}

function handleLogout() {
    if (confirm('Are you sure you want to log out? Any unsynced data will remain on this device.')) {
        clearSession();
        elements.mainScreen.classList.add('hidden');
        elements.loginScreen.classList.remove('hidden');
        elements.loginForm.reset();
        currentSession = null;
    }
}

// --- INITIALIZATION ---

async function initializeAppView(session) {
    currentSession = session;
    lastLocation = await getLastLocation();
    
    elements.userNameDisplay.textContent = `(${session.nic})`;
    elements.mainScreen.classList.remove('hidden');
    elements.loginScreen.classList.add('hidden');
    
    // Initial UI state setup
    updateNetworkStatus(navigator.onLine);
    updateSeverityBadge(elements.severityRange.value);
    elements.gpsStatusText.textContent = lastLocation 
        ? `Location: Last known (${lastLocation.lat.toFixed(4)}, ${lastLocation.lng.toFixed(4)})` 
        : `Location: No data saved.`;

    renderReportsList();
    updatePendingAlert();
    syncReports(); // Attempt sync on startup
}

async function initialize() {
    const session = await getSession();
    if (session) {
        initializeAppView(session);
    }
}

// --- BINDINGS ---
document.addEventListener('DOMContentLoaded', initialize);
elements.loginForm.addEventListener('submit', handleLogin);
elements.reportForm.addEventListener('submit', handleSubmitReport);
elements.logoutBtn.addEventListener('click', handleLogout);
elements.syncNowBtn.addEventListener('click', syncReports);
elements.severityRange.addEventListener('input', (e) => updateSeverityBadge(e.target.value));

window.addEventListener("online", () => updateNetworkStatus(true));
window.addEventListener("offline", () => updateNetworkStatus(false));