let mapImg; const OVS = 0.2; // overview map: px per metre
let DIST = [], LABELS = [];
function buildMap(ov, mr) {
  const W = Math.round((BX1 - BX0) * OVS), Hh = Math.round((BZ1 - BZ0) * OVS), c = cv(W, Hh), g = c.getContext('2d');
  g.fillStyle = '#20252b'; g.fillRect(0, 0, W, Hh); g.setTransform(OVS, 0, 0, OVS, -BX0 * OVS, -BZ0 * OVS);
  for (const [pg, k] of ov.a.concat(BIG.map(b => b.e))) { const col = MAPCOL[k]; if (!col) continue; g.beginPath(); for (const r of ringsM(pg)) { g.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1]); g.closePath(); } g.fillStyle = col; g.fill('evenodd'); }
  g.lineCap = g.lineJoin = 'round';
  for (const [f, col, minW] of [[k => k === 7, '#4f5358', 5], [k => k === 2 || k === 3, '#5f6772', 7], [k => k === 1, '#8c95a1', 12], [k => k === 0, '#c9cfd8', 16]]) {
    g.strokeStyle = col; for (const [l, k, w] of mr.roads) { if (!f(k)) continue; g.lineWidth = Math.max(w, minW); g.beginPath(); g.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); g.stroke(); } }
  mapImg = c;
  // street-name anchors on the longest straight piece of each named street, one per ~700 m
  const byName = new Map();
  for (const [l, k, w, ni] of mr.roads) { if (ni < 0) continue; let best = 0, bi = 0; for (let i = 0; i < l.length - 2; i += 2) { const L = Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]); if (L > best) { best = L; bi = i; } } if (best < 60) continue;
    const x = (l[bi] + l[bi + 2]) / 2, z = (l[bi + 1] + l[bi + 3]) / 2, prev = byName.get(ni) || []; if (prev.some(p => Math.hypot(p[0] - x, p[1] - z) < 700)) continue; prev.push([x, z]); byName.set(ni, prev);
    let a = Math.atan2(l[bi + 3] - l[bi + 1], l[bi + 2] - l[bi]); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI; LABELS.push([mr.names[ni], x, z, a, k, best]); }
  LABELS.sort((p, q) => p[4] - q[4] || q[5] - p[5]);
}
function districtAt(x, z) { for (const d of DIST) if (x > d.bb[0] && x < d.bb[2] && z > d.bb[1] && z < d.bb[3] && inRings(d.rm, x, z)) return d.n; return 'Kaunas'; }
let waypoint = null; const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 400, 16, 1, true).translate(0, 200, 0), new THREE.MeshBasicMaterial({ color: 0xe8508a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.visible = false; scene.add(beam);
function drawWorld(g, cx, cz, s, hw, hh) { // overview + detailed tiles of loaded chunks, in a context already centred on (cx, cz)
  const vx0 = cx - hw / s, vz0 = cz - hh / s, vx1 = cx + hw / s, vz1 = cz + hh / s;
  const ax0 = Math.max(vx0, BX0), az0 = Math.max(vz0, BZ0), ax1 = Math.min(vx1, BX1), az1 = Math.min(vz1, BZ1);
  if (ax1 > ax0 && az1 > az0) g.drawImage(mapImg, (ax0 - BX0) * OVS, (az0 - BZ0) * OVS, (ax1 - ax0) * OVS, (az1 - az0) * OVS, (ax0 - cx) * s, (az0 - cz) * s, (ax1 - ax0) * s, (az1 - az0) * s);
  if (s > 0.3) for (const C of chunks.values()) { const x0 = C.cx * CH, z0 = C.cz * CH; if (!C.tile || x0 > vx1 || x0 + CH < vx0 || z0 > vz1 || z0 + CH < vz0) continue; g.drawImage(C.tile, (x0 - cx) * s, (z0 - cz) * s, CH * s + 0.5, CH * s + 0.5); }
}
function drawRadar() {
  const c = $('radar'), g = c.getContext('2d'), R = c.width / 2, zoom = 1.6; // px per metre
  g.save(); g.clearRect(0, 0, c.width, c.height); g.beginPath(); g.arc(R, R, R, 0, 7); g.clip(); g.fillStyle = '#1b2026'; g.fillRect(0, 0, c.width, c.height);
  g.translate(R, R); g.rotate(player.yaw); drawWorld(g, player.x, player.z, zoom, R * 1.42, R * 1.42); g.restore();
  g.save(); g.translate(R, R);
  if (waypoint) { const dx = waypoint[0] - player.x, dz = waypoint[1] - player.z, cs = Math.cos(player.yaw), sn = Math.sin(player.yaw); let rx = (dx * cs - dz * sn) * zoom, rz = (dx * sn + dz * cs) * zoom; const d = Math.hypot(rx, rz), lim = R - 14; if (d > lim) { rx *= lim / d; rz *= lim / d; } g.fillStyle = '#e8508a'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(rx, rz, 11, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = '#f2c14e'; g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -16); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.stroke(); g.fill();
  const nx = Math.sin(player.yaw) * (R - 18), nz = -Math.cos(player.yaw) * (R - 18); g.font = '700 26px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 4; g.strokeText('N', nx, nz); g.fillText('N', nx, nz);
  g.restore(); g.beginPath(); g.arc(R, R, R - 3, 0, 7); g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.65)'; g.stroke();
}
let mapOpen = false; const MV = { x: 0, z: 0, s: 1 };
function toggleMap() { mapOpen = !mapOpen; $('map').classList.toggle('on', mapOpen); if (mapOpen) { if (document.pointerLockElement) document.exitPointerLock(); MV.x = player.x; MV.z = player.z; MV.s = 0.8; drawMap(); } }
function drawMap() {
  const c = $('mapc'), dpr = Math.min(devicePixelRatio, 2), Wv = innerWidth, Hv = innerHeight; c.width = Wv * dpr; c.height = Hv * dpr; const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#14181d'; g.fillRect(0, 0, Wv, Hv);
  const s = MV.s, sx = x => Wv / 2 + (x - MV.x) * s, sz = z => Hv / 2 + (z - MV.z) * s;
  g.save(); g.translate(Wv / 2, Hv / 2); g.imageSmoothingQuality = 'high'; drawWorld(g, MV.x, MV.z, s, Wv / 2, Hv / 2); g.restore();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  // street names, skipping any that would overlap
  if (s > 0.28) { const occ = new Set(); g.font = `600 ${s > 1.5 ? 15 : 13}px Barlow, sans-serif`; g.lineWidth = 4; g.strokeStyle = 'rgba(20,24,28,.85)'; g.fillStyle = '#e8e4da';
    for (const [name, x, z, a, k] of LABELS) { if (k === 1 && s < 0.55) continue; const X = sx(x), Z = sz(z); if (X < -100 || X > Wv + 100 || Z < -20 || Z > Hv + 20) continue;
      const w = g.measureText(name).width, cells = []; for (let t = -w / 2; t <= w / 2; t += 40) cells.push(Math.floor((X + Math.cos(a) * t) / 44) + ',' + Math.floor((Z + Math.sin(a) * t) / 22)); if (cells.some(q => occ.has(q))) continue; cells.forEach(q => occ.add(q));
      g.save(); g.translate(X, Z); g.rotate(a); g.strokeText(name, 0, 0); g.fillText(name, 0, 0); g.restore(); } }
  // district names
  if (s < 1.6) { g.font = `italic 700 ${Math.round(clamp(20 + s * 24, 20, 40))}px "Barlow Condensed", sans-serif`; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.6)'; g.fillStyle = 'rgba(255,255,255,.85)';
    for (const d of DIST) { const X = sx(d.c[0]), Z = sz(d.c[1]); g.strokeText(d.n.toUpperCase(), X, Z); g.fillText(d.n.toUpperCase(), X, Z); } }
  if (waypoint) { const x = sx(waypoint[0]), z = sz(waypoint[1]); g.strokeStyle = 'rgba(232,80,138,.9)'; g.setLineDash([8, 8]); g.lineWidth = 3; g.beginPath(); g.moveTo(sx(player.x), sz(player.z)); g.lineTo(x, z); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#e8508a'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, z); g.arc(x, z - 22, 12, Math.PI * 0.75, Math.PI * 2.25); g.closePath(); g.fill(); g.stroke(); }
  g.save(); g.translate(sx(player.x), sz(player.z)); g.rotate(-player.yaw); g.fillStyle = '#f2c14e'; g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -14); g.lineTo(10, 11); g.lineTo(0, 5); g.lineTo(-10, 11); g.closePath(); g.stroke(); g.fill(); g.restore();
  // scale bar
  const m = [50, 100, 200, 500, 1000, 2000, 5000].find(v => v * s >= 70) || 5000, px = m * s; g.textAlign = 'left'; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(20, Hv - 46, px + 20, 28); g.fillStyle = '#fff'; g.fillRect(30, Hv - 30, px, 3); g.font = '600 13px Barlow'; g.fillText(m >= 1000 ? m / 1000 + ' km' : m + ' m', 34, Hv - 38);
}
{
  const c = $('mapc'); let dragM = null, moved = 0;
  c.addEventListener('mousedown', e => { dragM = [e.clientX, e.clientY]; moved = 0; });
  addEventListener('mousemove', e => { if (!dragM || !mapOpen) return; const dx = e.clientX - dragM[0], dy = e.clientY - dragM[1]; moved += Math.abs(dx) + Math.abs(dy); MV.x -= dx / MV.s; MV.z -= dy / MV.s; dragM = [e.clientX, e.clientY]; drawMap(); });
  addEventListener('mouseup', e => { if (dragM && mapOpen && moved < 5 && e.button === 0 && e.target === c) { waypoint = [MV.x + (e.clientX - innerWidth / 2) / MV.s, MV.z + (e.clientY - innerHeight / 2) / MV.s]; drawMap(); } dragM = null; });
  c.addEventListener('contextmenu', e => { e.preventDefault(); waypoint = null; drawMap(); });
  c.addEventListener('wheel', e => { e.preventDefault(); const k = Math.exp(-e.deltaY * 0.0015), wx = MV.x + (e.clientX - innerWidth / 2) / MV.s, wz = MV.z + (e.clientY - innerHeight / 2) / MV.s; MV.s = clamp(MV.s * k, 0.03, 6); MV.x = wx - (e.clientX - innerWidth / 2) / MV.s; MV.z = wz - (e.clientY - innerHeight / 2) / MV.s; drawMap(); }, { passive: false });
  $('radarWrap').addEventListener('click', () => toggleMap());
  $('flyBtn').addEventListener('click', e => { toggleFly(); e.currentTarget.blur(); });
  $('goldBtn').addEventListener('click', e => { const s = $('hour'); s.value = 20.03; s.dispatchEvent(new Event('input')); e.currentTarget.blur(); }); // the hour at which the sun stands 14 degrees high
  $('dsel').addEventListener('change', e => {
    const target=e.target.value;
    if(target==='front'||target==='roof'||target==='basin') visitBasilica(target);
    else if(['vbridge','vbridge-path','vbridge-air','aleksotas','aleksotas-air'].includes(target))visitAleksotas(target);
    else if(target.startsWith('fire'))visitFire(target);
    else if(target.startsWith('science'))visitScience(target);
    else if(['castle','castle-air','rider'].includes(target))visitCastle(target);
    else if(target==='cathedral'||target==='cathedral-air') visitCathedral(target==='cathedral-air');
    else if(target==='rotuse') {
      if(flying) toggleFly();
      const {x,z,a}=LM.th;
      travel(x+76*Math.cos(a),z-76*Math.sin(a));
      player.yaw=Math.PI/2+a;
      player.pitch=.36;
    }
    else if(target==='xavier') {
      if(flying) toggleFly();
      const a=LM.ch.a;
      travel(LM.ch.x-44*Math.sin(a),LM.ch.z-44*Math.cos(a));
      player.yaw=Math.PI+a;
      player.pitch=.38;
    }
    else if(target==='vytautas') {
      if(flying) toggleFly();
      // Start on the western bridge footway, facing the river facade.
      travel(80,292);
      player.feet=deckAt(player.x,player.z);
      player.ground=true;
      player.yaw=Math.atan2(player.x-VYC.x+4,player.z-VYC.z);
      player.pitch=.28;
    } else if(target==='soboras') {
      if(flying) toggleFly();
      travel(SOB.x-55,SOB.z-4);
      player.yaw=-Math.PI/2-SOB.a;
      player.pitch=.32;
    } else {
      const d=DIST.find(x=>x.n===target);
      if(d)travel(...d.go);
    }
    e.target.value='';e.target.blur();
  });
  addEventListener('resize', () => mapOpen && drawMap());
}
function nearestStreet() { const cx = Math.floor(player.x / 20), cz = Math.floor(player.z / 20); let best = 900, name = ''; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = roadHash.get((cx + a) + ',' + (cz + b)); if (!L) continue; for (let i = 0; i < L.length; i += 5) { if (L[i + 2] < 0) continue; const d = (L[i] - player.x) ** 2 + (L[i + 1] - player.z) ** 2; if (d < best) { best = d; name = names[L[i + 2]]; } } } return name; }
function hud() {
  const dn = districtAt(player.x, player.z);
  $('street').textContent = inVytTerrace(player.x,player.z) ? 'Vytauto Didžiojo bažnyčia' : nearestStreet() || dn;
  $('area').textContent = dn === 'Kaunas' ? 'Kaunas' : dn + ' · Kaunas';
  if (waypoint) { const d = Math.hypot(waypoint[0] - player.x, waypoint[1] - player.z); $('way').textContent = d < 15 ? 'Waypoint reached' : `Waypoint ${d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'} · T to travel`; if (d < 15) waypoint = null; } else $('way').textContent = '';
}

