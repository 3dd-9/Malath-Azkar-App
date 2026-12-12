PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  openId TEXT NOT NULL UNIQUE,
  name TEXT,
  email TEXT,
  loginMethod TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  createdAt INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  updatedAt INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  lastSignedIn INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS azkar (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT NOT NULL,
  arabicCategory TEXT NOT NULL,
  repetitions INTEGER NOT NULL DEFAULT 1,
  hasNotification INTEGER NOT NULL DEFAULT 0,
  notificationTime TEXT,
  notificationDays TEXT DEFAULT '0,1,2,3,4,5,6',
  source TEXT,
  benefits TEXT,
  displayOrder INTEGER NOT NULL DEFAULT 0,
  isActive INTEGER NOT NULL DEFAULT 1,
  createdAt INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  updatedAt INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS azkar_active_order_idx ON azkar (isActive, displayOrder);
CREATE INDEX IF NOT EXISTS azkar_category_idx ON azkar (category);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  azkarId INTEGER NOT NULL,
  userId INTEGER NOT NULL,
  isEnabled INTEGER NOT NULL DEFAULT 1,
  notificationTime TEXT NOT NULL,
  notificationDays TEXT NOT NULL,
  lastSentAt INTEGER,
  createdAt INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  updatedAt INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  UNIQUE (userId, azkarId)
);

CREATE TABLE IF NOT EXISTS usageLogs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId INTEGER,
  azkarId INTEGER,
  action TEXT NOT NULL,
  deviceInfo TEXT,
  createdAt INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS usage_logs_action_created_idx ON usageLogs (action, createdAt);

CREATE TABLE IF NOT EXISTS pushSubscriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  endpointHash TEXT NOT NULL UNIQUE,
  endpoint TEXT NOT NULL,
  timezone TEXT NOT NULL,
  morningTime TEXT,
  eveningTime TEXT,
  sleepTime TEXT,
  sentMorning TEXT,
  sentEvening TEXT,
  sentSleep TEXT,
  claimToken TEXT,
  prayers TEXT,
  fajrVariant INTEGER NOT NULL DEFAULT 2,
  prayerLead INTEGER NOT NULL DEFAULT 0,
  lastPrayerKey TEXT,
  prayerClaimToken TEXT,
  createdAt INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  updatedAt INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS push_morning_idx ON pushSubscriptions (timezone, morningTime);
CREATE INDEX IF NOT EXISTS push_evening_idx ON pushSubscriptions (timezone, eveningTime);
CREATE INDEX IF NOT EXISTS push_sleep_idx ON pushSubscriptions (timezone, sleepTime);
CREATE INDEX IF NOT EXISTS push_prayer_idx ON pushSubscriptions (prayerLead, fajrVariant);
