import { initializeApp } from 'firebase/app';
import {
  FacebookAuthProvider,
  GoogleAuthProvider,
  OAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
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

function formatAuthError(err, providerLabel = 'Sign-in') {
  const code = err?.code || '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return `${providerLabel} is not enabled yet for this app. Please use Google Sign-In or ask the administrator to enable ${providerLabel}.`;
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method (such as Google). Sign in with your original method instead.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Allow popups or open Civic Compass in a standalone browser tab.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window is already open.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for sign-in.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Sign In instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Double-check your credentials or reset your password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    default:
      return err instanceof Error ? err.message : String(err);
  }
}

async function signInWithOAuthPopup(provider, providerLabel) {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return { redirected: true };
  }

  try {
    const result = await signInWithPopup(auth, provider);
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
      error: formatAuthError(err, providerLabel),
      code,
      needsExternalBrowser: code !== 'auth/operation-not-allowed' && needsExternalBrowser,
      standaloneUrl: standaloneUrl.toString(),
    };
  }
}

export async function signInWithGoogle() {
  return signInWithOAuthPopup(new GoogleAuthProvider(), 'Google Sign-In');
}

export async function signInWithFacebook() {
  const provider = new FacebookAuthProvider();
  provider.addScope('email');
  provider.addScope('public_profile');
  return signInWithOAuthPopup(provider, 'Facebook Login');
}

export async function signInWithApple() {
  const provider = new OAuthProvider('apple.com');
  provider.addScope('email');
  provider.addScope('name');
  return signInWithOAuthPopup(provider, 'Sign in with Apple');
}

export async function signInWithEmail(email, password) {
  try {
    const result = await signInWithEmailAndPassword(
      auth,
      String(email || '').trim(),
      String(password || '')
    );
    return { user: result.user };
  } catch (err) {
    return {
      error: formatAuthError(err, 'Email & Password'),
      code: err?.code || '',
    };
  }
}

export async function createAccountWithEmail({ displayName, email, password }) {
  try {
    const cleanEmail = String(email || '').trim();
    const cleanName = String(displayName || '').trim().slice(0, 80);
    const result = await createUserWithEmailAndPassword(
      auth,
      cleanEmail,
      String(password || '')
    );
    if (cleanName) {
      await updateProfile(result.user, { displayName: cleanName });
      await result.user.getIdToken(true);
    }
    sendEmailVerification(result.user).catch(() => {});
    return { user: result.user, created: true };
  } catch (err) {
    return {
      error: formatAuthError(err, 'Email & Password'),
      code: err?.code || '',
    };
  }
}

export async function resetPasswordByEmail(email) {
  try {
    await sendPasswordResetEmail(auth, String(email || '').trim());
    return { sent: true };
  } catch (err) {
    return {
      error: formatAuthError(err, 'Password Reset'),
      code: err?.code || '',
    };
  }
}

export async function signOutUser() {
  await signOut(auth);
}

export function subscribeUserData(
  onProfile,
  onAssessments,
  onFriendshipsChanged,
  onFriendGroupsChanged
) {
  let unsubProfile = null;
  let unsubAssessments = null;
  let unsubFriendships = null;
  let unsubGroups = null;

  const cleanup = () => {
    if (unsubProfile) unsubProfile();
    if (unsubAssessments) unsubAssessments();
    if (unsubFriendships) unsubFriendships();
    if (unsubGroups) unsubGroups();
    unsubProfile = null;
    unsubAssessments = null;
    unsubFriendships = null;
    unsubGroups = null;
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

    if (onFriendshipsChanged) {
      let initialFriendships = true;
      const friendshipsQuery = query(
        collection(db, 'friendships'),
        where('userIds', 'array-contains', user.uid)
      );
      unsubFriendships = onSnapshot(
        friendshipsQuery,
        (snap) => {
          const isInitial = initialFriendships;
          initialFriendships = false;
          const added = isInitial
            ? []
            : snap
                .docChanges()
                .filter((c) => c.type === 'added')
                .map((c) => ({ id: c.doc.id, ...c.doc.data() }));
          onFriendshipsChanged({
            isInitial,
            added,
            count: snap.size,
          });
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'friendships')
      );
    }

    if (onFriendGroupsChanged) {
      let initialGroups = true;
      const groupsQuery = query(
        collection(db, 'friend_groups'),
        where('memberIds', 'array-contains', user.uid)
      );
      unsubGroups = onSnapshot(
        groupsQuery,
        (snap) => {
          const isInitial = initialGroups;
          initialGroups = false;
          const modified = isInitial
            ? []
            : snap
                .docChanges()
                .filter((c) => c.type === 'modified')
                .map((c) => ({ id: c.doc.id, ...c.doc.data() }));
          onFriendGroupsChanged({
            isInitial,
            modified,
            count: snap.size,
          });
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'friend_groups')
      );
    }
  });

  return () => {
    cleanup();
    unsubAuth();
  };
}
