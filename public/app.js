const socket = io();
const $ = id => document.getElementById(id);
const panels = ["joinPanel","hostPanel","gamePanel"];
let role=null, pin=null, playerId=null, questions=[], currentRoom=null, timerInterval=null, answered=false;
const defaultQuestions = [
 {text:"Azərbaycanın paytaxtı hansı şəhərdir?",options:["Gəncə","Bakı","Şəki","Lənkəran"],correct:1},
 {text:"Dünyanın ən böyük okeanı hansıdır?",options:["Atlantik","Hind","Sakit","Şimal Buzlu"],correct:2},
 {text:"Bir ildə neçə ay var?",options:["10","11","12","13"],correct:2}
];
function show(id){panels.forEach(p=>$(p).classList.toggle("hidden",p!==id));document.querySelector(".hero").classList.toggle("hidden",!!id);$("app").scrollIntoView({behavior:"smooth"});}
$("showJoin").onclick=()=>show("joinPanel"); $("showHost").onclick=()=>{show("hostPanel");if(!questions.length){questions=defaultQuestions.map(q=>({...q,options:[...q.options]}));renderBuilder();}};
$("backJoin").onclick=$("backHost").onclick=()=>{show("");document.querySelector(".hero").classList.remove("hidden");};
function renderBuilder(){
 $("questions").innerHTML="";
 questions.forEach((q,i)=>{
  const card=document.createElement("div");card.className="qcard";
  card.innerHTML=`<div class="qtop"><b>Sual ${i+1}</b><button type="button" data-remove="${i}">Sil</button></div><input data-text="${i}" placeholder="Sualın mətni" value="${esc(q.text)}"><div class="options">${q.options.map((o,j)=>`<div class="opt"><input type="radio" name="correct${i}" data-correct="${i}" value="${j}" ${q.correct===j?"checked":""}><input data-option="${i},${j}" value="${esc(o)}" placeholder="Cavab ${j+1}"></div>`).join("")}</div><p class="muted">Düzgün cavabı dairə ilə seçin.</p>`;
  $("questions").appendChild(card);
 });
 $("questions").querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{questions.splice(+b.dataset.remove,1);renderBuilder();});
 $("questions").querySelectorAll("[data-text]").forEach(e=>e.oninput=()=>questions[+e.dataset.text].text=e.value);
 $("questions").querySelectorAll("[data-option]").forEach(e=>e.oninput=()=>{let [i,j]=e.dataset.option.split(",").map(Number);questions[i].options[j]=e.value;});
 $("questions").querySelectorAll("[data-correct]").forEach(e=>e.onchange=()=>questions[+e.dataset.correct].correct=+e.value);
}
$("addQuestion").onclick=()=>{questions.push({text:"",options:["","","",""],correct:0});renderBuilder();};
$("createBtn").onclick=()=>{
 $("hostError").textContent="";
 if(!questions.length || questions.some(q=>!q.text.trim()||q.options.some(o=>!o.trim())))return $("hostError").textContent="Bütün sual və cavab xanalarını doldurun.";
 role="host";
 socket.emit("host:create",{title:$("quizTitle").value,questions},res=>{
  if(!res?.ok)return $("hostError").textContent=res?.error||"Oyun yaratmaq mümkün olmadı.";
  pin=res.pin;document.querySelector(".hero").classList.add("hidden");show("gamePanel");renderHostLobby();
 });
};
function renderHostLobby(){
 $("gamePanel").innerHTML=`<div class="center"><div class="eyebrow">OYUN OTAĞI HAZIRDIR</div><h2>İştirakçıları dəvət et</h2><div class="muted">PIN KODU</div><div class="roompin">${pin}</div><img class="qr" id="qrImg" alt="Oyuna qoşulmaq üçün QR kod"><p class="muted">QR kodu skan et və ya PIN kodunu daxil et.</p><h3>Qoşulan iştirakçılar</h3><div class="players" id="players"></div><button class="primary full" id="startGame">Oyuna başla</button><p class="error" id="hostLiveError"></p></div>`;
 const url=location.origin+"/?pin="+pin; $("qrImg").src="/qr?"; // QR generated locally below using public QR endpoint
 fetch("/qr?text="+encodeURIComponent(url)).then(r=>r.json()).then(d=>$("qrImg").src=d.data);
 $("startGame").onclick=()=>socket.emit("host:start",{pin},r=>{if(!r?.ok)$("hostLiveError").textContent=r?.error||"Oyun başlatılmadı.";});
}
$("joinBtn").onclick=()=>{const p=$("pinInput").value.trim(),n=$("nameInput").value.trim();$("joinError").textContent="";
 socket.emit("player:join",{pin:p,name:n},res=>{if(!res?.ok)return $("joinError").textContent=res?.error||"Qoşulmaq mümkün olmadı.";role="player";pin=p;playerId=res.playerId;document.querySelector(".hero").classList.add("hidden");show("gamePanel");$("gamePanel").innerHTML=`<div class="center"><div class="eyebrow">SƏN OYUNDASAN</div><h2>${esc(res.title)}</h2><p class="muted">Aparıcının oyuna başlamasını gözlə.</p><div class="roompin">✦</div><b>${esc(n)}</b></div>`;});
};
function renderPlayers(players){const el=$("players");if(!el)return;el.innerHTML=players.map(p=>`<span class="player">${esc(p.name)}</span>`).join("")||'<span class="muted">Hələ heç kim qoşulmayıb.</span>';}
function leaderboard(list){return `<h3>Reytinq cədvəli</h3>${list.map((p,i)=>`<div class="leader"><span>${i+1}. ${esc(p.name)}</span><span>${p.score} xal</span></div>`).join("")||'<p class="muted">Nəticə yoxdur.</p>'}`;}
socket.on("room:update",room=>{
 currentRoom=room;
 if(role==="host"){
  if(room.status==="lobby"){renderPlayers(room.players);return;}
  if(room.status==="question"){renderHostQuestion(room);return;}
  if(room.status==="results"){renderHostResults(room);return;}
  if(room.status==="finished"){renderHostFinished(room);return;}
 }
 if(role==="player"){
  if(room.status==="question")renderPlayerQuestion(room);
  if(room.status==="results")renderPlayerResults(room);
  if(room.status==="finished")renderPlayerFinished(room);
 }
});
function renderHostQuestion(r){
 $("gamePanel").innerHTML=`<div class="center"><div class="eyebrow">SUAL ${r.questionIndex+1} / ${r.totalQuestions}</div><div class="gameq"><h2>${esc(r.question.text)}</h2></div><div class="answerGrid">${r.question.options.map((o,i)=>`<div class="answer">${["◆","●","▲","■"][i]} ${esc(o)}</div>`).join("")}</div><p class="stat">${r.players.filter(p=>p.answered).length} / ${r.players.length} cavab verdi</p><div class="bar"><span style="width:${100*r.players.filter(p=>p.answered).length/Math.max(1,r.players.length)}%"></span></div><button class="primary full" id="reveal">Nəticələri göstər</button></div>`;
 $("reveal").onclick=()=>socket.emit("host:reveal",{pin});
}
function renderHostResults(r){
 $("gamePanel").innerHTML=`<div class="center"><div class="eyebrow">CAVABLAR TAMAMLANDI</div><h2>${esc(r.question?.text||"Nəticələr")}</h2><p class="muted">Düzgün cavab: ${esc(r.question?.options[r.question?.correct]||"")}</p>${leaderboard(r.leaderboard)}<button class="primary full" id="next">${r.questionIndex+1>=r.totalQuestions?"Yekun nəticələr":"Növbəti sual"}</button></div>`;
 $("next").onclick=()=>socket.emit("host:next",{pin});
}
function renderHostFinished(r){$("gamePanel").innerHTML=`<div class="center"><div class="eyebrow">OYUN BİTDİ</div><h2>Qaliblər bəllidir! 🏆</h2>${leaderboard(r.leaderboard)}<button class="secondary full" onclick="location.reload()">Yeni oyun yarat</button></div>`;}
function renderPlayerQuestion(r){
 answered=false;
 $("gamePanel").innerHTML=`<div class="center"><div class="eyebrow">SUAL ${r.questionIndex+1} / ${r.totalQuestions}</div><div class="gameq"><h2>${esc(r.question.text)}</h2></div><div class="answerGrid">${r.question.options.map((o,i)=>`<button class="answer" data-answer="${i}">${["◆","●","▲","■"][i]}<br>${esc(o)}</button>`).join("")}</div><p class="muted" id="answerMsg">Cavabını seç!</p></div>`;
 $("gamePanel").querySelectorAll("[data-answer]").forEach(b=>b.onclick=()=>{if(answered)return;answered=true;socket.emit("player:answer",{pin,answer:+b.dataset.answer},res=>{$("answerMsg").textContent=res?.ok?(res.correct?"Əla! Düzgün cavabdır.":"Cavab qəbul edildi."):"Cavab göndərilmədi.";});$("gamePanel").querySelectorAll("[data-answer]").forEach(x=>x.disabled=true);});
}
function renderPlayerResults(r){$("gamePanel").innerHTML=`<div class="center"><div class="eyebrow">NƏTİCƏLƏR</div><h2>Cavablar tamamlandı!</h2>${leaderboard(r.leaderboard)}<p class="muted">Aparıcının növbəti sualını gözlə.</p></div>`;}
function renderPlayerFinished(r){$("gamePanel").innerHTML=`<div class="center"><div class="eyebrow">OYUN BİTDİ</div><h2>Əla iştirak etdin! 🏆</h2>${leaderboard(r.leaderboard)}</div>`;}
socket.on("room:closed",()=>{$("gamePanel").innerHTML='<div class="center"><h2>Oyun bağlandı</h2><p class="muted">Yeni oyuna qoşulmaq üçün ana səhifəyə qayıdın.</p><button class="primary" onclick="location.reload()">Ana səhifə</button></div>';});
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
const queryPin=new URLSearchParams(location.search).get("pin");if(queryPin){$("pinInput").value=queryPin;show("joinPanel");}
