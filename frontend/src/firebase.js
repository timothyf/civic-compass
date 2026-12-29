import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getFirestore,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import firebaseConfig from './firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

export function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid ?? null,
      email: u?.email ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId ?? null,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getStandaloneUrl() {
  const url = new URL(window.location.href);
  if (url.hostname === '127.0.0.1') {
    url.hostname = 'localhost';
  }
  return url.toString();
}

export async function signInWithGoogle() {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return { redirected: true };
  }

  try {
    const result = await signInWithPopup(auth, new GoogleAuthProvider());
    return { user: result.user };
  } catch (err) {
    const code = err?.code || '';
    const needsExternalBrowser =
      window.self !== window.top ||
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain';
    return {
      error: err instanceof Error ? err.message : String(err),
      code,
      needsExternalBrowser,
      standaloneUrl: standaloneUrl.toString(),
    };
  }
}

export async function signOutUser() {
  await signOut(auth);
}

export function subscribeUserData(onProfile, onAssessments) {
  let unsubProfile = null;
  let unsubAssessments = null;

  const cleanup = () => {
    if (unsubProfile) unsubProfile();
    if (unsubAssessments) unsubAssessments();
    unsubProfile = null;
    unsubAssessments = null;
  };

  const unsubAuth = onAuthStateChanged(auth, (user) => {
    cleanup();
    if (!user) {
      onProfile(null);
      onAssessments([]);
      return;
    }

    unsubProfile = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          onProfile({ id: snap.id, ...snap.data() });
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${user.uid}`)
    );

    const assessmentsQuery = query(
      collection(db, 'assessments'),
      where('ownerId', '==', user.uid)
    );
    unsubAssessments = onSnapshot(
      assessmentsQuery,
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) =>
            String(b.completed_at || '').localeCompare(String(a.completed_at || ''))
          );
        onAssessments(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'assessments')
    );
  });

  return () => {
    cleanup();
    unsubAuth();
  };
}
