import {createMatch,stepMatch,passBall,shootBall,tackle,switchPlayer,wallRun,stageScene,clamp} from './logic.js';
import {createRenderer,screenToPitch} from './render.js';
import {createAudio} from './audio.js';
const canvas=document.querySelector('canvas');
const renderer=createRenderer(canvas),sound=createAudio();
const params=new URLSearchParams(location.search),seed=Number(params.get('seed')||7);
const scene=params.get('shot');let staged=['cover','open','goal','fulltime'].includes(scene);
let state=staged?stageScene(scene,seed):createMatch(seed);
if(!staged)state.phase='title';
const ui={aim:scene==='open'?{x:650,y:110}:{x:1010,y:218},charge:0,muted:false,button:null};
const keys=new Set();let charging=false,chargingPlayer=null,chargeStart=0,previous=performance.now(),accumulator=0,pausePhase='play';
const accessButton=document.querySelector('#action');
function changeAction(){
  const labels={title:'Kick off',paused:'Resume match',fulltime:'Play Again'};
  accessButton.hidden=!labels[state.phase];accessButton.textContent=labels[state.phase]||'';
  if(ui.button){const r=canvas.getBoundingClientRect(),b=ui.button;Object.assign(accessButton.style,{left:`${r.left+b.x*r.width/1600}px`,top:`${r.top+b.y*r.height/1000}px`,width:`${b.w*r.width/1600}px`,height:`${b.h*r.height/1000}px`});}
}
function startAction(){
  sound.init();
  if(state.phase==='paused')state.phase=pausePhase;
  else{state=createMatch(seed);staged=false;sound.play('whistle');}
  charging=false;ui.charge=0;keys.clear();changeAction();
}
function togglePause(){if(state.phase==='title'||state.phase==='fulltime')return;
  if(state.phase==='paused')state.phase=pausePhase;else{pausePhase=state.phase;state.phase='paused';}
  charging=false;ui.charge=0;keys.clear();changeAction();
}
function coordinates(event){const r=canvas.getBoundingClientRect();return{x:(event.clientX-r.left)*1600/r.width,y:(event.clientY-r.top)*1000/r.height};}
function active(){return state.phase==='play'&&!staged;}
canvas.addEventListener('mousemove',e=>{const p=coordinates(e);ui.aim=screenToPitch(p.x,p.y);});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('mousedown',e=>{
  sound.init();const p=coordinates(e);
  if(ui.button&&e.button===0){const b=ui.button;if(p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h){startAction();return;}}
  if(staged&&state.phase!=='fulltime'){state=createMatch(seed);staged=false;return;}
  if(!active())return;
  ui.aim=screenToPitch(p.x,p.y);
  if(e.button===0){if(state.players[state.ball.owner]?.team===0)passBall(state,ui.aim);else tackle(state);}
  if(e.button===2&&state.players[state.ball.owner]?.team===0){charging=true;chargingPlayer=state.ball.owner;chargeStart=performance.now();}
});
window.addEventListener('mouseup',e=>{if(e.button===2&&charging){if(active()&&state.ball.owner===chargingPlayer&&state.players[state.ball.owner]?.team===0)shootBall(state,ui.aim,clamp((performance.now()-chargeStart)/1000,.1,1));charging=false;ui.charge=0;}});
window.addEventListener('keydown',e=>{
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  if(e.repeat)return;
  keys.add(e.code);
  if(e.code==='KeyP'||e.code==='Escape')togglePause();
  if(e.code==='KeyM'){sound.init();ui.muted=sound.toggle();}
  if((e.code==='Enter'||e.code==='Space')&&['title','fulltime'].includes(state.phase)){e.preventDefault();startAction();return;}
  if(e.code==='Enter'&&state.phase==='paused'){e.preventDefault();startAction();return;}
  if(active()&&e.code==='KeyE')switchPlayer(state);
  if(active()&&e.code==='Space')wallRun(state);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();if(!staged&&state.phase!=='paused'&&state.phase!=='title'&&state.phase!=='fulltime')togglePause();});
accessButton.addEventListener('click',startAction);
function frame(now){
  const dt=Math.min((now-previous)/1000,.08);previous=now;
  if(charging&&state.ball.owner!==chargingPlayer){charging=false;ui.charge=0;}
  if(charging)ui.charge=clamp((now-chargeStart)/1000,0,1);
  if(!staged){
    accumulator+=dt;
    while(accumulator>=1/120){
      stepMatch(state,1/120,{mx:(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),my:(keys.has('KeyS')?1:0)-(keys.has('KeyW')?1:0),sprint:keys.has('ShiftLeft')||keys.has('ShiftRight'),aim:ui.aim});
      accumulator-=1/120;
    }
  }
  for(const event of state.events)sound.play(event);state.events.length=0;
  renderer.draw(state,ui,staged?1.2:now/1000);changeAction();
  document.querySelector('#score').textContent=`DEPOT ${state.score[0]}–${state.score[1]} SIGNAL`;
  requestAnimationFrame(frame);
}
changeAction();requestAnimationFrame(frame);
// A read-only state snapshot helps local smoke tests inspect the actual match.
window.switchyard={snapshot:()=>({phase:state.phase,time:state.time,half:state.half,score:[...state.score],selected:state.selected,owner:state.ball.owner,ball:{x:state.ball.x,y:state.ball.y,z:state.ball.z},stats:structuredClone(state.stats)})};
