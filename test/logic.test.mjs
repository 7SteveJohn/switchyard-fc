import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,passBall,shootBall,ballStep,staminaStep,stepMatch,goalDetection,advanceClock,direction,wallRun,tackle,stageScene} from '../game/src/logic.js';
function isolated() {
  const s=createMatch(7);s.phase='play';
  s.players.forEach((p,i)=>{p.x=100+i*75;p.y=450;p.cooldown=0;});
  return s;
}
test('a real pass travels and completes, transfers control and records chalk',()=>{
  const s=isolated();Object.assign(s.players[1],{x:300,y:200});Object.assign(s.players[2],{x:520,y:200});
  Object.assign(s.ball,{owner:1,x:300,y:200});
  assert.equal(passBall(s,{x:520,y:200}),true);assert.equal(s.ball.owner,null);
  ballStep(s,1/120);assert.ok(s.ball.x>300&&s.ball.x<520);
  for(let i=0;i<160&&s.ball.owner===null;i++)ballStep(s,1/120);
  assert.equal(s.ball.owner,2);assert.equal(s.selected,2);assert.equal(s.stats[0].passes,1);assert.equal(s.arcs.length,1);
});
test('a charged shot flies, scores, starts a celebration and a quick kickoff',()=>{
  const s=isolated();Object.assign(s.players[4],{x:850,y:205});Object.assign(s.players[5],{x:970,y:300});
  Object.assign(s.ball,{owner:4,x:850,y:205});
  assert.equal(shootBall(s,{x:1030,y:205},.85),true);assert.equal(s.stats[0].shots,1);
  ballStep(s,1/120);assert.ok(s.ball.z>4);
  for(let i=0;i<160&&s.phase==='play';i++)ballStep(s,1/120);
  assert.equal(s.score[0],1);assert.equal(s.phase,'goal');assert.ok(s.events.includes('goal'));
  for(let i=0;i<500;i++)stepMatch(s,1/120);
  assert.equal(s.phase,'play');assert.equal(s.players[s.ball.owner]?.team,1);
});
test('crossbar height and goal mouth constrain goals',()=>{
  assert.equal(goalDetection({x:1001,y:250,z:22}),1);
  assert.equal(goalDetection({x:-1,y:250,z:22}),-1);
  assert.equal(goalDetection({x:1001,y:180,z:22}),0);
  assert.equal(goalDetection({x:1001,y:250,z:70}),0);
});
test('a keeper can parry a shot behind for an attacking corner',()=>{
  const s=isolated();Object.assign(s.players[4],{x:850,y:260});Object.assign(s.players[5],{x:970,y:248});
  Object.assign(s.ball,{owner:4,x:850,y:260});shootBall(s,{x:1030,y:260},1);
  for(let i=0;i<200&&s.phase==='play';i++){
    for(const p of s.players)p.cooldown=Math.max(0,p.cooldown-1/120);
    ballStep(s,1/120);
  }
  assert.ok(s.events.includes('save'));assert.equal(s.phase,'corner');assert.equal(s.phaseTeam,0);
});
test('sprint exhausts a player; jogging restores stamina and speed',()=>{
  const p={stamina:1};for(let i=0;i<100;i++)staminaStep(p,.1,true);
  assert.equal(p.stamina,0);assert.equal(staminaStep(p,0,true),69);
  for(let i=0;i<100;i++)staminaStep(p,.1,false);
  assert.ok(p.stamina>.8);assert.equal(staminaStep(p,0,true),153);
});
test('throw-ins, corners and goal kicks award the correct restart',()=>{
  for(const [ball,phase,team]of [[{x:490,y:-2,lastTeam:0},'throw-in',1],[{x:1002,y:100,lastTeam:1},'corner',0],[{x:1002,y:100,lastTeam:0},'goal-kick',1]]){
    const s=isolated();Object.assign(s.ball,{owner:null,vx:0,vy:0,vz:0,z:0,...ball});ballStep(s,.01);
    assert.equal(s.phase,phase);assert.equal(s.phaseTeam,team);
    for(let i=0;i<160;i++)stepMatch(s,1/120);
    assert.equal(s.phase,'play');assert.equal(s.players[s.ball.owner].team,team);
  }
});
test('half-time changes ends; draws finish as draws',()=>{
  const s=createMatch();s.phase='play';s.time=89.99;
  const before=direction(s,0);advanceClock(s,.02);assert.equal(s.phase,'halftime');
  for(let i=0;i<600;i++)stepMatch(s,1/120);
  assert.equal(s.half,2);assert.equal(direction(s,0),-before);
  s.time=179.99;s.phase='play';advanceClock(s,.02);assert.equal(s.phase,'fulltime');assert.deepEqual(s.score,[0,0]);
});
test('a complete simulated match reaches 03:00 with finite state and real attacks',()=>{
  const s=createMatch(27);
  for(let i=0;i<60*420&&s.phase!=='fulltime';i++)stepMatch(s,1/60,{auto:true});
  assert.equal(s.phase,'fulltime');assert.equal(s.time,180);assert.equal(s.half,2);
  assert.ok(s.stats[0].shots+s.stats[1].shots>0);assert.ok(s.stats[0].passes+s.stats[1].passes>0);
  for(const p of s.players){assert.ok(Number.isFinite(p.x));assert.ok(p.stamina>=0&&p.stamina<=1);}
});
test('wall runs release the passer and pressing costs stamina',()=>{
  const s=isolated();Object.assign(s.ball,{owner:1,x:s.players[1].x,y:s.players[1].y});
  wallRun(s);assert.equal(s.queuedRun,true);passBall(s,s.players[2]);assert.equal(s.players[1].run,3);
  s.ball.owner=6;s.ball.flight=null;const before=s.players.filter(p=>p.team===0).reduce((n,p)=>n+p.stamina,0);
  wallRun(s);assert.ok(s.players.some(p=>p.press>0));assert.ok(s.players.filter(p=>p.team===0).reduce((n,p)=>n+p.stamina,0)<before);
});
test('a tackle has a timing cooldown and can recover possession',()=>{
  const s=isolated();Object.assign(s.players[1],{x:500,y:240});Object.assign(s.players[6],{x:514,y:240});Object.assign(s.ball,{owner:6,x:514,y:240});
  assert.equal(tackle(s,1),true);assert.equal(s.ball.owner,1);assert.equal(tackle(s,1),false);
});
test('seeded screenshot states render actual match objects',()=>{
  for(const name of ['cover','open','goal','fulltime']){
    const a=stageScene(name,7),b=stageScene(name,7);assert.deepEqual(a.score,b.score);assert.equal(a.players.length,10);assert.equal(a.ball.x,b.ball.x);
    if(name==='fulltime'){assert.equal(a.phase,'fulltime');assert.equal(a.time,180);assert.deepEqual(a.score,[2,1]);}
  }
});
