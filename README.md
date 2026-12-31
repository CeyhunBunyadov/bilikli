# Bilik Oyunu

Azerbaijani live quiz MVP inspired by Kahoot. Includes host quiz builder, public PIN join, QR invitation, live players, timed answers, scoring and leaderboard.

## Run locally
1. Install Node.js 20 or later.
2. In this folder run `npm install`
3. Run `npm start`
4. Open `http://localhost:3000`

For testing across phones on the same Wi-Fi, use your computer's local network IP (for example `http://192.168.1.20:3000`) rather than localhost.

## Public deployment
Deploy this folder as a Node web service on Render, Railway, Fly.io or another host that supports persistent WebSocket connections. Build command: `npm install`; start command: `npm start`. Set `PUBLIC_URL` to the public HTTPS URL of the deployed app, e.g. `https://your-app.example.com`.

The app uses in-memory rooms: active games are lost if the server restarts, and rooms are not yet persisted. Use one server instance (no horizontal scaling) for this MVP. Add a database and host authentication before using it for sensitive or high-stakes training.

## Current MVP features
- Azerbaijani UI
- Host-created quiz with four choices per question
- Six-digit game PIN and QR join
- Live participant lobby
- Timed 20-second questions
- Speed-based points and leaderboard

## Next production steps
- Persistent quiz library and results database
- Host/admin login and private quiz management
- Configurable timers, images, team mode and exports
- Rate limiting, moderation and room expiry
- Robust reconnect and accessibility testing
