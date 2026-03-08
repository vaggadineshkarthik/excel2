# Real-Time Ambulance Tracking System

A full-stack Next.js application for tracking ambulances in real-time, built with Tailwind CSS, Leaflet maps, and a flexible backend (Firebase or Supabase).

## Features

- **Real-Time GPS Tracking**: Drivers broadcast their location via `navigator.geolocation` every 3 seconds.
- **Patient Dashboard**: Patients subscribe to a specific driver ID and watch them move on the map.
- **Dynamic Routing**: Real-time Haversine distance calculation.
- **Nearby Hospitals**: Automatically fetches amenity=hospital from OpenStreetMap Overpass API within a 5km radius.
- **Dual Backend Support**: Toggle between Firebase and Supabase via environment variables.

## Getting Started

1. Clone or download this repository.
2. Run `npm run install:all` to install all necessary dependencies.
3. Configure your environment variables in `.env.local` (copy from `.env.example`).
4. Run the development server with `npm run dev`.

## Environment Configuration

To toggle between backends, set:
`NEXT_PUBLIC_USE_SUPABASE=true` (or `false` for Firebase)

### Firebase Setup
1. Create a Firebase project at https://console.firebase.google.com/
2. Enable Email/Password Authentication.
3. Enable **Google Auth** in Authentication > Sign-in Method. Add your support email.
4. Enable Firebase Realtime Database.
5. Apply the rules from `database.rules.json`.

### Supabase Setup
1. Create a Supabase project at https://supabase.com
2. Enable Email Authentication.
3. Enable **Google Auth** in Authentication > Providers. You will need a Google Cloud project to get the Client ID and Secret, and add the Supabase callback URL in the Google Cloud Console.
4. Run the SQL commands located in `rls_policies.sql` in the Supabase SQL Editor to create the tables and RLS policies.

## 🔐 Privacy Note

**GPS Data Storage**: This system records real-time latitude, longitude, and timestamps for verified drivers. The `drivers` tables are public-read but driver-only-write via Row Level Security (Supabase) and Security Rules (Firebase). No historical trajectory data is stored permanently by default—only the latest coordinate pin per driver. However, use caution in a production scenario to securely purge old records or enhance read-access rules (e.g., patient-specific tokens).

## 🧪 Testing with Two Windows

To see the real-time tracking in action:

1. **Driver Window**:
   - Open up an incognito window or normal window and go to `http://localhost:3000/login`.
   - Sign up/in and verify the email.
   - Go to the **Driver Dashboard**.
   - Click **Simulate** (or **Start GPS** if you afford location permissions).
   - Note the **Driver ID** shown on screen.

2. **Patient Window**:
   - Open a *second* separate window.
   - Go to `http://localhost:3000/patient` (you don't need to log in).
   - Enter the **Driver ID** from Window 1 into the input field and click **Track**.
   - Watch the ambulance marker move across the map in real-time!

## Technologies

- **Next.js 14+ (App Router)**
- **Tailwind CSS**
- **Leaflet & React-Leaflet**
- **Firebase**
- **Supabase**
- **Lucide React** (Icons)
