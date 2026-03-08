-- Table for real-time tracking
CREATE TABLE drivers (
  id UUID REFERENCES auth.users NOT NULL PRIMARY KEY,
  lat FLOAT NOT NULL,
  lng FLOAT NOT NULL,
  status VARCHAR(20) DEFAULT 'online',
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  email VARCHAR(255)
);

-- Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE drivers;

-- Enable RLS
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- Allow read access to all users (public)
CREATE POLICY "Allow read access to all users"
ON drivers
FOR SELECT
TO public
USING (true);

-- Allow drivers to insert their own records
CREATE POLICY "Allow drivers to insert own records"
ON drivers
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = id AND 
  (auth.jwt()->>'email_verified')::boolean = true
);

-- Allow drivers to update their own records
CREATE POLICY "Allow drivers to update own records"
ON drivers
FOR UPDATE
TO authenticated
USING (
  auth.uid() = id AND 
  (auth.jwt()->>'email_verified')::boolean = true
)
WITH CHECK (
  auth.uid() = id AND 
  (auth.jwt()->>'email_verified')::boolean = true
);
