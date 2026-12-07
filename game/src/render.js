import { FIELD, clamp, direction, distance, seeded } from './logic.js';
const C = { ink:'#101a1b', panel:'#162326', line:'#364344', cream:'#f4eedc', dim:'#9ba99f', orange:'#ee8d4b', blue:'#80c9e4', grass:'#345b3d' };
const P = { x:190,y:291,w:1220,h:566 };
export function pitchToScreen(p) { return {x:P.x+p.x*P.w/1000,y:P.y*1+p.y*P.h/500}; }
export function screenToPitch(x,y) { return {x:(x-P.x)/P.w*1000,y:(y-P.y)/P.h*500}; }
function rounded(ctx,x,y,w,h,r=10) { ctx.beginPath();ctx.roundRect(x,y,w,h,r); }
function rect(ctx,x,y,w,h,fill,r=0) { ctx.fillStyle=fill;if(r){rounded(ctx,x,y,w,h,r);ctx.fill();}else ctx.fillRect(x,y,w,h); }
function line(ctx,x,y,xx,yy,color,width=1) {ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
function circle(ctx,x,y,r,fill,stroke,width=1) {ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
function text(ctx,t,x,y,size=14,color=C.cream,weight=500,align='left',font='sans-serif') {ctx.font=`${weight} ${size}px ${font}`;ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(t,x,y);}
function spaced(ctx,t,x,y,size,color,spacing=3) {ctx.font=`600 ${size}px sans-serif`;ctx.fillStyle=color;ctx.textAlign='left';for(const ch of t){ctx.fillText(ch,x,y);x+=ctx.measureText(ch).width+spacing;}}
export function clockText(s) { const seconds=Math.floor(s.time+0.0001);return `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`; }
function crest(ctx,x,y,team,scale=1) {
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);const col=team===0?C.orange:C.blue;
  ctx.beginPath();ctx.moveTo(-18,-22);ctx.lineTo(18,-22);ctx.lineTo(18,4);ctx.quadraticCurveTo(15,18,0,24);ctx.quadraticCurveTo(-15,18,-18,4);ctx.closePath();ctx.fillStyle=col;ctx.fill();
  line(ctx,-8,-12,-8,12,C.ink,2);line(ctx,8,-12,8,12,C.ink,2);for(let y=-9;y<=10;y+=7)line(ctx,-11,y,11,y,C.ink,2);
  ctx.restore();
}
export function createRenderer(canvas) {
  const ctx=canvas.getContext('2d');
  const environment=document.createElement('canvas');environment.width=1600;environment.height=1000;
  const e=environment.getContext('2d'), rng=seeded(732);
  // Permanent depot architecture and hand-drawn turf are cached once.
  rect(e,0,0,1600,1000,'#111c1e');
  for(let x=35;x<1600;x+=120) {line(e,x,0,x,1000,'#192629',2);line(e,x+8,0,x+8,1000,'#0e1719',2);}
  rect(e,34,29,1532,124,'#162225',13);line(e,59,153,1541,153,'#39413a');
  // Reclaimed station canopy, girders and platform fascia.
  rect(e,66,178,1468,91,'#202a29',8);
  for(let x=92;x<1520;x+=150){line(e,x,179,x,255,'#4a4840',5);line(e,x,180,x+130,252,'#343a34',3);line(e,x+130,180,x,252,'#343a34',3);}
  rect(e,67,262,1466,13,'#b7965b');rect(e,67,275,1466,7,'#121c1b');
  rect(e,66,879,1468,82,'#202a29',6);rect(e,67,865,1466,13,'#b7965b');
  for(let y=205;y<256;y+=19) for(let x=92;x<1520;x+=14) {
    const col=['#be764c','#5d7778','#baa78a','#677065','#a5b5aa','#395058'][Math.floor(rng()*6)];
    rect(e,x-3,y+1,7,8,col,2);circle(e,x,y-2,3.5,['#b4a18a','#7e6958','#c9b695'][Math.floor(rng()*3)]);
  }
  for(let y=902;y<956;y+=19)for(let x=92;x<1520;x+=14){
    const col=['#ba794e','#6a7a75','#a99979','#668899','#c2875c'][Math.floor(rng()*5)];rect(e,x-3,y,7,8,col,2);circle(e,x,y-3,3.4,'#aa9278');
  }
  rect(e,74,249,206,23,'#292d29',2);spaced(e,'THE DEPOT END',91,265,11,'#e5be7e',1.9);
  rect(e,1271,249,255,23,'#292d29',2);spaced(e,'PLATFORM 05 · SIGNAL',1285,265,11,'#b5c8c2',1.3);
  // Old rails and sleepers sit safely outside the touchlines.
  for(const x of [90,1504]){for(let y=300;y<860;y+=19)rect(e,x-15,y,31,5,'#302c25');line(e,x-8,286,x-8,862,'#77705c',3);line(e,x+8,286,x+8,862,'#77705c',3);}
  rect(e,P.x-12,P.y-12,P.w+24,P.h+24,'#182c22',2);
  rect(e,P.x,P.y,P.w,P.h,C.grass);
  for(let i=0;i<10;i++)rect(e,P.x+P.w*i/10,P.y,P.w/10,P.h,i%2?'#385f40':'#33583b');
  for(let i=0;i<7000;i++) {const x=P.x+rng()*P.w,y=P.y+rng()*P.h;e.globalAlpha=0.05+rng()*.06;line(e,x,y,x+1+rng()*2,y-1,'#bdd297',1);}e.globalAlpha=1;
  const pitchGradient=e.createRadialGradient(800,560,70,800,560,700);pitchGradient.addColorStop(0,'#dbe4a209');pitchGradient.addColorStop(1,'#001a182c');rect(e,P.x,P.y,P.w,P.h,pitchGradient);
  e.strokeStyle='#e0e6c4b5';e.lineWidth=2;
  e.strokeRect(P.x,P.y,P.w,P.h);line(e,800,P.y,800,P.y+P.h,'#e0e6c4b5',2);
  circle(e,800,574,80,null,'#e0e6c4b5',2);circle(e,800,574,3,'#e0e6c4');
  for(const side of [0,1]){
    const x=side?P.x+P.w:P.x,sign=side?-1:1;
    e.strokeRect(sign===1?x:x-170,438,170,272);e.strokeRect(sign===1?x:x-65,501,65,146);
    circle(e,x+sign*125,574,3,'#e0e6c4');
    e.beginPath();e.arc(x+sign*125,574,64,side?-2.2:-0.94,side?2.2:0.94);e.stroke();
    for(const y of [P.y,P.y+P.h]){e.beginPath();e.arc(x,y,13,side?(y===P.y?Math.PI/2:Math.PI):y===P.y?0:-Math.PI/2,side?(y===P.y?Math.PI:Math.PI*1.5):y===P.y?Math.PI/2:0);e.stroke();}
  }
  // Industrial lamps, amber pools, and metal corner plates.
  for(const [x,y] of [[155,298],[1446,298],[155,848],[1446,848]]){
    const glow=e.createRadialGradient(x,y,3,x,y,160);glow.addColorStop(0,'#ffc36b25');glow.addColorStop(1,'#ffc36b00');rect(e,x-160,y-160,320,320,glow);
    rect(e,x-16,y-6,32,12,'#332d23',3);rect(e,x-12,y-3,24,5,'#f9ce80',2);
  }
  for(let x=300;x<1300;x+=240){rect(e,x,864,170,16,'#151f1d');spaced(e,'PLAY YOUR OWN LINE',x+9,875,9,'#aaad8e',1.2);}
  function net(s,side) {
    const mouthTop=pitchToScreen({x:0,y:FIELD.goalTop}).y,mouthBottom=pitchToScreen({x:0,y:FIELD.goalBottom}).y;
    const post=side?1410:190,back=side?1464:136;
    const active=(s.phase==='goal'||s.phase==='fulltime') && (s.ball.x<0||s.ball.x>1000) && ((s.ball.x>500)===!!side), bulge=active?12:0;
    ctx.save();ctx.fillStyle='#e9e4c609';ctx.beginPath();ctx.moveTo(post,mouthTop);ctx.lineTo(back+(side?bulge:-bulge),mouthTop+10);ctx.lineTo(back+(side?bulge:-bulge),mouthBottom-10);ctx.lineTo(post,mouthBottom);ctx.closePath();ctx.fill();
    for(let i=0;i<=8;i++)line(ctx,post,mouthTop+(mouthBottom-mouthTop)*i/8,back+(side?bulge:-bulge),mouthTop+10+(mouthBottom-mouthTop-20)*i/8,'#c1c8b044',1);
    for(let i=1;i<=6;i++){const t=i/6;line(ctx,post+(back-post)*t+(side?bulge:-bulge)*t,mouthTop+10*t,post+(back-post)*t+(side?bulge:-bulge)*t,mouthBottom-10*t,'#c1c8b044',1);}
    line(ctx,post,mouthTop,back,mouthTop+10,'#b1bab2',2);line(ctx,back,mouthTop+10,back,mouthBottom-10,'#b1bab2',2);line(ctx,back,mouthBottom-10,post,mouthBottom,'#b1bab2',2);
    line(ctx,post,mouthTop,post,mouthBottom,'#fbf8e2',5);circle(ctx,post,mouthTop,3,'#fff9df');circle(ctx,post,mouthBottom,3,'#fff9df');ctx.restore();
  }
  function drawPlayer(s,p,t) {
    const pos=pitchToScreen(p),selected=p.id===s.selected,orange=p.team===0;
    const moving=Math.hypot(p.vx,p.vy)>10;const gait=moving?Math.sin(t*13+p.id)*4:1;
    const jump=p.celebrate>0?Math.max(0,Math.sin(t*9+p.id))*7:0;
    circle(ctx,pos.x+3,pos.y+6,13,'#071a1760');
    if(selected){circle(ctx,pos.x,pos.y,22,null,'#ffcf7c',2);circle(ctx,pos.x,pos.y,26,null,'#ffcf7c25',1);}
    if(p.press>0)circle(ctx,pos.x,pos.y,25,null,'#ebbc6477',2);
    ctx.save();ctx.translate(pos.x,pos.y-jump);
    if(p.keeper&&p.dive>0){ctx.rotate(p.facing+Math.PI/2);ctx.scale(1.5,.7);}
    else ctx.rotate(p.facing+Math.PI/2);
    // Feet, dark shorts, two-tone shirts and pale sleeve stripes.
    rect(ctx,-8,-1,6,14+gait,'#111c23',2);rect(ctx,2,-1,6,14-gait,'#111c23',2);
    rect(ctx,-9,10+gait,7,4,orange?'#e8d8aa':'#b4d6e2',1);rect(ctx,2,10-gait,7,4,orange?'#e8d8aa':'#b4d6e2',1);
    const shirt=p.keeper?(orange?'#c8b867':'#d4bb78'):orange?'#d46d35':'#6eb8d6';
    if(p.celebrate>0){line(ctx,-8,-2,-17,-16,'#c99d7a',5);line(ctx,8,-2,17,-16,'#c99d7a',5);}
    else{line(ctx,-8,-4,-13,3+gait,'#c99d7a',5);line(ctx,8,-4,13,3-gait,'#c99d7a',5);}
    rect(ctx,-10,-9,20,16,shirt,4);rect(ctx,-9,-8,4,13,orange?'#ee9d5c':'#a0daed',2);
    line(ctx,-10,-5,-7,-5,'#eadcc0',2);line(ctx,7,-5,10,-5,'#eadcc0',2);
    circle(ctx,0,-7,6.1,'#d3ae89');ctx.beginPath();ctx.arc(0,-8,6.2,Math.PI,Math.PI*2);ctx.fillStyle='#332e26';ctx.fill();ctx.restore();
    // Compact stamina stays anchored in the grass rather than rotating with a player.
    rect(ctx,pos.x-15,pos.y+29,30,3,'#102b21',1);rect(ctx,pos.x-15,pos.y+29,30*p.stamina,3,p.stamina<.2?'#f28760':orange?'#eab17c':'#9bcdd4',1);
    text(ctx,String(p.number),pos.x,pos.y+22,10,'#f3edd7',700,'center');
    if(selected){text(ctx,'▼',pos.x,pos.y-33,13,C.orange,700,'center');}
  }
  function drawBall(s,t) {
    const b=s.ball,pos=pitchToScreen(b),z=b.z*.85;
    for(let i=0;i<b.trail.length;i++){
      const a=pitchToScreen(b.trail[i]);circle(ctx,a.x,a.y-b.trail[i].z*.85,2.5+i*.35,`rgba(244,237,204,${i/b.trail.length*.16})`);
    }
    ctx.save();ctx.translate(pos.x+4,pos.y+5);ctx.scale(1,.48);circle(ctx,0,0,8+z*.035,'#07130d90');ctx.restore();
    if(b.z>5)line(ctx,pos.x,pos.y-1,pos.x,pos.y-z+8,'#f6eac333',1);
    ctx.save();ctx.translate(pos.x,pos.y-z);ctx.rotate((b.x+b.y)*.025);circle(ctx,0,0,8.1,'#f9f8e6','#c6c9b6',1);
    ctx.fillStyle='#233030';ctx.beginPath();for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const x=Math.cos(a)*3.4,y=Math.sin(a)*3.4;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}ctx.closePath();ctx.fill();
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;line(ctx,Math.cos(a)*3.2,Math.sin(a)*3.2,Math.cos(a)*7,Math.sin(a)*7,'#62706a',.7);circle(ctx,Math.cos(a)*7,Math.sin(a)*7,1.8,'#233030');}ctx.restore();
  }
  function aimArrow(s,ui) {
    if(s.phase==='fulltime')return;
    const p=s.players[s.selected],a=pitchToScreen(p),aim=pitchToScreen(ui.aim);
    const angle=Math.atan2(aim.y-a.y,aim.x-a.x),len=clamp(distance(a,aim),55,145);
    const x=a.x+Math.cos(angle)*len,y=a.y+Math.sin(angle)*len;
    ctx.save();ctx.setLineDash([5,5]);line(ctx,a.x+Math.cos(angle)*30,a.y+Math.sin(angle)*30,x,y,'#f6d28b99',1.5);ctx.setLineDash([]);
    line(ctx,x,y,x-Math.cos(angle-.5)*10,y-Math.sin(angle-.5)*10,'#f6d28b',2);line(ctx,x,y,x-Math.cos(angle+.5)*10,y-Math.sin(angle+.5)*10,'#f6d28b',2);
    if(ui.charge>0){ctx.beginPath();ctx.arc(a.x,a.y,31,-Math.PI/2,-Math.PI/2+ui.charge*Math.PI*2);ctx.strokeStyle=ui.charge>.85?'#f5a665':'#ffe4a5';ctx.lineWidth=4;ctx.stroke();}
    ctx.restore();
  }
  function hud(s,ui) {
    crest(ctx,84,87,0,1.15);spaced(ctx,'SWITCHYARD',122,80,23,C.cream,3);spaced(ctx,'F C  /  THE NIGHT SHIFT',123,108,10,C.dim,2.8);
    // A station departure board becomes the scoreboard.
    rect(ctx,530,49,680,80,'#0f191b',8);rect(ctx,548,66,7,45,C.orange,2);rect(ctx,1185,66,7,45,C.blue,2);
    text(ctx,'DEPOT',578,99,25,C.cream,800);text(ctx,`${s.score[0]}–${s.score[1]}`,794,101,36,'#fff3d5',700,'center','monospace');text(ctx,'SIGNAL',863,99,25,C.cream,800);
    line(ctx,995,68,995,110,'#3a4540');text(ctx,clockText(s),1023,99,30,'#f3cc86',600,'left','monospace');
    circle(ctx,1264,73,3,C.orange);spaced(ctx,'DEPOT No. 05',1277,77,11,C.cream,1.6);
    text(ctx,'FIVE A SIDE  /  AFTER DARK',1262,103,10,C.dim,600);text(ctx,'P  PAUSE     M  SOUND',1262,125,10,C.dim,500);
    rect(ctx,68,165,94,24,C.orange,3);text(ctx,'LIVE MATCH',115,181,10,C.ink,800,'center');
    text(ctx,s.phase==='fulltime'?'FULL TIME':`${s.half===1?'FIRST':'SECOND'} HALF`,180,181,11,C.cream,700);
    text(ctx,'PLATFORM STANDS  /  HOME OF THE NIGHT SHIFT',800,181,10,'#9b9f8d',500,'center');
    text(ctx,`${ui.muted?'SOUND OFF':'SOUND ON'}   ·   ${direction(s,0)>0?'ATTACK →':'← ATTACK'}`,1531,181,10,C.dim,600,'right');
    // The short, persistent control strip leaves the pitch unobscured.
    rect(ctx,67,965,1466,32,'#152122',5);
    const hints=[['WASD','MOVE'],['SHIFT','SPRINT'],['LMB','PASS / TACKLE'],['RMB HOLD','SHOOT'],['SPACE','RUN / PRESS'],['E','SWITCH']];
    let x=90;for(const [key,label] of hints){const w=key.length*6.2+14;rect(ctx,x,973,w,17,'#344039',3);text(ctx,key,x+w/2,985,9,'#f3e5c7',700,'center');text(ctx,label,x+w+9,985,10,'#afbaae',500);x+=w+label.length*6+35;}
    text(ctx,'P  PAUSE',1509,985,10,'#d2ceb5',600,'right');
    if(s.bannerTime>0&&s.phase!=='fulltime'&&s.phase!=='title'){
      const goal=s.phase==='goal';const bannerWidth=goal?438:350;
      rect(ctx,800-bannerWidth/2,302,bannerWidth,43,goal?'#ebbd79':'#10241fe8',4);
      text(ctx,s.banner,800,329,goal?15:12,goal?'#202620':'#e3d9b8',750,'center');
    }
    if(s.phase==='play'){
      const p=s.players[s.selected],owner=s.players[s.ball.owner];const attacking=owner?.team===0||s.ball.flight?.team===0;
      rect(ctx,676,833,248,23,'#10271dd9',4);
      text(ctx,`${attacking?'IN POSSESSION':'WIN IT BACK'}  ·  No. ${p.number}`,800,849,10,attacking?'#e9be80':'#9ecfdf',700,'center');
    }
  }
  function wave(s,t) {
    if(s.phase!=='goal')return;
    const y=228;for(let i=0;i<46;i++){
      const x=(s.goalTeam===0?100:835)+i*14.5;const lift=6+Math.sin(i*.2+t*7)*3,col=s.goalTeam===0?C.orange:C.blue;
      line(ctx,x-3,y,x-6,y-lift,col,2);line(ctx,x+3,y,x+7,y-lift,col,2);
    }
  }
  function overlay(s,ui) {
    if(!['title','paused','fulltime'].includes(s.phase))return;
    if(s.phase==='fulltime'){
      // Keep every player and both goals visible after the final whistle.
      rect(ctx,420,202,760,65,'#162326f5',7);
      text(ctx,'FULL TIME  /  03:00',800,223,10,C.orange,700,'center');
      const headline=s.score[0]===s.score[1]?`A DRAW ${s.score[0]}–${s.score[1]}`:`${s.score[0]>s.score[1]?'DEPOT':'SIGNAL'} WINS ${Math.max(...s.score)}–${Math.min(...s.score)}`;
      text(ctx,headline,800,253,29,C.cream,800,'center');
      rect(ctx,265,881,1120,77,'#162326f5',7);
      const total=s.stats[0].possession+s.stats[1].possession||1,percent=Math.round(s.stats[0].possession/total*100);
      crest(ctx,306,919,0,.65);text(ctx,'MATCH STATS',333,912,11,C.cream,750);text(ctx,'DEPOT / SIGNAL',333,933,10,C.dim,500);
      [['SHOTS',`${s.stats[0].shots} / ${s.stats[1].shots}`],['SUCCESSFUL PASSES',`${s.stats[0].passes} / ${s.stats[1].passes}`],['POSSESSION',`${percent}% / ${100-percent}%`]].forEach(([label,value],i)=>{
        const x=555+i*205;line(ctx,x-90,897,x-90,943,'#3a4540');text(ctx,label,x,906,10,C.dim,600,'center');text(ctx,value,x,936,23,C.cream,600,'center','monospace');
      });
      button(ctx,ui,1111,899,250,43,'Play Again  →');return;
    }
    rect(ctx,67,282,1466,583,s.phase==='title'?'#0c1919c9':'#0c1919b0',4);
    rect(ctx,413,350,774,420,'#162326f7',12);rounded(ctx,413,350,774,420,12);ctx.strokeStyle='#75664a';ctx.lineWidth=1;ctx.stroke();
    if(s.phase==='title'){
      spaced(ctx,'FIVE A SIDE. ONE TRACK MIND.',524,397,12,C.orange,2.3);
      text(ctx,'SWITCHYARD FC',800,465,57,C.cream,800,'center');
      text(ctx,'Draw your route. Break their line.',800,506,23,'#cccfb7',400,'center');
      line(ctx,467,534,1133,534,'#465044');
      const columns=[['01','LURE','Move & sprint to pull defenders.'],['02','LINK','Aim a pass. Space sends a run.'],['03','FINISH','Hold right click. Release to shoot.']];
      columns.forEach(([n,title,desc],i)=>{const xx=466+i*229;text(ctx,n,xx,574,12,C.orange,700);text(ctx,title,xx+28,574,14,C.cream,750);text(ctx,desc,xx,603,12,C.dim,400);});
      button(ctx,ui,630,645,340,57,'KICK OFF  →');
      text(ctx,'2 × 90 SECONDS   ·   YOU ARE DEPOT   ·   NO EXTRA TIME',800,737,11,C.dim,600,'center');
    }else if(s.phase==='paused'){
      spaced(ctx,'THE NIGHT CAN WAIT',665,416,12,C.orange,2.3);text(ctx,'MATCH PAUSED',800,485,47,C.cream,800,'center');
      text(ctx,'Take a breath. Find the next passing lane.',800,532,17,C.dim,400,'center');
      button(ctx,ui,630,590,340,57,'RESUME MATCH  →');text(ctx,'P TO RESUME',800,690,11,C.dim,600,'center');

    }
  }
  function button(ctx,ui,x,y,w,h,label){ui.button={x,y,w,h};rect(ctx,x,y,w,h,C.orange,5);text(ctx,label,x+w/2,y+h/2+6,17,C.ink,800,'center');}
  return { draw(s,ui,t) {
    ctx.clearRect(0,0,1600,1000);ctx.drawImage(environment,0,0);
    net(s,0);net(s,1);
    // Every successful connection leaves one short-lived chalk route.
    for(const arc of s.arcs){const a=pitchToScreen(arc.from),b=pitchToScreen(arc.to);ctx.save();ctx.globalAlpha=clamp(arc.life/5.5,0,1)*.75;ctx.strokeStyle=arc.team===0?'#f8e1b6':'#b5ddeb';ctx.lineWidth=2.4;ctx.setLineDash([7,6]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo((a.x+b.x)/2-15,(a.y+b.y)/2-42,b.x,b.y);ctx.stroke();ctx.setLineDash([]);circle(ctx,a.x,a.y,5,null,'#f8e1b6',1);circle(ctx,b.x,b.y,6,null,'#f8e1b6',1);ctx.restore();}
    aimArrow(s,ui);s.players.slice().sort((a,b)=>a.y-b.y).forEach(p=>drawPlayer(s,p,t));drawBall(s,t);wave(s,t);hud(s,ui);ui.button=null;overlay(s,ui);
    // Corner flags make the scale of the depot unmistakable.
    for(const [x,y]of [[190,291],[1410,291],[190,857],[1410,857]]){line(ctx,x,y,x,y-20,'#ddd9b9',1.5);ctx.beginPath();ctx.moveTo(x,y-20);ctx.lineTo(x+12,y-16);ctx.lineTo(x,y-11);ctx.fillStyle='#e8ba66';ctx.fill();}
  }};
}
