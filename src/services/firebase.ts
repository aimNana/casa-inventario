import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyDmSdlXQOelaemtPh8VnZCy8c9bJb04UcY',
  authDomain: 'casa-mia-1998.firebaseapp.com',
  projectId: 'casa-mia-1998',
  storageBucket: 'casa-mia-1998.firebasestorage.app',
  messagingSenderId: '11365290303',
  appId: '1:11365290303:web:f94a800162b7d9ce7ac38a',
  measurementId: 'G-F2NGVBBSC1'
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
