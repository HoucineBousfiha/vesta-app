import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { createContext, PropsWithChildren, useContext, useEffect, useState } from 'react';
import * as WebBrowser from 'expo-web-browser';

import { supabase } from '../lib/supabase';

// Lets the browser sheet used by signInWithOAuth() close itself and hand
// control back to the app once the provider redirects — required on web,
// harmless (but recommended by Expo) on native.
WebBrowser.maybeCompleteAuthSession();

export type OAuthProvider = 'google' | 'apple';

type AuthResult = { error: string | null };
type SignUpResult = AuthResult & { needsEmailConfirmation: boolean };

type AuthContextValue = {
  session: Session | null;
  loading: boolean;
  signInWithPassword: (email: string, password: string) => Promise<AuthResult>;
  signUpWithPassword: (email: string, password: string, displayName: string) => Promise<SignUpResult>;
  signInWithOAuth: (provider: OAuthProvider) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  // Set for exactly one render cycle right after a fresh email/password
  // sign-up that got an immediate session (no email confirmation needed).
  // app/_layout.tsx's RootLayoutNav reads this to decide whether the
  // post-auth redirect should go to the body-photo onboarding step instead
  // of straight to Home, then calls clearJustSignedUp() to consume it.
  // This is the single source of truth for that decision — sign-up.tsx
  // deliberately does NOT also call router.replace() itself, since two
  // places independently navigating on the same session-appears event is a
  // race (and in practice the plain "go to /" redirect always won it).
  justSignedUp: boolean;
  clearJustSignedUp: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [justSignedUp, setJustSignedUp] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => subscription.subscription.unsubscribe();
  }, []);

  const signInWithPassword = async (email: string, password: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  };

  const signUpWithPassword = async (
    email: string,
    password: string,
    displayName: string
  ): Promise<SignUpResult> => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    });
    if (!error && data.session) {
      setJustSignedUp(true);
    }
    return { error: error?.message ?? null, needsEmailConfirmation: !data.session };
  };

  const signInWithOAuth = async (provider: OAuthProvider): Promise<AuthResult> => {
    const redirectTo = Linking.createURL('/auth-callback');

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo, skipBrowserRedirect: true },
    });
    if (error || !data?.url) {
      return { error: error?.message ?? 'Could not start sign-in.' };
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo, {
      preferEphemeralSession: true,
    });
    if (result.type !== 'success' || !result.url) {
      // User cancelled/dismissed the browser sheet — not a real error.
      return { error: null };
    }

    const { queryParams } = Linking.parse(result.url);
    const code = typeof queryParams?.code === 'string' ? queryParams.code : undefined;
    if (!code) {
      return { error: 'Sign-in did not complete. Please try again.' };
    }

    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    return { error: exchangeError?.message ?? null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        loading,
        signInWithPassword,
        signUpWithPassword,
        signInWithOAuth,
        signOut,
        justSignedUp,
        clearJustSignedUp: () => setJustSignedUp(false),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
