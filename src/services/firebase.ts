import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from 'firebase/firestore';

const env = import.meta.env;

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyDmSdlXQOelaemtPh8VnZCy8c9bJb04UcY',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'casa-mia-1998.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'casa-mia-1998',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'casa-mia-1998.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '11365290303',
  appId: env.VITE_FIREBASE_APP_ID || '1:11365290303:web:f94a800162b7d9ce7ac38a',
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || 'G-F2NGVBBSC1'
};

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const db = initializeFirestore(firebaseApp, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
});
