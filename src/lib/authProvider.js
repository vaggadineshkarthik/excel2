"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { auth as firebaseAuth } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";
import { supabase } from "./supabase";

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const useSupabase = process.env.NEXT_PUBLIC_USE_SUPABASE === "true";

    useEffect(() => {
        let unsubscribe;

        if (useSupabase) {
            // Supabase Auth
            const {
                data: { subscription },
            } = supabase.auth.onAuthStateChange((event, session) => {
                if (session?.user) {
                    setUser({
                        uid: session.user.id,
                        email: session.user.email,
                        emailVerified: session.user.email_confirmed_at !== null,
                    });
                } else {
                    setUser(null);
                }
                setLoading(false);
            });
            unsubscribe = () => subscription.unsubscribe();

            // Initial check
            supabase.auth.getSession().then(({ data: { session } }) => {
                if (session?.user) {
                    setUser({
                        uid: session.user.id,
                        email: session.user.email,
                        emailVerified: session.user.email_confirmed_at !== null,
                    });
                }
                setLoading(false);
            });
        } else {
            // Firebase Auth
            unsubscribe = onAuthStateChanged(firebaseAuth, (firebaseUser) => {
                if (firebaseUser) {
                    setUser({
                        uid: firebaseUser.uid,
                        email: firebaseUser.email,
                        emailVerified: firebaseUser.emailVerified,
                    });
                } else {
                    setUser(null);
                }
                setLoading(false);
            });
        }

        return () => {
            if (unsubscribe) unsubscribe();
        };
    }, [useSupabase]);

    return (
        <AuthContext.Provider value={{ user, loading, useSupabase }}>
            {children}
        </AuthContext.Provider>
    );
};
