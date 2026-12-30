// --- Vytautas' church (Church of the Assumption of the Blessed Virgin Mary) on its walled terrace by the Nemunas ---
const VYC = { x: 36, z: 242.5, a: -0.288, ter: 27.8 };
const VCOS = Math.cos(VYC.a), VSIN = Math.sin(VYC.a);
const vWorld = (u, w) => [VYC.x + u * VCOS + w * VSIN, VYC.z - u * VSIN + w * VCOS];
const vLocal = (x, z) => { const dx = x - VYC.x, dz = z - VYC.z; return [dx * VCOS - dz * VSIN, dx * VSIN + dz * VCOS]; };
// the outline of the walls as mapped; between the fourth last corners the south arm of the church itself stands in the line
const VTER = [[-21.55, 2.2], [-21.4, 8.4], [-20.3, 10.2], [-18.7, 11], [-13.5, 10.7], [-8.5, 11], [-1.9, 13.3], [8.3, 13.3], [8.3, 11.9], [7.9, 11.9], [7.9, 4.85], [16, 4.45], [19.5, 2], [19.5, -4.2], [15.5, -6.6], [15.8, -12.5], [8.5, -12.5], [8.5, -13.9], [-.6, -13.9], [-.6, -8.7], [-15.8, -8.7], [-15.8, -4.75], [-20.05, -4.75], [-22.35, -2.5], [-21, -1.2], [-21, .95], [-20.3, 2.3]]; // 0 to 8 is the wall of stone (src/krantine_build.js); from there on the line follows the walls of the church
const FIELD_ST = new Set(['Prieplaukos krant.', 'Aleksoto g.']);
function inPoly2(P, u, w) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > w) !== (zj > w) && u < (xj - xi) * (w - zi) / (zj - zi) + xi) c = !c; } return c; }
const inVytTerrace = (x, z) => { const [u, w] = vLocal(x, z); return inPoly2(VTER, u, w); };
const vytDeck = (x, z) => inVytTerrace(x, z) && H(x, z) < VYC.ter + 0.05 ? VYC.ter + 0.02 : -1e9;
function vytWall(x, z, r) { // the terrace walls stop you when you are below the terrace top
  if (player.feet > VYC.ter - .6) return false;
  for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (inVytTerrace(x + dx, z + dz) && H(x + dx, z + dz) < VYC.ter - .4) return true; return false;
}
// --- textures ---
let VTEX = null;
function vytTex() {
  if (VTEX) return VTEX; const pick = (r, a) => a[(r() * a.length) | 0], T2 = {};
  T2.field = paintSet(2, 2, 160, (g, F) => { const r = rng(37); g.fillStyle = F(['#2e2b27', 25, 250]); g.fillRect(0, 0, 2, 2);
    for (let i = 0; i < 900; i++) { const x = r() * 2, y = r() * 2, rx = 0.035 + r() * 0.04, ry = rx * (0.65 + r() * 0.4), rot = r() * 3, col = pick(r, ['#6f6b65', '#7a746c', '#625e58', '#7d7064', '#6e6158', '#585552', '#857e75', '#746b61', '#8a8072', '#665a52', '#5f5f5c']);
      for (const ox of [-2, 0, 2]) for (const oy of [-2, 0, 2]) { g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, rot, 0, 7); g.fillStyle = F([col, 150, 175]); g.fill(); g.beginPath(); g.ellipse(x + ox - rx * 0.12, y + oy + ry * 0.12, rx * 0.55, ry * 0.5, rot, 0, 7); g.fillStyle = F(['rgba(255,255,255,0.07)', 215, 160]); g.fill(); } } }, 4);
  // Two metre repeats, headers alternating with longer fired clay stretchers.
  T2.brick = paintSet(2,2,320,(g,F)=>{
    const r=rng(411), h=2/22; let q=0;
    g.fillStyle=F(['#b19b86',58,222]); g.fillRect(0,0,2,2);
    for(let j=0;j<22;j++)for(let i=0;i<5;i++){
      const left=.4*i+(j%2 ? .2:0);
      for(const [x,w] of [[left,.265],[left+.265,.135]]){
        const col=w<.2&&(q=q*7+j*3+i&15)<3?pick(r,['#4a3630','#54403a','#5e3a30']):pick(r,['#ad6549','#c17a59','#b1624a','#a0573f','#bd7253','#ba6b4d','#a05a43','#c88464','#c07d5e','#b26e55']); // here and there a header burnt black
        const shade=F([col,155+45*r(),190+50*r()]);
        for(const dx of x+w>2?[0,-2]:[0]){
          g.fillStyle=shade;g.beginPath();g.roundRect(x+dx+.005,j*h+.005,w-.009,h-.01,.007);g.fill();
          g.fillStyle=F(['rgba(255,209,171,.2)',202,195]);
          g.fillRect(x+dx+.01,j*h+h-.013,w-.021,.006);
        }
      }
    }
    for(let k=0;k<9500;k++){
      g.fillStyle=F([r()<.5?'rgba(75,35,19,.17)':'rgba(242,211,172,.15)',130+r()*60,202]);
      g.fillRect(2*r(),2*r(),.003+.013*r(),.003+.005*r());
    }
  },1.3);
  T2.clay=paintSet(2,2,256,(g,F)=>{
    const r=rng(48);
    g.fillStyle=F(['#6a3020',58,200]);g.fillRect(0,0,2,2);
    for(let j=9;j>=0;j--)for(let i=0;i<12;i++){
      const x=i/6,y=j/5;
      g.fillStyle=F([pick(r,['#b3462a','#bc502e','#b15333','#c95d38','#a5452c']),148+r()*20,190]);
      g.fillRect(x+.004,y+.01,.161,.192);
      g.fillStyle=F(['#d57a52',212,165]);g.fillRect(x+.009,y+.011,.024,.191);
      g.fillStyle=F(['#8d3825',110,205]);g.fillRect(x+.034,y+.013,.012,.188);
    }
  },1.65);
  T2.masonry=setTex(T2.brick);
  return (VTEX = T2);
}
function fieldTex() { if (T.field) return T.field; const s = setTex(vytTex().field); return (T.field = Object.assign(s, { scale: 2 })); }
let vytGroupC = null;
function placeVytautas() {
  if (!(VYC.x >= G.x0 && VYC.x < G.x1 && VYC.z >= G.z0 && VYC.z < G.z1)) return;
  if (!vytGroupC) vytGroupC = buildVytautas(); TGT.add(vytGroupC); vvStart(); placeVytYard();
}
