import Link from "next/link";
import { Activity, ShieldCheck, MapPin } from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)] p-6 bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-4xl w-full text-center space-y-8">
        <div className="space-y-4">
          <h1 className="text-5xl md:text-6xl font-extrabold text-gray-900 tracking-tight">
            Real-Time <span className="text-blue-600">Ambulance Tracking</span>
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            A precise, low-latency tracking system connecting drivers and patients instantly.
            Powered by modern web technologies.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-4">
          <Link
            href="/driver"
            className="w-full sm:w-auto px-8 py-3.5 bg-blue-600 text-black rounded-xl font-semibold hover:bg-blue-700 hover:shadow-lg transition-all transform hover:-translate-y-1"
          >
            I am a Driver
          </Link>
          <Link
            href="/patient"
            className="w-full sm:w-auto px-8 py-3.5 bg-white text-blue-600 border border-blue-200 rounded-xl font-semibold hover:bg-blue-50 transition-all shadow-sm transform hover:-translate-y-1"
          >
            I am a Patient
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-8 pt-16">
          <div className="p-6 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center text-center space-y-3">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
              <Activity className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-lg">Real-time Location</h3>
            <p className="text-gray-500 text-sm">Live GPS tracking every 3 seconds for precise ETAs.</p>
          </div>
          <div className="p-6 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center text-center space-y-3">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-green-600">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-lg">Secure & Verified</h3>
            <p className="text-gray-500 text-sm">Protected endpoints and email-verified driver accounts only.</p>
          </div>
          <div className="p-6 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center text-center space-y-3">
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center text-purple-600">
              <MapPin className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-lg">Nearby Hospitals</h3>
            <p className="text-gray-500 text-sm">Instant mapping of healthcare facilities within 5km radius.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
