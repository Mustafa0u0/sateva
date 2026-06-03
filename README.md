# Hostpot Workspace

Projects in this workspace:

- `hotspot/`
  - existing deployed hotspot portal
  - still owns plans, vouchers, WireGuard peers, sessions, and live usage
- `mobile-platform-backend/`
  - separate backend for the React Native app
  - owns app registration, device registry, PayPal purchase lifecycle, and mobile-facing APIs
- `mobile-app/`
  - separate Expo React Native app for iOS and Android

Integration model:

- the mobile app calls `mobile-platform-backend`
- `mobile-platform-backend` calls the hotspot internal bridge
- the hotspot admin panel can optionally read mobile-platform data through the proxy endpoints already added in `hotspot`




cd ~/Downloads

./ngrok http 3010


sb-ojgc4750304014@personal.example.com

?43%v%7Q


Us:
sb-wfoul50324025@personal.example.com
UE_7TPbq

fr:
sb-o55tv50347717@personal.example.com
ja1:#O^l



1. Hotspot Portal (Port 3001)

bash
cd "/Volumes/SSD/Projects/projects/hostpot/hotspot" && export NVM_DIR="$HOME/Library/Application Support/Herd/config/nvm" && [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" && nvm use default && npm run dev
2. Mobile Backend (Port 3010)

bash
cd "/Volumes/SSD/Projects/projects/hostpot/mobile-platform-backend" && export NVM_DIR="$HOME/Library/Application Support/Herd/config/nvm" && [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" && nvm use default && npm run dev
3. Mobile App (Metro Bundler)

bash
cd "/Volumes/SSD/Projects/projects/hostpot/mobile-app" && export NVM_DIR="$HOME/Library/Application Support/Herd/config/nvm" && [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" && nvm use default && npm start


npx expo run:ios --device

