import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// TODO: Replace with your Firebase config from Firebase Console
// Get this from: Firebase Console > Project Settings > Your Apps > Web App
const firebaseConfig = {
  apiKey: "AIzaSyAHnSRqIWIH3Z4dvVf8hVwgLpc1Ga6yEc0",
  authDomain: "fblawebsitedesign2026-95e2b.firebaseapp.com",
  projectId: "fblawebsitedesign2026-95e2b",
  storageBucket: "fblawebsitedesign2026-95e2b.firebasestorage.app",
  messagingSenderId: "1019893246661",
  appId: "1:1019893246661:web:df900a0d397e8c80b39eac"
};
// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;