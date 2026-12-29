// --- realistic grass: a detailed lawn texture in every green area, and 3D blades that sway around the walker ---
const GRASS = { R: 28, A: 72, N: 128, tex: null, mesh: null, hm: null, cx: 1e9, cz: 1e9 };
// Red is drought, green is growth. Both the lawn and blades sample the
// same three scales in world metres, even across streamed chunk borders.
function plantNoise(){
  if(GRASS.weather)return GRASS.weather;
  const data=new Uint8Array(256*256*2);
  for(let i=0;i<65536;i++){
    data[i*2]=255*ih(i%256,i>>8,441);
    data[i*2+1]=255*ih(i%256,i>>8,113);
  }
  const t=new THREE.DataTexture(data,256,256,THREE.RGFormat);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.minFilter=t.magFilter=THREE.LinearFilter;
  t.needsUpdate=true;
  return GRASS.weather=t;
}
const plantShader=`
uniform sampler2D uPlant;
vec2 plantField(vec2 p){
  vec2 a=texture2D(uPlant,(p/32.0+0.5)/256.0).rg;
  vec2 b=texture2D(uPlant,(vec2(p.x+p.y,p.y-p.x)/11.0+0.5)/256.0).rg;
  vec2 c=texture2D(uPlant,(p/2.63+0.5)/256.0).rg;
  vec2 f=a*.54+b*.31+c*.15;
  return vec2(smoothstep(.43,.79,f.x),smoothstep(.21,.79,f.y));
}
vec3 plantColor(vec2 f){
  vec3 fresh=mix(vec3(.142,.172,.058),vec3(.070,.122,.036),f.y);
  vec3 straw=mix(vec3(.364,.249,.087),vec3(.209,.112,.043),smoothstep(.64,1.,f.x));
  return mix(fresh,straw,f.x);
}`;
function grassTile() { // seamless 3 m square of lawn seen from above
  if (GRASS.tex) return GRASS.tex;
  const S = 512, c = cv(S), g = c.getContext('2d'), r = rng(23);
  g.fillStyle = '#2c3a16'; g.fillRect(0, 0, S, S);
  const soil = ['#3a3420', '#33301c', '#2a2c15'];
  for (let i = 0; i < 260; i++) { g.fillStyle = soil[(r() * 3) | 0]; const x = r() * S, y = r() * S, s = 3 + r() * 9; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) g.fillRect(x + ox, y + oy, s, s * 0.7); }
  const greens = ['#3f5a1c', '#4a6a22', '#557628', '#5f8030', '#3a5219', '#6a8a33', '#4d6e1f', '#6f8f3a', '#7b9440', '#435f20'], dry = ['#8f8a4a', '#a29a5a', '#7d7a3e'];
  g.lineCap = 'round';
  for (let i = 0; i < 16000; i++) {
    const x = r() * S, y = r() * S, a = r() * Math.PI * 2, len = 4 + r() * 14, col = r() < 0.06 ? dry[(r() * 3) | 0] : greens[(r() * greens.length) | 0];
    g.strokeStyle = col; g.lineWidth = 0.8 + r() * 1.6; g.globalAlpha = 0.55 + r() * 0.45;
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (Math.max(x, ex) + ox < 0 || Math.min(x, ex) + ox > S || Math.max(y, ey) + oy < 0 || Math.min(y, ey) + oy > S) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(ex + ox, ey + oy); g.stroke(); }
  }
  g.globalAlpha = 1;
  // a few clover / weed patches
  for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S; g.fillStyle = r() < 0.5 ? '#4f7a2a' : '#5c8434'; for (let k = 0; k < 6; k++) { const px = x + (r() - 0.5) * 14, py = y + (r() - 0.5) * 14; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); g.arc(px + ox, py + oy, 1.6 + r() * 1.6, 0, 7); g.fill(); } } }
  return (GRASS.tex = tex(c, true, true));
}
// A house on the border belongs to one chunk only. Its neighbours must still keep plants out of it, so they look it up in the packs that are loaded.
function housesHere() {
  if (D.near) return D.near; const out = D.b.slice(), cx = Math.round(G.x0 / CH), cz = Math.round(G.z0 / CH);
  for (const pk of packs.values()) if (pk.j) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const c = (i || j) && pk.j[(cx + i) + '_' + (cz + j)]; if (!c || !c.b) continue;
    for (const b of c.b) { const r = b[0][0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < r.length; k += 2) { x0 = Math.min(x0, r[k]); x1 = Math.max(x1, r[k]); z0 = Math.min(z0, r[k + 1]); z1 = Math.max(z1, r[k + 1]); }
      if (x0 < G.x1 * 10 && x1 > G.x0 * 10 && z0 < G.z1 * 10 && z1 > G.z0 * 10) out.push(b); } }
  Object.defineProperty(D, 'near', { value: out }); return out;
}
function grassMask(lite) { // 1 m mask of lawn: green areas (and open land outside the centre) minus roads and water
  const W = Math.round(G.w), c = cv(W, Math.round(G.d)), g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = 'rgb(187,150,0)'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
  g.setTransform(1, 0, 0, 1, -G.x0, -G.z0);
  for (const b of PAVED) g.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
  const WILD = { 1: [255, 110, 255], 2: [255, 190, 0], 3: [255, 105, 0], 4: [255, 72, 0], 5: [255, 70, 0], 6: [170, 120, 0], 7: [204, 200, 0], 11: [255, 255, 0], 12: [255, 8, 0], 18: [150, 118, 0] };
  const areas = D.a.concat(bigNear()).slice().sort((p, q) => ORDER.indexOf(p[1]) - ORDER.indexOf(q[1]));
  for (const [pg, k] of areas) { if (!(k in AREA_COL)) continue; if (k === 18 && PAVED.some(b => inBox(b, pg))) continue;
    g.fillStyle = WILD[k] ? `rgb(${WILD[k]})` : '#000'; g.beginPath(); for (const rr of ringsM(pg)) { g.moveTo(rr[0], rr[1]); for (let i = 2; i < rr.length; i += 2) g.lineTo(rr[i], rr[i + 1]); g.closePath(); } g.fill('evenodd'); }
  g.strokeStyle = '#000'; g.lineCap = g.lineJoin = 'round';
  for (const [l10, w10, k] of D.r) { const l = linesM(l10), w = w10 / 10; g.lineWidth = k <= 1 ? w + 6 : w + 0.8; g.beginPath(); g.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); g.stroke(); }
  rdLawnCut(g); g.fillStyle = '#000'; for (const [pg, bh] of housesHere()) { const rr = ringsM(pg)[0]; if (!rr) continue;
    g.beginPath(); g.moveTo(rr[0], rr[1]); for (let i = 2; i < rr.length; i += 2) g.lineTo(rr[i], rr[i + 1]); g.closePath(); g.fill(); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data, m = new Uint8Array(c.width * c.height), wild = new Uint8Array(m.length), wood = new Uint8Array(m.length);
  for (let j = 0, p = 0; j < c.height; j++) for (let i = 0; i < c.width; i++, p++) { let v = d[p * 4]; if (v && d[p * 4 + 1] !== 30 && water(G.x0 + i + 0.5, G.z0 + j + 0.5) > 0.25) v = 0; m[p] = v; wild[p] = d[p * 4] ? Math.min(255, d[p * 4 + 1]) : 0; wood[p] = d[p * 4 + 2]; if (wild[p] > 200 && wood[p] > 200) { wild[p] = 60; wood[p] = 0; } // landmark lawns are painted plain white and kept short
    d[p * 4 + 1] = wild[p]; d[p * 4 + 2] = wood[p]; d[p * 4] = v; }
  g.putImageData(im, 0, 0);
  CK.grass = { m, wild, wood, w: c.width, h: c.height, x0: G.x0, z0: G.z0 };
  const t = tex(c, false, false); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function lawnAt(x, z) { if(Math.hypot(x-AVP.x,z-AVP.z)<11)return 0; // 0..1 lawn density from the loaded chunk under (x, z)
  if (Math.abs(x-VYT.x)<14 && Math.hypot(x-VYT.x,z-VYT.z)<13.1)return 0;
  if (basSite(x,z)) return 0;
  const C = chunks.get(Math.floor(x / CH) + '_' + Math.floor(z / CH)); if (!C || !C.grass) return 0;
  const q = C.grass, i = Math.floor(x - q.x0), j = Math.floor(z - q.z0); if (i < 0 || j < 0 || i >= q.w || j >= q.h) return 0; return q.m[j * q.w + i] / 255;
}
