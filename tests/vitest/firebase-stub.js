// tests/vitest/firebase-stub.js — Offline Vitest test-only stub for Firebase CDN ESM imports
const apps = [];

export function initializeApp(config) {
  const app = { name: '[DEFAULT]', options: config };
  apps.push(app);
  return app;
}
export function getApps() { return apps; }
export function getApp() { return apps[0] || initializeApp({}); }

export function getAuth() { return { currentUser: null }; }
export class GoogleAuthProvider {
  setCustomParameters() {}
}
export async function signInWithPopup() { return { user: null }; }
export async function signOut() {}
export function onAuthStateChanged(_auth, _cb) { return () => {}; }
export async function getRedirectResult() { return null; }
export async function sendSignInLinkToEmail() {}
export function isSignInWithEmailLink() { return false; }
export async function signInWithEmailLink() { return { user: null }; }

export function getFirestore() { return {}; }
export function collection(_db, name) { return { path: name }; }
export function doc(_db, ...paths) { return { path: paths.join('/'), id: paths[paths.length - 1] }; }
export async function getDoc() { return { exists: () => false, data: () => ({}) }; }
export async function getDocs() { return { docs: [], forEach: () => {} }; }
export async function setDoc() {}
export async function updateDoc() {}
export async function deleteDoc() {}
export function query(ref) { return ref; }
export function where() { return {}; }
export function limit() { return {}; }
export function writeBatch() { return { set() {}, commit: async () => {} }; }
export function onSnapshotsInSync() { return () => {}; }
