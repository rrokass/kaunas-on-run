// ---------- the public buildings of E. Ozeskienes g. for the rest of the game: ground, floors, walls, names, visits ----------
const ozbSkip = (x, z) => sgSkip(x, z) || phSkip(x, z), ozbZone = (x, z) => sgZone(x, z) || phZone(x, z), ozbFloor = (x, z) => Math.max(sgFloor(x, z), phFloor(x, z)), ozbBlock = (x, z, r) => sgBlock(x, z) || phBlock(x, z) || vvBlock(x, z, r);
function* placeOzb() { yield* placeSinagoga(); yield; yield* placeFilharmonija(); }
function ozbTrees(P) { sgTrees(P); ozhTrees(P); }
function ozbLamps() { sgLamps(); phLamps(); }
function ozbAnimate() { vvAnimate(); SGR.live(Math.hypot(player.x - 1121, player.z + 178)); PHR.live(Math.hypot(player.x - 1258, player.z + 198)); }
const sgName = (x, z) => { if (!sgNear(x, z)) return ''; const [u, v] = sgUV(x, z); if (sgIn(u, v)) return player.feet - SG.y > 3 ? 'Kauno choralinė sinagoga · balkonas' : 'Kauno choralinė sinagoga'; return laInside(SG_YARD, x, z) ? 'Sinagogos kiemas' : ''; };
const ozbName = (x, z) => vvName(x, z) || sgName(x, z) || phName(x, z);
// [from u, v, look at U, V, height looked at, height of the feet (0: on the floor), flying]
const OZB_SEE = { sinagoga: [sgXZ, SG, -15, 21, 6, -2, 7.4, -.4], 'sinagoga-kiemas': [sgXZ, SG, -2.9, 9.6, 1.5, 3.4, 2.2, -.4], 'sinagoga-is-virsaus': [sgXZ, SG, -26, 26, 10, 0, 6, 20, 1], 'sinagoga-sale': [sgXZ, SG, 5.6, .1, 27, 0, 3.6, 0], 'sinagoga-altorius': [sgXZ, SG, 24.6, .5, 26.6, 0, 3.6, .51], 'sinagoga-balkonas': [sgXZ, SG, 7.4, 3.9, 27, -.5, 3.2, 4.2], filharmonija: [phP, PH, 0, 34, 0, 8, 9, -.4], 'filharmonija-durys': [phP, PH, -.6, 11.4, 0, 6, 2.2, 0], 'filharmonija-is-virsaus': [phP, PH, 6, 52, 0, 0, 10, 26, 1], 'filharmonija-vestibiulis': [phP, PH, .5, 4, -1.5, -3, 1.8, 0], 'filharmonija-laiptai': [phN, PH, 10.2, 8.2, 18, 12, 2.6, 0], 'filharmonija-rotonda': [phP, PH, 2.6, 2.6, -2, -2.5, 12, 4.9], 'filharmonija-sale': [phE, PH, 12.6, 8.6, 40, 8.6, 8.4, 4.9], 'filharmonija-scena': [phE, PH, 40.6, 9.4, 14, 7.6, 7.6, 5.85] };
Object.assign(OZB_SEE, VV_SEE);
function visitOzb(name) { const [f, B, u, v, U, V, h, y, up] = OZB_SEE[name], [x, z] = f(u, v), [X, Z] = f(U, V), Y = B.y + y; if (flying !== !!up) toggleFly(); player.feet = Y + .3; travel(x, z); player.x = x; player.z = z; player.feet = Y + .3; if (!up) { player.feet = groundAt(x, z); player.ground = true; } player.vy = 0; player.yaw = Math.atan2(x - X, z - Z); player.pitch = Math.atan2(B.y + h - player.feet - 1.7, Math.hypot(X - x, Z - z)); }
if (window.__W) window.__ozb = { PHR, phE, phN, phP, phRoom, SGR, sgXZ, sgUV, OZB };
