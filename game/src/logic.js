// Switchyard FC: deterministic match simulation, independent of the browser.
export const FIELD = { w: 1000, h: 500, goalTop: 193, goalBottom: 307 };
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function seeded(seed = 7) {
  let n = Number(seed) >>> 0;
  return () => { n += 0x6d2b79f5; let t = n; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function direction(s, team) { return (team === 0 ? 1 : -1) * (s.half === 1 ? 1 : -1) * (s.orientation || 1); }
export function createMatch(seed = 7) {
  const s = { rng: seeded(seed), seed, players: [], ball: { x: 500, y: 250, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTeam: 0, flight: null, trail: [] },
    score: [0, 0], time: 0, half: 1, phase: 'kickoff', delay: 1.7, phaseTeam: 0, selected: 1, elapsed: 0,
    stats: [{ shots: 0, passes: 0, possession: 0 }, { shots: 0, passes: 0, possession: 0 }], arcs: [], events: [],
    banner: 'DEPOT KICK-OFF', bannerTime: 2.8, lastPasser: null, queuedRun: false, aiTimer: 0, goalTeam: -1, chain: 0 };
  const homes = [[40, 250], [260, 250], [400, 105], [400, 395], [530, 250]];
  for (let team = 0; team < 2; team++) for (let i = 0; i < 5; i++) {
    s.players.push({ id: team * 5 + i, team, keeper: i === 0, number: [1, 4, 7, 8, 9][i], x: team ? 1000 - homes[i][0] : homes[i][0], y: homes[i][1],
      homeX: homes[i][0], homeY: homes[i][1], stamina: 1, vx: 0, vy: 0, facing: team ? Math.PI : 0, cooldown: 0, run: 0, press: 0, dive: 0, celebrate: 0 });
  }
  kickoff(s, 0);
  return s;
}
function announce(s, text, duration = 2) { s.banner = text; s.bannerTime = duration; }
function ballAt(s, p) { Object.assign(s.ball, { x: p.x, y: p.y, z: 0, vx: 0, vy: 0, vz: 0, owner: p.id, lastTeam: p.team, flight: null }); }
export function kickoff(s, team) {
  for (const p of s.players) {
    const d = direction(s, p.team);
    p.x = d === 1 ? p.homeX : 1000 - p.homeX;
    p.y = p.homeY; p.run = 0; p.press = 0; p.vx = p.vy = 0;
    if (!p.keeper) p.x = d === 1 ? Math.min(p.x, 470) : Math.max(p.x, 530);
  }
  const taker = s.players[team * 5 + 1]; taker.x = 500; taker.y = 250;
  ballAt(s, taker); s.phaseTeam = team; s.selected = 1; s.chain = 0;
}
export function staminaStep(p, dt, sprint) {
  p.stamina = clamp(p.stamina + dt * (sprint ? -0.155 : 0.087), 0, 1);
  return p.stamina < 0.12 ? 69 : sprint ? 153 : 105;
}
function moveToward(p, x, y, dt, sprint = false) {
  const dx = x - p.x, dy = y - p.y, len = Math.hypot(dx, dy);
  const speed = staminaStep(p, dt, sprint && len > 8);
  const step = Math.min(len, speed * dt);
  p.vx = len > 2 ? dx / len * speed : 0; p.vy = len > 2 ? dy / len * speed : 0;
  if (len > 1) { p.x += dx / len * step; p.y += dy / len * step; p.facing = Math.atan2(dy, dx); }
  p.x = clamp(p.x, 12, 988); p.y = clamp(p.y, 12, 488);
}
export function switchPlayer(s) {
  const candidates = s.players.filter(p => p.team === 0 && !p.keeper).sort((a, b) => distance(a, s.ball) - distance(b, s.ball));
  const next = candidates.find(p => p.id !== s.selected); if (next) s.selected = next.id;
}
export function wallRun(s) {
  const owner = s.players[s.ball.owner];
  if (owner?.team === 0 || s.ball.flight?.team === 0) {
    if (s.lastPasser !== null && s.elapsed - s.lastPasser.at < 4) {
      const p = s.players[s.lastPasser.id]; p.run = 3; announce(s, 'WALL PASS · RUNNER RELEASED', 1.8);
    } else { s.queuedRun = true; announce(s, 'PASS TO RELEASE YOUR RUN', 1.5); }
  } else {
    const p = s.players.filter(p => p.team === 0 && !p.keeper && p.id !== s.selected).sort((a, b) => distance(a, s.ball) - distance(b, s.ball))[0];
    if (p.stamina > 0.15) { p.press = 2.2; p.stamina = Math.max(0, p.stamina - 0.15); announce(s, 'PRESS CALLED · WATCH THE SPACE', 1.6); }
  }
}
export function tackle(s, id = s.selected) {
  const p = s.players[id], b = s.ball;
  if (p.cooldown > 0 || s.phase !== 'play') return false;
  p.cooldown = 0.8; p.stamina = Math.max(0, p.stamina - 0.055);
  if (b.owner !== null && s.players[b.owner].team !== p.team && distance(p, b) < 32) {
    const old = s.players[b.owner]; old.cooldown = 0.35; ballAt(s, p); s.chain = 0;
    s.events.push('tackle'); announce(s, p.team === 0 ? 'CLEAN TACKLE' : 'SIGNAL WIN IT BACK', 1); return true;
  }
  return false;
}
export function passBall(s, aim, id = s.ball.owner) {
  const p = s.players[id]; if (!p || s.ball.owner !== p.id || s.phase !== 'play') return false;
  const teammates = s.players.filter(q => q.team === p.team && q.id !== p.id && !q.keeper);
  const receiver = teammates.sort((a, b) => distance(a, aim) - distance(b, aim))[0];
  const target = receiver && distance(receiver, aim) < 100 ? { x: clamp(receiver.x + receiver.vx * 0.3, 10, 990), y: clamp(receiver.y + receiver.vy * 0.3, 10, 490) } : { x: aim.x, y: aim.y };
  const dx = target.x - p.x, dy = target.y - p.y, len = Math.max(1, Math.hypot(dx, dy));
  Object.assign(s.ball, { owner: null, x: p.x, y: p.y, z: 2, vx: dx / len * 455, vy: dy / len * 455, vz: 78,
    lastTeam: p.team, flight: { kind: 'pass', team: p.team, from: p.id, start: { x: p.x, y: p.y }, age: 0, target } });
  p.cooldown = 0.22; s.lastPasser = { id: p.id, at: s.elapsed };
  if (s.queuedRun) { p.run = 3; s.queuedRun = false; }
  if (p.team === 0 && receiver && distance(receiver, aim) < 100) s.selected = receiver.id;
  s.events.push('pass'); return true;
}
export function shootBall(s, aim, charge = 0.6, id = s.ball.owner) {
  const p = s.players[id]; if (!p || s.ball.owner !== p.id || s.phase !== 'play') return false;
  const power = clamp(charge, 0.1, 1), angle = Math.atan2(aim.y - p.y, aim.x - p.x) + (s.rng() - 0.5) * (p.stamina < 0.15 ? 0.26 : 0.018);
  const speed = 510 + power * 390;
  Object.assign(s.ball, { owner: null, x: p.x, y: p.y, z: 4, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    vz: 48 + power * 48, lastTeam: p.team, flight: { kind: 'shot', team: p.team, from: p.id, age: 0 } });
  p.cooldown = 0.35; s.stats[p.team].shots++; s.events.push('shot'); return true;
}
export function goalDetection(b) {
  if ((b.x < 0 || b.x > FIELD.w) && b.y > FIELD.goalTop && b.y < FIELD.goalBottom && b.z < 61) return b.x > FIELD.w ? 1 : -1;
  return 0;
}
export function scoreGoal(s, team) {
  s.score[team]++; s.goalTeam = team; s.phase = 'goal'; s.delay = 2.7; s.phaseTeam = 1 - team;
  s.ball.owner = null; s.ball.vx = s.ball.vy = s.ball.vz = 0; s.ball.z = 0;
  s.ball.x = s.ball.x > 500 ? 1046 : -46;
  s.ball.y = clamp(s.ball.y, 202, 298);
  for (const p of s.players) if (p.team === team) p.celebrate = 2.7;
  announce(s, s.chain >= 3 ? 'GOAL — THREE-PASS MOVE' : team === 0 ? 'GOAL — DEPOT ERUPTS' : 'GOAL — SIGNAL STRIKES', 2.7); s.events.push('goal');
}
function deadBall(s, kind, team, x, y) {
  s.phase = kind; s.delay = 1.25; s.phaseTeam = team; s.restart = { x, y };
  s.ball.owner = null; s.ball.x = x; s.ball.y = y; s.ball.z = 0; s.ball.vx = s.ball.vy = s.ball.vz = 0; s.ball.flight = null;
  announce(s, `${team === 0 ? 'DEPOT' : 'SIGNAL'} ${kind.toUpperCase().replace('-', ' ')}`, 2);
}
export function ballStep(s, dt) {
  const b = s.ball;
  if (b.owner !== null) {
    const p = s.players[b.owner]; b.x = p.x + Math.cos(p.facing) * 13; b.y = p.y + Math.sin(p.facing) * 13; b.z = 0; b.lastTeam = p.team; boundaryStep(s); return;
  }
  const old = { x: b.x, y: b.y };
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz -= 190 * dt;
  if (b.z < 0) { b.z = 0; b.vz = -b.vz * 0.28; if (b.vz < 8) b.vz = 0; }
  const drag = Math.exp(-(b.z > 0 ? 0.23 : 0.8) * dt); b.vx *= drag; b.vy *= drag;
  if (b.flight) b.flight.age += dt;
  // Swept catches prevent fast shots tunnelling through the keeper.
  const sx = b.x - old.x, sy = b.y - old.y, denom = sx * sx + sy * sy;
  const candidates = s.players.filter(p => p.cooldown <= 0).sort((a, c) => distance(a, b) - distance(c, b));
  for (const p of candidates) {
    const t = denom ? clamp(((p.x - old.x) * sx + (p.y - old.y) * sy) / denom, 0, 1) : 0;
    const near = Math.hypot(p.x - old.x - sx * t, p.y - old.y - sy * t);
    const fastShot = b.flight?.kind === 'shot';
    if (near < (p.keeper ? 21 : fastShot ? 10 : 19) && b.z < (p.keeper ? 49 : 22)) {
      const flight = b.flight;
      if (flight?.from === p.id && flight.age < 0.4) continue;
      // A fingertip save changes the ball's last touch and can concede a corner.
      if (p.keeper && fastShot && flight.team !== p.team && near > 10) {
        const speed = Math.hypot(b.vx, b.vy);
        b.vx *= 0.28; b.vy = Math.sign(b.y - p.y || 1) * Math.max(300, speed * 0.55);
        b.vz = 35; b.lastTeam = p.team; b.flight = null;
        p.cooldown = 0.55; p.dive = 0.6; s.chain = 0;
        s.events.push('save'); announce(s, 'PALMED AWAY', 1); return;
      }
      if (flight?.kind === 'pass' && flight.team === p.team && flight.from !== p.id) {
        s.stats[p.team].passes++; s.chain++;
        s.arcs.push({ from: flight.start, to: { x: p.x, y: p.y }, life: 5.5, team: p.team });
        s.arcs = s.arcs.slice(-3); s.events.push('receive');
        if (p.team === 0) s.selected = p.id;
      } else if (flight && flight.team !== p.team) s.chain = 0;
      ballAt(s, p); if (p.keeper) { p.cooldown = 0.4; s.events.push('save'); announce(s, 'KEEPER GATHERS', 1); } return;
    }
  }
  boundaryStep(s);
}
function boundaryStep(s) {
  const b = s.ball;
  const goal = goalDetection(b);
  if (goal) { const team = direction(s, 0) === goal ? 0 : 1; scoreGoal(s, team); return; }
  if (b.y < 0 || b.y > 500) { deadBall(s, 'throw-in', 1 - b.lastTeam, clamp(b.x, 20, 980), clamp(b.y, 0, 500)); return; }
  if (b.x < 0 || b.x > 1000) {
    const side = b.x > 500 ? 1 : -1;
    const defending = direction(s, 0) === side ? 1 : 0;
    if (b.lastTeam === defending) deadBall(s, 'corner', 1 - defending, side > 0 ? 992 : 8, b.y < 250 ? 8 : 492);
    else deadBall(s, 'goal-kick', defending, side > 0 ? 955 : 45, 250);
  }
}
function laneRisk(s, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy;
  return s.players.filter(p => p.team !== a.team).reduce((risk, p) => {
    const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / Math.max(1, len), 0, 1);
    const d = Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
    return risk + (d < 65 ? (65 - d) * 1.5 : 0);
  }, 0);
}
function aiStep(s, dt, input) {
  const b = s.ball, owner = s.players[b.owner], owningTeam = owner?.team ?? b.flight?.team ?? b.lastTeam;
  const chasers = [0, 1].map(team => s.players.filter(p => p.team === team && !p.keeper && !(team === 0 && p.id === s.selected)).sort((a, c) => distance(a, b) - distance(c, b))[0]);
  s.aiTimer -= dt;
  for (const p of s.players) {
    const d = direction(s, p.team), ownGoal = d === 1 ? 30 : 970, attack = p.team === owningTeam;
    p.cooldown = Math.max(0, p.cooldown - dt); p.run = Math.max(0, p.run - dt); p.press = Math.max(0, p.press - dt); p.dive = Math.max(0, p.dive - dt);
    if (p.keeper) {
      if (b.flight?.kind === 'shot' && b.flight.team !== p.team && Math.abs(b.x - ownGoal) < 300) p.dive = 0.5;
      moveToward(p, ownGoal, clamp(b.y + (b.vy || 0) * 0.14, 200, 300), dt * 0.7);
      if (owner?.id === p.id && s.aiTimer < 0) {
        const q = s.players.filter(q => q.team === p.team && !q.keeper).sort((a, c) => laneRisk(s, p, a) - laneRisk(s, p, c))[0];
        passBall(s, q, p.id); s.aiTimer = 0.6;
      }
      continue;
    }
    if (p.team === 0 && p.id === s.selected && !input.auto) {
      const mx = input.mx || 0, my = input.my || 0, len = Math.hypot(mx, my);
      if (len) moveToward(p, p.x + mx / len * 100, p.y + my / len * 100, dt, input.sprint);
      else { p.vx = p.vy = 0; staminaStep(p, dt, false); }
      if (owner?.id === p.id && input.aim) p.facing = Math.atan2(input.aim.y - p.y, input.aim.x - p.x);
      continue;
    }
    if (owner?.id === p.id) {
      const pressure = Math.min(...s.players.filter(q => q.team !== p.team).map(q => distance(q, p)));
      const goalX = d === 1 ? 1018 : -18;
      if (s.aiTimer < 0 && Math.abs(p.x - goalX) < 285 && Math.abs(p.y - 250) < 155) {
        shootBall(s, { x: goalX, y: 250 + (s.rng() - 0.5) * 89 }, 0.6, p.id); s.aiTimer = 0.7;
      } else if (s.aiTimer < 0 && (pressure < 110 || p.keeper || s.rng() < dt * 0.7)) {
        const q = s.players.filter(q => q.team === p.team && !q.keeper && q.id !== p.id)
          .sort((a, c) => (d * c.x - laneRisk(s, p, c) * 3 - distance(p, c) * 0.12) - (d * a.x - laneRisk(s, p, a) * 3 - distance(p, a) * 0.12))[0];
        if (q && distance(p, q) > 65) { passBall(s, q, p.id); s.aiTimer = 0.7; }
      }
      moveToward(p, p.x + d * 90, p.y + (250 - p.y) * 0.35, dt, pressure < 65 && p.stamina > 0.3);
    } else if (p.run > 0) {
      moveToward(p, p.x + d * 220, p.y + (250 - p.y) * 0.1, dt, true);
    } else if ((!attack && (chasers[p.team]?.id === p.id || p.press > 0)) || (!owner && chasers[p.team]?.id === p.id)) {
      moveToward(p, b.x + (b.vx || 0) * 0.1, b.y + (b.vy || 0) * 0.1, dt, p.press > 0);
      if (owner && owner.team !== p.team && distance(p, b) < 29 && p.cooldown === 0) tackle(s, p.id);
    } else {
      const base = d === 1 ? p.homeX : 1000 - p.homeX;
      const push = attack ? d * 130 : -d * 90;
      const follow = (b.x - 500) * 0.27;
      let tx = clamp(base + push + follow, 85, 915), ty = clamp(p.homeY + (b.y - 250) * 0.18, 55, 445);
      // A press vacates its marker; support runners occupy that lane.
      if (attack && p.number === 9) { tx = clamp(b.x + d * 165, 100, 920); ty = 250 + (b.y < 250 ? 90 : -90); }
      moveToward(p, tx, ty, dt);
    }
  }
}
export function advanceClock(s, dt) {
  s.time = Math.min(180, s.time + dt);
  if (s.half === 1 && s.time >= 90) {
    s.time = 90; s.phase = 'halftime'; s.delay = 3.4; announce(s, 'HALF TIME — SWITCHING ENDS', 3.4); s.events.push('whistle');
  } else if (s.half === 2 && s.time >= 180) {
    s.time = 180; s.phase = 'fulltime'; announce(s, 'FULL TIME', 100); s.events.push('whistle');
  }
}
export function stepMatch(s, dt, input = {}) {
  if (s.phase === 'fulltime' || s.phase === 'paused' || s.phase === 'title') return;
  dt = Math.min(dt, 0.05); s.elapsed += dt; s.bannerTime = Math.max(0, s.bannerTime - dt);
  for (const arc of s.arcs) arc.life -= dt; s.arcs = s.arcs.filter(a => a.life > 0);
  for (const p of s.players) p.celebrate = Math.max(0, p.celebrate - dt);
  if (s.phase !== 'play') {
    s.delay -= dt;
    if (s.delay <= 0) {
      if (s.phase === 'halftime') { s.half = 2; kickoff(s, 1); s.phase = 'kickoff'; s.delay = 1.4; announce(s, 'SECOND HALF · DEPOT ATTACK LEFT', 2.4); }
      else if (s.phase === 'goal') { kickoff(s, s.phaseTeam); s.phase = 'kickoff'; s.delay = 1.2; announce(s, 'KICK-OFF', 1.2); }
      else if (s.phase === 'kickoff') { s.phase = 'play'; }
      else {
        const p = s.phase === 'goal-kick' ? s.players[s.phaseTeam * 5] : s.players.filter(p => p.team === s.phaseTeam && !p.keeper).sort((a, b) => distance(a, s.restart) - distance(b, s.restart))[0];
        p.x = clamp(s.restart.x, 14, 986); p.y = clamp(s.restart.y, 14, 486); ballAt(s, p);
        if (p.team === 0 && !p.keeper) s.selected = p.id;
        s.phase = 'play'; s.aiTimer = 0.2;
      }
    }
    return;
  }
  advanceClock(s, dt); if (s.phase !== 'play') return;
  const owner = s.players[s.ball.owner]; if (owner) s.stats[owner.team].possession += dt;
  aiStep(s, dt, input); ballStep(s, dt);
  s.ball.trail.push({ x: s.ball.x, y: s.ball.y, z: s.ball.z }); if (s.ball.trail.length > 9) s.ball.trail.shift();
}
export function stageScene(name, seed = 7) {
  const s = createMatch(seed); s.phase = 'play'; s.delay = 0; s.bannerTime = 0;
  const cover = [[48,250],[330,330],[455,120],[650,385],[830,230],[968,270],[830,345],[720,140],[575,290],[370,205]];
  const open = [[45,250],[335,330],[580,125],[470,395],[675,245],[955,250],[660,345],[560,175],[775,110],[780,405]];
  (name === 'open' ? open : cover).forEach(([x,y], i) => Object.assign(s.players[i], { x, y, facing: i < 5 ? -0.15 : 3.1, stamina: 0.48 + s.rng() * 0.5 }));
  s.half = name === 'open' ? 1 : 2;
  // These second-half scenes stage a match that began at the opposite end.
  s.orientation = name === 'open' ? 1 : -1;
  s.score = name === 'open' ? [0,0] : [1,1]; s.time = name === 'open' ? 38 : 163; s.elapsed = 80;
  s.stats = [{shots:7,passes:18,possession:98},{shots:5,passes:13,possession:72}];
  s.selected = name === 'open' ? 2 : 4;
  s.arcs = [{from:{x:455,y:120},to:{x:650,y:385},life:3.2,team:0},{from:{x:650,y:385},to:{x:830,y:230},life:5,team:0}];
  s.chain = 3;
  if (name === 'open') {
    s.arcs = [{from:{x:180,y:240},to:{x:335,y:330},life:2.4,team:0}];
    Object.assign(s.ball,{owner:1,x:335,y:330}); passBall(s,{x:580,y:125}); s.ball.x=490; s.ball.y=200;s.ball.z=17;
    s.ball.trail=Array.from({length:9},(_,i)=>({x:451+i*4.8,y:233-i*4,z:14+i*.35}));
  } else {
    Object.assign(s.ball,{owner:4,x:830,y:230}); shootBall(s,{x:1020,y:212},0.85);
    Object.assign(s.ball,{x:913,y:219,z:27}); s.players[5].dive=0.7;s.players[5].facing=-2.7;
    s.ball.trail=Array.from({length:9},(_,i)=>({x:860+i*6,y:225-i*.7,z:17+i}));
    if(name==='goal'||name==='fulltime') {
      s.ball.x=1020;s.ball.y=219;scoreGoal(s,0);s.time=164;
      if(name==='fulltime'){s.phase='fulltime';s.time=180;s.banner='FULL TIME';}
    }
  }
  s.events=[]; return s;
}
