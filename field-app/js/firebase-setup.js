/*/ js/firebase-setup.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { initializeFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyATIokHus5TD6quI3N2GZverxPbHJJ_JNY",
  authDomain: "project-aegis-41f81.firebaseapp.com",
  projectId: "project-aegis-41f81",
  storageBucket: "project-aegis-41f81.firebasestorage.app",
  messagingSenderId: "32480300982",
  appId: "1:32480300982:web:8627fc764d0493f22abb17",
  measurementId: "G-6RYR5D0GFC"
};

const app = initializeApp(firebaseConfig);
const db = initializeFirestore(app, { localCache: true });
console.log("🔥 Firebase initialized");

export { db };*/
// js/firebase-setup.js

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Your Firebase Configuration (FILL THIS IN!)
const firebaseConfig = {
    apiKey: "AIzaSyATIokHus5TD6quI3N2GZverxPbHJJ_JNY", // Your API Key
    projectId: "project-aegis-41f81",                // Your Project ID
    // Add other fields as necessary (authDomain, storageBucket, etc.)
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore and export it
export const firestoreDb = getFirestore(app);

// Export the app instance if needed elsewhere
export const firebaseApp = app;