# Interview App (WebRTC)

HR dashboard + WebRTC video calling.

## Features
- Add/view candidates
- Schedule interviews (creates a unique room)
- Join room via link for 1:1 video chat
- Socket.IO signaling, STUN preconfigured; add TURN for production

## Run locally
### Terminal 1 (backend)
cd server
npm install
npm start

### Terminal 2 (frontend)
cd client
npm install
npm run dev
