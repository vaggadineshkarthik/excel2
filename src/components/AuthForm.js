"use client";

import { useState } from "react";
import { useAuth } from "@/lib/authProvider";
import { auth as firebaseAuth } from "@/lib/firebase";
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    sendEmailVerification,
    signOut,
} from "firebase/auth";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export default function AuthForm() {
    const { user, loading, useSupabase } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isLogin, setIsLogin] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const router = useRouter();

    if (loading) return <div className="p-4 text-center">Loading auth...</div>;

    const handleAuth = async (e) => {
        e.preventDefault();
        setError("");
        setMessage("");

        if (useSupabase) {
            if (isLogin) {
                const { error } = await supabase.auth.signInWithPassword({
                    email,
                    password,
                });
                if (error) setError(error.message);
                else router.push("/");
            } else {
                const { error } = await supabase.auth.signUp({
                    email,
                    password,
                });
                if (error) setError(error.message);
                else setMessage("Check your email for the verification link.");
            }
        } else {
            try {
                if (isLogin) {
                    await signInWithEmailAndPassword(firebaseAuth, email, password);
                    router.push("/");
                } else {
                    const userCred = await createUserWithEmailAndPassword(
                        firebaseAuth,
                        email,
                        password
                    );
                    await sendEmailVerification(userCred.user);
                    setMessage("Check your email for the verification link.");
                }
            } catch (err) {
                setError(err.message);
            }
        }
    };

    const handleLogout = async () => {
        if (useSupabase) {
            await supabase.auth.signOut();
        } else {
            await signOut(firebaseAuth);
        }
    };

    if (user) {
        return (
            <div className="bg-white p-8 rounded-xl shadow-lg border border-gray-100 w-full max-w-md mx-auto text-center space-y-4">
                <h2 className="text-2xl font-bold text-gray-800">Welcome Back</h2>
                <p className="text-gray-600">{user.email}</p>
                <p className="text-sm">
                    Status:{" "}
                    <span
                        className={`font-semibold ${user.emailVerified ? "text-green-600" : "text-yellow-600"
                            }`}
                    >
                        {user.emailVerified ? "Verified User" : "Unverified (Check Email)"}
                    </span>
                </p>
                <div className="pt-4 flex flex-col space-y-3">
                    <button
                        onClick={() => router.push("/driver")}
                        className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-black bg-blue-600 hover:bg-blue-700 transition"
                    >
                        Go to Driver Dashboard
                    </button>
                    <button
                        onClick={() => router.push("/patient")}
                        className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-blue-600 bg-blue-50 border-blue-200 hover:bg-blue-100 transition"
                    >
                        Go to Tracking Map
                    </button>
                    <button
                        onClick={handleLogout}
                        className="w-full flex justify-center py-2.5 px-4 rounded-lg text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition mt-4"
                    >
                        Sign Out
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white p-8 rounded-xl shadow-lg border border-gray-100 w-full max-w-md mx-auto">
            <h2 className="text-2xl font-bold text-gray-800 text-center mb-6">
                {isLogin ? "Sign In" : "Create Account"}
            </h2>

            {error && (
                <div className="mb-4 bg-red-50 p-3 rounded-lg text-sm text-red-600 border border-red-200">
                    {error}
                </div>
            )}
            {message && (
                <div className="mb-4 bg-green-50 p-3 rounded-lg text-sm text-green-600 border border-green-200">
                    {message}
                </div>
            )}

            <form onSubmit={handleAuth} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email address
                    </label>
                    <input
                        type="email"
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Password
                    </label>
                    <input
                        type="password"
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </div>
                <button
                    type="submit"
                    className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-black bg-blue-600 hover:bg-blue-700 transition"
                >
                    {isLogin ? "Sign In" : "Sign Up"}
                </button>
            </form>

            <div className="mt-6 text-center">
                <button
                    className="text-sm text-blue-600 hover:text-blue-800"
                    onClick={() => setIsLogin(!isLogin)}
                >
                    {isLogin
                        ? "Need an account? Sign up"
                        : "Already have an account? Sign in"}
                </button>
            </div>
        </div>
    );
}
