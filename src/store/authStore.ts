import { useEffect, useState } from 'react';
// @ts-ignore
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from '../config/firebase';
import { supabase } from '../config/supabase';
import { UserProfile } from '../types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

type AuthProvider = 'firebase' | 'supabase' | null;

interface AuthState {
  user: UserProfile | null;
  loading: boolean;
  authProvider: AuthProvider;
}

let state: AuthState = {
  user: null,
  loading: true,
  authProvider: null,
};

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((fn) => fn());
}

function set(next: Partial<AuthState>) {
  state = { ...state, ...next };
  emit();
}

function firebaseUserToProfile(firebaseUser: User, role: UserProfile['role']): UserProfile {
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email!,
    displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
    photoURL: firebaseUser.photoURL || undefined,
    role,
  };
}

// Fetch role from Supabase profiles table via edge function
async function fetchRoleWithToken(token: string): Promise<UserProfile['role']> {
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/get-role`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({}),
    });
    if (!response.ok) return 'user';
    const data = await response.json();
    return data.role === 'admin' ? 'admin' : 'user';
  } catch {
    return 'user';
  }
}

async function fetchRoleFirebase(firebaseUser: User): Promise<UserProfile['role']> {
  const token = await firebaseUser.getIdToken();
  return fetchRoleWithToken(token);
}

// Initialize Firebase auth listener once
let firebaseInitialized = false;
function initFirebaseAuth() {
  if (firebaseInitialized) return;
  firebaseInitialized = true;

  onAuthStateChanged(auth, (firebaseUser: User | null) => {
    // Skip if Supabase auth is active — don't let Firebase override it
    if (state.authProvider === 'supabase' && state.user) return;

    if (firebaseUser && firebaseUser.email) {
      set({
        user: firebaseUserToProfile(firebaseUser, 'user'),
        loading: true,
        authProvider: 'firebase',
      });
      fetchRoleFirebase(firebaseUser).then((role) => {
        if (state.user?.uid === firebaseUser.uid && state.authProvider === 'firebase') {
          set({ user: { ...state.user!, role }, loading: false });
        }
      });
    } else if (state.authProvider !== 'supabase') {
      set({ user: null, loading: false, authProvider: null });
    }
  });
}

// Initialize Supabase auth listener once
let supabaseInitialized = false;
function initSupabaseAuth() {
  if (supabaseInitialized) return;
  supabaseInitialized = true;

  supabase.auth.onAuthStateChange(async (event, session) => {
    // Skip if Firebase auth is active — don't let Supabase override it
    if (state.authProvider === 'firebase' && state.user) return;

    if ((event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.user) {
      const sbUser = session.user;
      const email = sbUser.email || '';
      const displayName = sbUser.user_metadata?.display_name || sbUser.user_metadata?.full_name || email.split('@')[0] || 'User';

      set({
        user: {
          uid: sbUser.id,
          email,
          displayName,
          photoURL: sbUser.user_metadata?.avatar_url || undefined,
          role: 'user',
        },
        loading: true,
        authProvider: 'supabase',
      });

      // Fetch role using Supabase access token
      const role = await fetchRoleWithToken(session.access_token);
      if (state.user?.uid === sbUser.id && state.authProvider === 'supabase') {
        set({ user: { ...state.user!, role }, loading: false });
      }
    } else if (event === 'SIGNED_OUT' && state.authProvider === 'supabase') {
      set({ user: null, loading: false, authProvider: null });
    }
  });
}

export const authStore = {
  get: () => state,
  subscribe: (fn: () => void) => {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  initSession: () => {
    initFirebaseAuth();
    initSupabaseAuth();
  },

  // Google Sign-In via Firebase
  login: async () => {
    await signInWithPopup(auth, googleProvider);
  },

  // Email/Password Sign Up via Supabase
  signUpWithEmail: async (email: string, password: string, displayName?: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          display_name: displayName || email.split('@')[0],
        },
        // Always return users to the deployed site after email confirmation.
        // This also avoids falling back to Supabase's localhost Site URL.
        emailRedirectTo: `${window.location.origin}/`,
      },
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Sign up failed. Please try again.');

    // If email confirmation is disabled, user will be auto-signed in.
    // If enabled, onAuthStateChange will NOT fire until they confirm.
    // Handle the case where the session exists immediately.
    if (data.session) {
      const sbUser = data.user;
      set({
        user: {
          uid: sbUser.id,
          email: sbUser.email || email,
          displayName: displayName || email.split('@')[0],
          photoURL: undefined,
          role: 'user',
        },
        loading: true,
        authProvider: 'supabase',
      });

      const role = await fetchRoleWithToken(data.session.access_token);
      if (state.user?.uid === sbUser.id) {
        set({ user: { ...state.user!, role }, loading: false });
      }
    }

    return data;
  },

  // Email/Password Sign In via Supabase
  loginWithEmail: async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw new Error(error.message);
    if (!data.user || !data.session) throw new Error('Sign in failed. Please try again.');

    const sbUser = data.user;
    const displayName = sbUser.user_metadata?.display_name || sbUser.user_metadata?.full_name || email.split('@')[0] || 'User';

    set({
      user: {
        uid: sbUser.id,
        email: sbUser.email || email,
        displayName,
        photoURL: sbUser.user_metadata?.avatar_url || undefined,
        role: 'user',
      },
      loading: true,
      authProvider: 'supabase',
    });

    const role = await fetchRoleWithToken(data.session.access_token);
    if (state.user?.uid === sbUser.id) {
      set({ user: { ...state.user!, role }, loading: false });
    }

    return data;
  },

  // Logout — signs out of whichever provider is active
  logout: async () => {
    const provider = state.authProvider;
    set({ user: null, loading: false, authProvider: null });

    if (provider === 'firebase') {
      await signOut(auth);
    } else if (provider === 'supabase') {
      await supabase.auth.signOut();
    } else {
      // Sign out of both just in case
      await signOut(auth).catch(() => {});
      await supabase.auth.signOut().catch(() => {});
    }
  },

  // Unified token getter — returns the correct token based on active provider
  getAuthToken: async (): Promise<string | null> => {
    if (state.authProvider === 'firebase') {
      const user = auth.currentUser;
      return user ? user.getIdToken() : null;
    } else if (state.authProvider === 'supabase') {
      const { data } = await supabase.auth.getSession();
      return data.session?.access_token || null;
    }
    return null;
  },

  // Backward compatibility — still used if something specifically needs Firebase token
  getFirebaseIdToken: async (): Promise<string | null> => {
    const user = auth.currentUser;
    return user ? user.getIdToken() : null;
  },
};

export function useAuthStore<SelectorOutput>(
  selector: (s: AuthState) => SelectorOutput
): SelectorOutput {
  const [slice, setSlice] = useState(() => selector(state));

  useEffect(() => {
    const unsub = authStore.subscribe(() => {
      setSlice(selector(state));
    });
    return unsub;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return slice;
}

