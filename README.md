# Bilik Oyunu v2

Real-time quiz with a server-controlled first-press buzzer.

## Local run
1. Install Node.js 20 or newer.
2. In this folder run `npm install`.
3. Run `npm start`.
4. Open `http://localhost:3000`.

## Render deployment
- Create a **Web Service** connected to this repository.
- Build command: `npm install`
- Start command: `npm start`
- Runtime: Node 20 or newer.

## How to use
1. Open the site and choose **Oyun yarat**.
2. The host can edit the question JSON. `correct` is zero-based: 0=A, 1=B, 2=C, 3=D.
3. Create a room and show the QR/PIN.
4. Players join from their phones.
5. Host starts the game. The question is shown on the host screen; players see the buzzer.
6. The first accepted press receives the four answer options. Wrong answer: host chooses **Növbəti oyunçu**. Correct answer: host chooses **Növbəti sual**.

## Important limitations
- Rooms are stored in server memory and disappear when the server restarts or redeploys.
- Use one server instance (no horizontal scaling) for this MVP.
- There is no host password yet. Do not use sensitive or private quiz content.
- A player who disconnects is removed from the room. A room's host should keep the host tab open.
- The first press is decided by the server's event arrival order, not by phone clocks.
- For production, add persistent storage, host authentication, rate limiting, and reconnect support.
