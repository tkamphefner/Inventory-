import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../config/supabase';
import { User, Business, Subscription } from '../types';
import { Session } from '@supabase/supabase-js';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  business: Business | null;
  subscription: Subscription | null;
  loading: boolean;
  isAdmin: boolean;
  isReadOnly: boolean;
  signUp: (email: string, password: string) => Promise<{ error?: string }>;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  setupBusiness: (businessName: string, userName: string) => Promise<{ error?: string }>;
  acceptInvitation: (invitationId: string, userName: string) => Promise<{ error?: string }>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserProfile = useCallback(async (userId: string) => {
    const { data: userData } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (userData) {
      setUser(userData);
      const { data: businessData } = await supabase
        .from('businesses')
        .select('*')
        .eq('id', userData.business_id)
        .single();
      setBusiness(businessData);

      if (userData.role === 'admin') {
        const { data: subData } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('business_id', userData.business_id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        setSubscription(subData);
      }
    } else {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      if (s?.user) {
        fetchUserProfile(s.user.id).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription: authSub } } = supabase.auth.onAuthStateChange(
      async (_event, s) => {
        setSession(s);
        if (s?.user) {
          await fetchUserProfile(s.user.id);
        } else {
          setUser(null);
          setBusiness(null);
          setSubscription(null);
        }
      }
    );

    return () => authSub.unsubscribe();
  }, [fetchUserProfile]);

  const signUp = async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) return { error: error.message };
    return {};
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return {};
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setBusiness(null);
    setSubscription(null);
  };

  const setupBusiness = async (businessName: string, userName: string) => {
    const { error } = await supabase.rpc('handle_new_signup', {
      p_business_name: businessName,
      p_user_name: userName,
    });
    if (error) return { error: error.message };
    if (session?.user) await fetchUserProfile(session.user.id);
    return {};
  };

  const acceptInvitation = async (invitationId: string, userName: string) => {
    const { error } = await supabase.rpc('handle_accept_invitation', {
      p_invitation_id: invitationId,
      p_user_name: userName,
    });
    if (error) return { error: error.message };
    if (session?.user) await fetchUserProfile(session.user.id);
    return {};
  };

  const refreshUser = async () => {
    if (session?.user) await fetchUserProfile(session.user.id);
  };

  const isAdmin = user?.role === 'admin';
  const isReadOnly = user?.status === 'readonly';

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        business,
        subscription,
        loading,
        isAdmin,
        isReadOnly,
        signUp,
        signIn,
        signOut,
        setupBusiness,
        acceptInvitation,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
