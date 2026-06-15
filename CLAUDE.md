# Sateva Hotspot Project

## Project Structure
- `hotspot/` - Main admin portal (Express backend on port 3001 + React client on port 3000)
- `mobile-app/` - Expo React Native mobile app
- `mobile-platform-backend/` - Mobile API backend on port 3010

## How to Run
```bash
# Main hotspot (from hotspot/ directory)
npm run dev  # runs both server (3001) and client (3000) via concurrently

# Mobile backend (from mobile-platform-backend/ directory)
npm run dev  # runs on port 3010

# Mobile app (from mobile-app/ directory)
npm start  # expo start
```

## Key Configuration
- `.env` is in each project directory (not committed to git)
- For local dev, set `NODE_ENV=development` in hotspot/.env
- Admin credentials: username `admin`, password `admin123`
- DB: SQLite at hotspot/data/portal.db
- JWT_SECRET is in hotspot/.env
- Mobile backend connects to hotspot backend via HOTSPOT_INTERNAL_API_SECRET

## GitHub Repo
- https://github.com/Mustafa0u0/sateva.git

## Known Issues / TODO
- [ ] Fix mobile-platform-backend 404 errors when connecting to hotspot backend (catalog sync hitting wrong URL)
- [ ] Ensure NODE_ENV=development for local dev (was set to production)

## Session Notes
### 2025-05-11
- Removed parent `.git` from /Volumes/SSD/Projects/projects/ (was pointing to balderasdesigns repo)
- Initialized fresh git repo, pushed to github.com/Mustafa0u0/sateva.git
- Added .gitignore (excludes node_modules, .env, *.db, build/, backups/, etc.)
- Set NODE_ENV=development in hotspot/.env for local dev
- Admin login was getting 404 because backend server crashed (port 3001 was in use)
- Killed stale processes on ports 3000/3001






