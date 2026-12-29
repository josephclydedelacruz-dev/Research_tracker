import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAILS,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import { FIELD_LIMITS } from '../data/libraryData';

export interface ResearcherProfile {
  uid: string;
  email: string;
  displayName: string;
  institution?: string;
}

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  isBootstrappedAdmin: boolean;
  authError: string;
  profile: ResearcherProfile | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateResearcherProfile: (displayName: string, institution: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isBootstrappedAdmin, setIsBootstrappedAdmin] = useState(false);
  const [profile, setProfile] = useState<ResearcherProfile | null>(null);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setAuthError('');
      setUser(nextUser);

      if (!nextUser || !nextUser.email || !nextUser.emailVerified) {
        setIsAdmin(false);
        setIsBootstrappedAdmin(false);
        setProfile(null);
        setAuthReady(true);
        return;
      }

      const emailLower = nextUser.email.toLowerCase();
      const ownerMatch = BOOTSTRAPPED_ADMIN_EMAILS.some(
        (email) => email === emailLower
      );
      setIsBootstrappedAdmin(ownerMatch);

      if (ownerMatch) {
        setIsAdmin(true);
      } else {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
          setIsAdmin(adminSnap.exists());
        } catch {
          setIsAdmin(false);
        }
      }

      // Load or initialize researcher profile strictly for the authenticated owner
      const profilePath = `researcherProfiles/${nextUser.uid}`;
      try {
        const profSnap = await getDoc(doc(db, 'researcherProfiles', nextUser.uid));
        if (profSnap.exists()) {
          const data = profSnap.data() as ResearcherProfile;
          setProfile({
            uid: data.uid,
            email: data.email,
            displayName: data.displayName,
            institution: data.institution ?? '',
          });
        } else {
          const defaultName = (nextUser.displayName || emailLower.split('@')[0]).slice(
            0,
            FIELD_LIMITS.NAME_MAX
          );
          await setDoc(doc(db, 'researcherProfiles', nextUser.uid), {
            uid: nextUser.uid,
            email: emailLower,
            displayName: defaultName,
            institution: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile({
            uid: nextUser.uid,
            email: emailLower,
            displayName: defaultName,
            institution: '',
          });
        }
      } catch (err) {
        // Non-fatal on auth boot if rules reject unexpected state; log structured info
        console.error('Profile sync error:', err, profilePath);
      }

      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const message = err instanceof Error ? err.message : 'Sign-in could not be completed.';
      if (code === 'auth/unauthorized-domain' || /unauthorized-domain/i.test(message)) {
        setAuthError(
          `Sign-in is not yet authorized for ${window.location.hostname}. An admin must add this domain in Firebase Console under Authentication → Settings → Authorized domains.`
        );
      } else if (!/popup-closed-by-user/i.test(message)) {
        setAuthError(message);
      }
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError('');
    await signOut(auth);
  }, []);

  const updateResearcherProfile = useCallback(
    async (displayName: string, institution: string) => {
      if (!user) return;
      const safeName = displayName.trim().slice(0, FIELD_LIMITS.NAME_MAX);
      const safeInst = institution.trim().slice(0, FIELD_LIMITS.INSTITUTION_MAX);
      if (!safeName) return;

      const path = `researcherProfiles/${user.uid}`;
      try {
        await updateDoc(doc(db, 'researcherProfiles', user.uid), {
          displayName: safeName,
          institution: safeInst,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev
            ? { ...prev, displayName: safeName, institution: safeInst }
            : null
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      authReady,
      user,
      isAdmin,
      isBootstrappedAdmin,
      authError,
      profile,
      signInWithGoogle,
      signOutUser,
      updateResearcherProfile,
    }),
    [
      authError,
      authReady,
      isAdmin,
      isBootstrappedAdmin,
      profile,
      signInWithGoogle,
      signOutUser,
      updateResearcherProfile,
      user,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
