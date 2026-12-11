import { initializeApp, getApps } from "firebase/app";
import { getAuth, signInAnonymously, type User } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyB2cakCcL_jpyy2u5eG_fLXeW95zJ2PkpA",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "saravda-website.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "saravda-website",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "saravda-website.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "145419407220",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:145419407220:web:2e1e399cb70b1c6d0da621",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-XR2LECN1D5"
};

// Initialize Firebase (primary app for Admin & server routes)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const auth = getAuth(app);
const db = getFirestore(app);

// Isolated Firebase app for public unauthenticated visitors so anonymous reads
// never collide with or overwrite an Admin session in the browser.
const publicApp =
  getApps().find((existing) => existing.name === "publicReader") ||
  initializeApp(firebaseConfig, "publicReader");
const publicAuth = getAuth(publicApp);
const publicDb = getFirestore(publicApp);

let authPromise: Promise<User | null> | null = null;
let publicAuthPromise: Promise<User | null> | null = null;

export async function ensureAuth() {
  if (auth.currentUser) return auth.currentUser;
  if (!authPromise) {
    authPromise = signInAnonymously(auth)
      .then((cred) => cred.user)
      .catch((err) => {
        authPromise = null;
        console.warn("Firebase anonymous auth fallback note:", err?.message || err);
        return null;
      });
  }
  return authPromise;
}

/**
 * Authenticates the isolated public reader session anonymously for client-side
 * Firestore reads/feedback writes without affecting Admin auth state.
 */
export async function ensurePublicAuth() {
  if (publicAuth.currentUser) return publicAuth.currentUser;
  if (!publicAuthPromise) {
    publicAuthPromise = signInAnonymously(publicAuth)
      .then((cred) => cred.user)
      .catch((err) => {
        publicAuthPromise = null;
        console.warn("Firebase public anonymous auth note:", err?.message || err);
        return null;
      });
  }
  return publicAuthPromise;
}

export { auth, db, app, publicAuth, publicDb, publicApp };
