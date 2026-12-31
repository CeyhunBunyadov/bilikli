const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const QRCode = require("qrcode");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
const rooms = new Map();

app.use(express.static("public"));
app.get("/qr", async (req, res) => { try { const data = await QRCode.toDataURL(String(req.query.text || ""), { width: 220, margin: 1 }); res.json({ data }); } catch { res.status(400).json({ error: "QR yaradıla bilmədi" }); } });
app.get("/health", (_, res) => res.json({ ok: true, app: "Bilik Oyunu" }));

const makePin = () => {
  let pin;
  do { pin = String(100000 + Math.floor(Math.random() * 900000)); } while (rooms.has(pin));
  return pin;
};
const safeRoom = room => ({
  pin: room.pin, status: room.status, questionIndex: room.questionIndex,
  question: ["question","results"].includes(room.status) ? room.questions[room.questionIndex] : null,
  totalQuestions: room.questions.length,
  players: [...room.players.values()].map(p => ({ id: p.id, name: p.name, score: p.score, answered: p.answered })),
  leaderboard: [...room.players.values()].map(p => ({ name: p.name, score: p.score }))
    .sort((a,b) => b.score-a.score).slice(0, 10)
});
const emitRoom = room => io.to(room.pin).emit("room:update", safeRoom(room));

io.on("connection", socket => {
  socket.on("host:create", ({ title, questions }, cb) => {
    if (!Array.isArray(questions) || !questions.length) return cb?.({ ok:false, error:"Ən azı bir sual əlavə edin." });
    for (const q of questions) {
      if (!q.text?.trim() || !Array.isArray(q.options) || q.options.length !== 4 ||
          !Number.isInteger(q.correct) || q.correct < 0 || q.correct > 3) {
        return cb?.({ ok:false, error:"Sual məlumatları düzgün deyil." });
      }
    }
    const pin = makePin();
    const room = { pin, hostId: socket.id, title: title || "Bilik Oyunu", questions, players: new Map(),
      status:"lobby", questionIndex:-1, startedAt:0, duration:20, timer:null };
    rooms.set(pin, room); socket.join(pin); socket.data.hostPin = pin;
    cb?.({ ok:true, pin, joinUrl: `${process.env.PUBLIC_URL || ""}/?pin=${pin}` });
    emitRoom(room);
  });

  socket.on("player:join", ({ pin, name }, cb) => {
    const room = rooms.get(String(pin || ""));
    const cleanName = String(name || "").trim().slice(0, 22);
    if (!room) return cb?.({ ok:false, error:"Bu PIN kodu ilə aktiv oyun tapılmadı." });
    if (room.status !== "lobby") return cb?.({ ok:false, error:"Oyun artıq başlayıb." });
    if (!cleanName) return cb?.({ ok:false, error:"Adınızı daxil edin." });
    if ([...room.players.values()].some(p => p.name.toLowerCase() === cleanName.toLowerCase()))
      return cb?.({ ok:false, error:"Bu ad artıq istifadə olunur." });
    const player = { id: crypto.randomUUID(), socketId:socket.id, name:cleanName, score:0, answered:false };
    room.players.set(player.id, player); socket.join(room.pin); socket.data.player = { pin:room.pin, id:player.id };
    cb?.({ ok:true, playerId:player.id, title:room.title }); emitRoom(room);
  });

  socket.on("host:start", ({ pin }, cb) => {
    const room = rooms.get(pin);
    if (!room || room.hostId !== socket.id) return cb?.({ok:false});
    if (!room.players.size) return cb?.({ok:false, error:"Əvvəlcə iştirakçıların qoşulmasını gözləyin."});
    room.status = "question"; room.questionIndex = 0; room.duration = 20; room.startedAt = Date.now();
    emitRoom(room); startTimer(room); cb?.({ok:true});
  });

  socket.on("host:next", ({ pin }, cb) => {
    const room = rooms.get(pin);
    if (!room || room.hostId !== socket.id) return cb?.({ok:false});
    clearTimeout(room.timer);
    if (room.questionIndex + 1 >= room.questions.length) {
      room.status = "finished"; emitRoom(room); return cb?.({ok:true, finished:true});
    }
    room.questionIndex++; room.status = "question"; room.startedAt = Date.now();
    for (const p of room.players.values()) p.answered = false;
    emitRoom(room); startTimer(room); cb?.({ok:true});
  });

  socket.on("player:answer", ({ pin, answer }, cb) => {
    const room = rooms.get(pin), meta = socket.data.player;
    if (!room || !meta || meta.pin !== pin || room.status !== "question") return cb?.({ok:false});
    const p = room.players.get(meta.id), q = room.questions[room.questionIndex];
    if (!p || p.answered) return cb?.({ok:false, error:"Cavab artıq göndərilib."});
    p.answered = true;
    const elapsed = (Date.now() - room.startedAt) / 1000;
    const correct = Number(answer) === q.correct;
    if (correct) p.score += Math.max(500, Math.round(1000 * (1 - Math.min(elapsed, room.duration) / room.duration)));
    cb?.({ok:true, correct, correctAnswer:q.correct});
    emitRoom(room);
  });

  socket.on("host:reveal", ({pin}, cb) => {
    const room=rooms.get(pin); if (!room || room.hostId!==socket.id) return cb?.({ok:false});
    room.status="results"; clearTimeout(room.timer); emitRoom(room); cb?.({ok:true});
  });

  socket.on("host:close", ({pin}) => {
    const room=rooms.get(pin); if (!room || room.hostId!==socket.id) return;
    clearTimeout(room.timer); rooms.delete(pin); io.to(pin).emit("room:closed");
  });
  socket.on("disconnect", () => {
    const meta=socket.data.player;
    if (meta) { const room=rooms.get(meta.pin); if(room){ room.players.delete(meta.id); emitRoom(room); } }
  });
});

function startTimer(room) {
  clearTimeout(room.timer);
  room.timer = setTimeout(() => {
    if (room.status === "question") { room.status = "results"; emitRoom(room); }
  }, room.duration * 1000);
}
server.listen(PORT, () => console.log(`Bilik Oyunu listening on ${PORT}`));
