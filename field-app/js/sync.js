// js/sync.js
import { db, getPendingReports, updateReportStatus, getSession } from "./db.js";
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { db as firestoreDb } from "./firebase-setup.js";

let isSyncing = false;

export async function syncReports() {
  if (!navigator.onLine || isSyncing) return;
  isSyncing = true;

  try {
    const session = await getSession();
    if (!session) return;

    const pending = await getPendingReports();
    if (pending.length === 0) return;

    for (const report of pending) {
      try {
        await addDoc(collection(firestoreDb, "incidentReports"), {
          incidentType: report.incidentType,
          severity: report.severity,
          lat: report.lat,
          lng: report.lng,
          timestamp: serverTimestamp(),
          photo: report.photo || null,
          userId: session.userId
        });
        await updateReportStatus(report.id, "synced");
        console.log("✅ Synced report", report.id);
      } catch (err) {
        console.warn("Failed to sync report", report.id, err);
      }
    }
  } catch (err) {
    console.error("Sync error:", err);
  } finally {
    isSyncing = false;
  }
}

// Auto sync when online
window.addEventListener("online", syncReports);
