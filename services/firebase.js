import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, off } from 'firebase/database';

// PLACEHOLDER: [Firebase project configuration — inject before production build]
const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  databaseURL: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

let app = null;
let database = null;

const getFirebaseApp = () => {
  if (!app) {
    app = initializeApp(firebaseConfig);
    database = getDatabase(app);
  }
  return { app, database };
};

// Firebase database paths
export const DB_PATHS = {
  PH: '/sensors/ph',
  TDS: '/sensors/tds',
  FLOAT: '/sensors/float',
  TEMPERATURE: '/sensors/temperature',
  PUMP1: '/pumps/pump1',
  PUMP2: '/pumps/pump2',
  PUMP3: '/pumps/pump3',
  EVENTS: '/events',
  SENSOR_STATUS: '/sensor_status',
  LAST_UPDATED: '/last_updated',
};

/**
 * Subscribe to a Firebase Realtime Database path.
 * Returns an unsubscribe function.
 */
export const subscribeToPath = (path, callback) => {
  try {
    const { database: db } = getFirebaseApp();
    if (!firebaseConfig.databaseURL) {
      // Firebase not configured — return null data immediately
      callback(null);
      return () => {};
    }
    const dbRef = ref(db, path);
    onValue(dbRef, (snapshot) => {
      callback(snapshot.exists() ? snapshot.val() : null);
    });
    return () => off(dbRef);
  } catch (err) {
    console.warn('[Firebase] subscribeToPath error:', err.message);
    callback(null);
    return () => {};
  }
};

/**
 * Subscribe to multiple paths at once.
 * callbackMap: { key: (value) => void }
 * pathMap: { key: '/path' }
 * Returns a single unsubscribe function.
 */
export const subscribeToMultiplePaths = (pathMap, callbackMap) => {
  const unsubscribers = Object.keys(pathMap).map((key) =>
    subscribeToPath(pathMap[key], callbackMap[key])
  );
  return () => unsubscribers.forEach((fn) => fn());
};

// TODO: [Firebase Auth] — scaffold for future sign-in
// export const signInWithEmail = async (email, password) => { ... };
// export const signOut = async () => { ... };
