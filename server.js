const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.use(express.static("public"));
app.get("/", (_req, res) => res.sendFile(__dirname + "/public/index.html"));

const rooms = new Map();
const makePin = () => String(Math.floor(100000 + Math.random() * 900000));
const cleanQuestions = (questions) => {
  if (!Array.isArray(questions) || !questions.length) throw new Error("Ən azı bir sual lazımdır.");
  return questions.map((q, i) => {
    if (!q.question || !Array.isArray(q.options) || q.options.length !== 4) throw new Error(`Sual ${i + 1}: 4 cavab variantı olmalıdır.`);
    const correct = Number(q.correct);
    if (!Number.isInteger(correct) || correct < 0 || correct > 3) throw new Error(`Sual ${i + 1}: correct 0-3 arası olmalıdır.`);
    return { question: String(q.question).slice(0, 500), options: q.options.map(x => String(x).slice(0, 200)), correct };
  });
};
function publicState(room) {
  return {
    pin: room.pin, status: room.status, players: [...room.players.values()].map(p => ({id:p.id,name:p.name,score:p.score})),
    index: room.index, total: room.questions.length, question: room.questions[room.index]?.question || "",
    buzzed: room.buzzed ? {id:room.buzzed.id,name:room.buzzed.name} : null,
    phase: room.phase, lastResult: room.lastResult, excluded: [...(room.excluded || [])], scores: [...room.players.values()].map(p=>({name:p.name,score:p.score})).sort((a,b)=>b.score-a.score)
  };
}
function broadcast(room) {
  io.to(room.pin).emit("state", publicState(room));
  if (room.hostId) io.to(room.hostId).emit("host-state", {
    ...publicState(room),
    options: room.questions[room.index]?.options || [],
    correct: room.questions[room.index]?.correct
  });
}
function hostOnly(socket, room) { return room && room.hostId === socket.id; }

io.on("connection", socket => {
  socket.on("create-room", ({questions}, cb) => {
    try {
      const qs = cleanQuestions(questions);
      let pin; do { pin = makePin(); } while (rooms.has(pin));
      const room = {pin, hostId:socket.id, players:new Map(), questions:qs, index:0, status:"lobby", phase:"idle", buzzed:null, lastResult:null, excluded:new Set()};
      rooms.set(pin, room); socket.join(pin);
      cb?.({ok:true,pin}); broadcast(room);
    } catch(e) { cb?.({ok:false,error:e.message}); }
  });

  socket.on("join-room", ({pin,name}, cb) => {
    const room = rooms.get(String(pin || ""));
    const playerName = String(name || "").trim().slice(0,30);
    if (!room) return cb?.({ok:false,error:"Oyun tapılmadı. PIN kodunu yoxlayın."});
    if (!playerName) return cb?.({ok:false,error:"Adınızı daxil edin."});
    if (room.status !== "lobby") return cb?.({ok:false,error:"Oyun artıq başlayıb."});
    const player = {id:socket.id,name:playerName,score:0};
    room.players.set(socket.id, player); socket.data.roomPin=room.pin; socket.data.role="player"; socket.join(room.pin);
    cb?.({ok:true,pin:room.pin}); broadcast(room);
  });

  socket.on("start-game", ({pin}) => {
    const room=rooms.get(String(pin)); if (!hostOnly(socket,room) || room.status!=="lobby") return;
    if (!room.players.size) return socket.emit("host-error","Əvvəlcə iştirakçılar qoşulmalıdır.");
    room.status="playing"; room.index=0; room.phase="buzzer"; room.buzzed=null; room.lastResult=null; broadcast(room);
  });

  socket.on("buzz", ({pin}) => {
    const room=rooms.get(String(pin)); const player=room?.players.get(socket.id);
    if (!room || !player || room.status!=="playing" || room.phase!=="buzzer" || room.buzzed || room.excluded?.has(socket.id)) return;
    room.buzzed={id:socket.id,name:player.name}; room.phase="answering"; broadcast(room);
    io.to(socket.id).emit("your-turn",{question:room.questions[room.index].question,options:room.questions[room.index].options});
  });

  socket.on("submit-answer", ({pin,choice}) => {
    const room=rooms.get(String(pin)); if (!room || room.phase!=="answering" || room.buzzed?.id!==socket.id) return;
    const q=room.questions[room.index], player=room.players.get(socket.id);
    const correct=Number(choice)===q.correct;
    if (correct) player.score += 1000;
    room.lastResult={name:player.name,correct,chosen:Number(choice),correctIndex:q.correct};
    if (!correct) room.excluded.add(socket.id);
    room.phase=correct?"answered-correct":"answered-wrong";
    broadcast(room);
    io.to(socket.id).emit("answer-result",{correct,correctIndex:q.correct});
  });

  socket.on("next-player", ({pin}) => {
    const room=rooms.get(String(pin)); if (!hostOnly(socket,room) || room.phase!=="answered-wrong") return;
    room.buzzed=null; room.lastResult=null; room.phase="buzzer"; broadcast(room);
  });
  socket.on("next-question", ({pin}) => {
    const room=rooms.get(String(pin)); if (!hostOnly(socket,room) || room.phase!=="answered-correct") return;
    room.index++;
    room.excluded.clear();
    if (room.index>=room.questions.length) { room.status="finished"; room.phase="finished"; }
    else { room.phase="buzzer"; room.buzzed=null; room.lastResult=null; }
    broadcast(room);
  });
  socket.on("end-game", ({pin}) => {
    const room=rooms.get(String(pin)); if (!hostOnly(socket,room)) return;
    room.status="finished"; room.phase="finished"; broadcast(room);
  });
  socket.on("disconnect", () => {
    const pin=socket.data.roomPin, room=rooms.get(pin);
    if (room && room.players.has(socket.id)) { room.players.delete(socket.id); if(room.buzzed?.id===socket.id && room.phase==="answering"){room.buzzed=null;room.phase="buzzer";} broadcast(room); }
    for (const r of rooms.values()) if (r.hostId===socket.id) { r.hostId=null; }
  });
});

server.listen(PORT, () => console.log(`Bilik Oyunu listening on ${PORT}`));