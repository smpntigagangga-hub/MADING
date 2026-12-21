import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import type { UserProfile } from '@/src/types/auth';
import { auth, testFirestoreConnection } from '@/src/services/firebase';
import { checkIsInAdminsCollection, getUserProfile } from '@/src/services/userService';
import { extractFriendlyFirestoreMessage } from '@/src/services/firestoreError';
import { TRUSTED_OWNER_EMAIL } from '@/src/utils/roleHelpers';

export interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  isTrustedAdmin: boolean;
  authReady: boolean;
  profileLoading: boolean;
  profileError: string | null;
  firestoreReachable: boolean | null;
  refreshProfile: (targetUser?: User | null) => Promise<UserProfile | null>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isTrustedAdmin, setIsTrustedAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [firestoreReachable, setFirestoreReachable] = useState<boolean | null>(null);

  // Validasi koneksi awal ke server Firestore
  useEffect(() => {
    let active = true;
    testFirestoreConnection().then((ok) => {
      if (active) setFirestoreReachable(ok);
    });
    return () => {
      active = false;
    };
  }, []);

  const loadAccountState = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setIsTrustedAdmin(false);
      setProfileError(null);
      setProfileLoading(false);
      return null;
    }

    setProfileLoading(true);
    setProfileError(null);

    try {
      const [loadedProfile, inAdminsDoc] = await Promise.all([
        getUserProfile(firebaseUser.uid),
        checkIsInAdminsCollection(firebaseUser.uid),
      ]);

      const verifiedOwner =
        firebaseUser.emailVerified &&
        firebaseUser.email?.toLowerCase() === TRUSTED_OWNER_EMAIL.toLowerCase();

      setProfile(loadedProfile);
      setIsTrustedAdmin(inAdminsDoc || verifiedOwner);
      return loadedProfile;
    } catch (error) {
      setProfileError(extractFriendlyFirestoreMessage(error));
      setProfile(null);
      const verifiedOwner =
        firebaseUser.emailVerified &&
        firebaseUser.email?.toLowerCase() === TRUSTED_OWNER_EMAIL.toLowerCase();
      setIsTrustedAdmin(verifiedOwner);
      return null;
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      await loadAccountState(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadAccountState]);

  const refreshProfile = useCallback(
    async (targetUser?: User | null) => {
      const activeUser = targetUser !== undefined ? targetUser : auth.currentUser;
      setUser(activeUser);
      return loadAccountState(activeUser);
    },
    [loadAccountState]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      isTrustedAdmin,
      authReady,
      profileLoading,
      profileError,
      firestoreReachable,
      refreshProfile,
    }),
    [
      user,
      profile,
      isTrustedAdmin,
      authReady,
      profileLoading,
      profileError,
      firestoreReachable,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
