const express=require('express');
const http=require('http');
const {Server}=require('socket.io');
const path=require('path');
const app=express(); const server=http.createServer(app); const io=new Server(server);
app.use(express.static(path.join(__dirname,'public')));
app.get('/health',(req,res)=>res.send('ok'));
const topics=[
'Azərbaycan coğrafiyası','İdman dünyası','Kino və seriallar','Elm və texnologiya','Dünya ölkələri',
'Texnologiya və Apple','Brendlər və biznes','Təbiət və heyvanlar','Ümumi biliklər','Azərbaycan tarixi və mədəniyyəti'
];
const bank={
'Azərbaycan coğrafiyası':[
['Azərbaycanın paytaxtı hansıdır?',['Gəncə','Bakı','Şəki','Quba'],1],
['Azərbaycanın ən böyük gölü hansıdır?',['Göygöl','Maralgöl','Sarısu','Ağgöl'],2],
['Xəzər dənizi hansı tip su hövzəsidir?',['Okean','Çay','Qapalı göl','Körfəz'],2]],
'İdman dünyası':[
['Futbol komandası meydanda neçə oyunçu ilə çıxış edir?',['9','10','11','12'],2],
['Olimpiya Oyunları adətən neçə ildən bir keçirilir?',['2','3','4','5'],2],
['Basketbolda standart səbət neçə xal sayılır?',['1','2','3','4'],1]],
'Kino və seriallar':[
['“Titanic” filminin rejissoru kimdir?',['Steven Spielberg','James Cameron','Christopher Nolan','Ridley Scott'],1],
['Oscar mükafatı əsasən hansı sahəyə verilir?',['Kino','İdman','Elm','Musiqi alətləri'],0],
['“Harry Potter” əsərinin müəllifi kimdir?',['J.K. Rowling','Agatha Christie','Jane Austen','Virginia Woolf'],0]],
'Elm və texnologiya':[
['Suyun kimyəvi formulu hansıdır?',['CO2','H2O','O2','NaCl'],1],
['Yer Günəş ətrafında dövrəni təxminən nə qədər müddətə tamamlayır?',['24 saat','30 gün','365 gün','10 il'],2],
['İşığın vakuumda sürəti təxminən neçə km/s-dir?',['30 000','150 000','300 000','3 000'],2]],
'Dünya ölkələri':[
['Yaponiyanın paytaxtı hansıdır?',['Seul','Pekin','Tokio','Osaka'],2],
['Ərazi baxımından dünyanın ən böyük ölkəsi hansıdır?',['Kanada','Rusiya','Çin','ABŞ'],1],
['Eyfel qülləsi hansı şəhərdə yerləşir?',['Roma','Paris','Madrid','Berlin'],1]],
'Texnologiya və Apple':[
['Apple şirkətinin həmtəsisçilərindən biri kimdir?',['Bill Gates','Steve Jobs','Larry Page','Jeff Bezos'],1],
['iPhone hansı əməliyyat sistemindən istifadə edir?',['Android','Windows','iOS','Linux'],2],
['Mac kompüterlərində istifadə olunan Apple prosessor ailəsi necə adlanır?',['Ryzen','Core','Apple Silicon','Snapdragon'],2]],
'Brendlər və biznes':[
['Nike əsasən hansı məhsullarla tanınır?',['Məişət texnikası','İdman geyimi və ayaqqabı','Avtomobil','Ərzaq'],1],
['Coca-Cola hansı məhsul kateqoriyasına aiddir?',['İçki','Elektronika','Geyim','Avtomobil'],0],
['“Just Do It” hansı brendin şüarıdır?',['Adidas','Puma','Nike','Reebok'],2]],
'Təbiət və heyvanlar':[
['Dünyanın ən böyük quru heyvanı hansıdır?',['Zürafə','Afrika fili','Kərgədan','Begemot'],1],
['Arıların əsas faydalarından biri nədir?',['Tozlanma','Torpağı qazmaq','Ağac kəsmək','Su təmizləmək'],0],
['Bitkilər fotosintez zamanı əsasən hansı qazı udur?',['Oksigen','Azot','Karbon qazı','Hidrogen'],2]],
'Ümumi biliklər':[
['Bir saat neçə dəqiqədir?',['30','45','60','90'],2],
['Şahmat taxtasında neçə xana var?',['32','48','64','100'],2],
['Həftədə neçə gün var?',['5','6','7','8'],2]],
'Azərbaycan tarixi və mədəniyyəti':[
['Azərbaycan Xalq Cümhuriyyəti neçənci ildə yaradılıb?',['1918','1920','1991','1905'],0],
['“Leyli və Məcnun” operasının bəstəkarı kimdir?',['Üzeyir Hacıbəyli','Qara Qarayev','Fikrət Əmirov','Tofiq Quliyev'],0],
['Azərbaycanın dövlət müstəqilliyi hansı ildə bərpa olunub?',['1988','1990','1991','1995'],2]]
};
const rooms=new Map();
function code(){return Math.random().toString(36).slice(2,7).toUpperCase()}
function pub(room){return {code:room.code,players:room.players.map(p=>({id:p.id,name:p.name,status:p.status,place:p.place})),active:room.active,phase:room.phase,topic:room.topic,question:room.question?{text:room.question.text,options:room.question.options,index:room.question.index,total:room.question.total}:null,stats:room.stats,elapsed:room.startedAt?Math.floor((Date.now()-room.startedAt)/1000):0,message:room.message}}
function broadcast(r){io.to(r.code).emit('state',pub(r))}
io.on('connection',s=>{
 s.on('create',(_,cb)=>{let c=code();while(rooms.has(c))c=code();let r={code:c,host:s.id,players:[],phase:'lobby',active:null,topic:null,question:null,stats:null,startedAt:null,questionList:[],qIndex:0,message:'Oyunçular qoşula bilər'};rooms.set(c,r);s.join(c);cb({code:c});broadcast(r)});
 s.on('join',(d,cb)=>{let r=rooms.get(String(d.code||'').toUpperCase());if(!r)return cb({error:'Oyun tapılmadı'});if(r.phase!=='lobby')return cb({error:'Oyun artıq başlayıb'});let name=String(d.name||'').trim().slice(0,24)||'Oyunçu';let p={id:s.id,name,status:'waiting',place:r.players.length+1};r.players.push(p);s.join(r.code);if(!r.active){r.active=p.id;p.status='active';r.phase='choosing';r.message=`Növbə: ${p.name}. Mövzu seçin.`}cb({ok:true,place:p.place});broadcast(r)});
 s.on('host',(d,cb)=>{let r=rooms.get(d.code);if(!r||r.host!==s.id)return cb&&cb({error:'Host icazəsi yoxdur'});cb&&cb({ok:true});});
 s.on('selectTopic',d=>{let r=rooms.get(d.code),p=r&&r.players.find(x=>x.id===s.id);if(!r||!p||r.active!==p.id||r.phase!=='choosing'||!topics.includes(d.topic))return;r.topic=d.topic;r.message='Mövzu seçildi. Aparıcı START düyməsini bassın.';broadcast(r)});
 s.on('start',d=>{let r=rooms.get(d.code);if(!r||r.host!==s.id||r.phase!=='choosing'||!r.topic)return;let list=(bank[r.topic]||[]).map((q,i)=>({text:q[0],options:q[1],correct:q[2]}));r.questionList=list.sort(()=>Math.random()-.5);r.qIndex=0;r.stats={answered:0,correct:0,errors:0};r.startedAt=Date.now();r.phase='playing';r.message='Oyun başladı';showQuestion(r);broadcast(r)});
 s.on('answer',d=>{let r=rooms.get(d.code);if(!r||r.phase!=='playing'||r.active!==s.id||!r.question)return;let p=r.players.find(x=>x.id===s.id);r.stats.answered++;if(Number(d.answer)===r.question.correct){r.stats.correct++;r.qIndex++;if(r.qIndex>=r.questionList.length){finish(r,'Bütün suallar cavablandırıldı.')}else{showQuestion(r)}}else{r.stats.errors++;if(r.stats.errors>=3){finish(r,'3 səhv cavaba görə oyun dayandırıldı.')}else{r.qIndex++;if(r.qIndex>=r.questionList.length){finish(r,'Bütün suallar cavablandırıldı.')}else{r.message=`Yanlış cavab. ${3-r.stats.errors} səhv haqqı qaldı.`;showQuestion(r)}}}broadcast(r)});
 s.on('nextQuestion',d=>{let r=rooms.get(d.code);if(!r||r.host!==s.id||r.phase!=='playing'||r.question)return;showQuestion(r);broadcast(r)});
 s.on('nextPlayer',d=>{let r=rooms.get(d.code);if(!r||r.host!==s.id)return;advance(r);broadcast(r)});
 s.on('disconnect',()=>{for(const r of rooms.values()){if(r.host===s.id){r.message='Aparıcının bağlantısı kəsildi';broadcast(r)}else{let p=r.players.find(x=>x.id===s.id);if(p&&p.status==='waiting'){p.status='offline';broadcast(r)}}}});
});
function showQuestion(r){let q=r.questionList[r.qIndex];r.question={text:q.text,options:q.options,correct:q.correct,index:r.qIndex+1,total:r.questionList.length};r.message='Sualı cavablandırın.'}
function finish(r,msg){let p=r.players.find(x=>x.id===r.active);if(p)p.status='finished';r.phase='finished';r.question=null;r.message=msg;setTimeout(()=>{advance(r);broadcast(r)},2500)}
function advance(r){let next=r.players.find(p=>p.status==='waiting');if(next){r.active=next.id;next.status='active';r.phase='choosing';r.topic=null;r.question=null;r.stats=null;r.startedAt=null;r.message=`Növbə: ${next.name}. Mövzu seçin.`}else{r.active=null;r.phase='complete';r.message='Bütün oyunçular oyunu tamamladı.'}}
server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Bilik Oyunu running'));
