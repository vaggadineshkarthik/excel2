import { AuthProvider } from "@/lib/authProvider";
import Navbar from "@/components/Navbar";
import "./globals.css";

export const metadata = {
  title: "Ambulance Tracking System",
  description: "Real-time ambulance tracking via Firebase/Supabase",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 min-h-screen flex flex-col antialiased">
        <AuthProvider>
          <Navbar />
          <main className="flex-grow">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
