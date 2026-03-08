"use client";
import Link from "next/link";
import { useAuth } from "@/lib/authProvider";

export default function Navbar() {
    const { user, useSupabase } = useAuth();

    return (
        <nav className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-[1000]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16 items-center">
                    <div className="flex-shrink-0 flex items-center">
                        <Link href="/" className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                            AmbuTrack
                        </Link>
                    </div>
                    <div className="flex items-center space-x-4">
                        {user ? (
                            <>
                                <span className="text-sm font-medium text-gray-700 hidden sm:block">
                                    {user.email}
                                </span>
                                <Link
                                    href="/login"
                                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-black bg-red-600 hover:bg-red-700 transition"
                                    onClick={() => {
                                        // The actual logout is handled in login/page or AuthForm, 
                                        // but here we just route them there or provide a logout fn.
                                    }}
                                >
                                    Logout
                                </Link>
                            </>
                        ) : (
                            <Link
                                href="/login"
                                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-black bg-blue-600 hover:bg-blue-700 transition"
                            >
                                Log In
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
}
