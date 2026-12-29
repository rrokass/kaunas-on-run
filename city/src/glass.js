// --- see-through landmark glass: an interior-mapped room (or a church hall) behind every window, no extra geometry ---
// The ray from the eye is carried through the glass into a virtual room behind the facade plane (side walls on a
// cell grid, a back wall at a set depth) and the room is added as light that comes through the pane. By day the
// rooms are dim, at night some of them are lit. Painted facades: only the dark glossy texels (the painted glass) open up.
var GLASS_U = { gNight: { value: 0 } };
function glassInterior(m, o = {}) {
  const U = { gRoom: { value: new THREE.Vector4(o.w || 4.2, o.d || 5.5, o.tint || 0, 0) }, gHall: { value: o.hall ? 1 : 0 } };
  m.userData.gU = U; m.userData.paintedGlass=!!o.paint;
  const paint = !!o.paint, prev = m.onBeforeCompile,
    prevKey = m.customProgramCacheKey && m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (s, r) => {
    if (prev) prev.call(m, s, r);
    Object.assign(s.uniforms, U, { gNight: GLASS_U.gNight });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 gWP; varying vec3 gWN;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 gp = vec4(transformed, 1.0); vec3 gn = objectNormal;
    #ifdef USE_INSTANCING
    gp = instanceMatrix * gp; gn = mat3(instanceMatrix) * gn;
    #endif
    gWP = (modelMatrix * gp).xyz; gWN = normalize(mat3(modelMatrix) * gn); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 gWP; varying vec3 gWN; uniform vec4 gRoom; uniform float gHall; uniform float gNight;
float gHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  {
    float gM = ${paint ? '(1.0-smoothstep(0.17,0.22,roughnessFactor))' : '1.0'};
    vec3 gN = vec3(gWN.x, 0.0, gWN.z); float gL = length(gN);
    if (gM > 0.002 && gL > 0.35) {
      vec3 V = normalize(gWP - cameraPosition); gN /= gL; if (dot(V, gN) > 0.0) gN = -gN; // the side we look at is the outside
      vec3 T = vec3(-gN.z, 0.0, gN.x), rd = vec3(dot(V, T), V.y, -dot(V, gN));
      float a = dot(gWP, T), y = gWP.y, W = gRoom.x, D = gRoom.y, cx = floor(a / W);
      float tz = D / max(rd.z, 1e-3);
      float tx = (gHall > 0.5 || abs(rd.x) < 1e-4) ? 1e5 : ((rd.x > 0.0 ? cx + 1.0 : cx) * W - a) / rd.x;
      float t = min(tz, tx); vec3 h = vec3(a, y, 0.0) + rd * t;
      float id = gHash(vec2(cx + floor(dot(gWP, gN) * 0.5) * 17.0, floor(y / 3.7)));
      vec3 c;
      if (gHall > 0.5) { // church interior: warm plaster, piers, light from the windows across the nave, dark pews below
        // A nearer line of columns crosses the far windows as the viewer moves.
        float pier = abs(fract((a + rd.x * tz * .42) / 5.2) - .5);
        float u = fract(h.x / 6.0);
        c = vec3(0.62, 0.55, 0.46) * (0.75 + 0.25 * smoothstep(0.0, 0.25, abs(u - 0.5)));
        c += vec3(0.9, 0.85, 0.75) * (1.0-smoothstep(0.06, 0.16, abs(u - 0.5))) * 0.7;
        c = mix(vec3(.16,.135,.11)*(.55+.45*smoothstep(.0,.046,pier)), c, smoothstep(.046,.054,pier));
        c *= mix(0.32, 1.0, smoothstep(-8.0, 6.0, h.y - y)); // falls off below eye-line through the window
      } else {
        vec3 wall = mix(vec3(0.66, 0.61, 0.53), vec3(0.56, 0.61, 0.64), fract(id * 7.31));
        wall = mix(wall, vec3(0.75, 0.66, 0.52), fract(id * 13.7) * 0.5);
        if (t == tz) { // back wall: a dark band of furniture, a picture or a doorway
          float fy = fract((h.y + id * 3.0) / 3.7);
          c = wall * (fy < 0.22 ? 0.45 : 1.0);
          float px = fract(h.x / W), q = fract(id * 29.0);
          if (q > 0.5 && abs(px - q) < 0.12 && fy > 0.42 && fy < 0.62) c = vec3(0.35, 0.28, 0.22) + 0.25 * fract(id * 51.0);
        } else c = wall * 0.72;
        c *= mix(1.0, 0.5, clamp(h.z / D, 0.0, 1.0));
      }
      // Opposite window muntins and shadowed vertical piers across the nave.
      float bay = abs(fract(h.x/6.0)-0.5);
      if(gHall > .5){
        c *= .48 + .52*smoothstep(.02,.07,abs(bay-.39));
        if(bay<.13)c*=.38+.62*step(.045,abs(fract(h.y*1.4)-.5))*step(.008,bay);
      }else{
        float v=fract(h.y/3.7);
        c*=.53+.47*smoothstep(.01,.08,min(v,1.-v));
      }
      float lit = gHall > 0.5 ? 0.8 : step(0.38, fract(id * 3.7)), day = 1.0 - gNight;
      vec3 L = c * (gHall > 0.5 ? 0.36 : 0.53) * day * (1.0 - gRoom.z) + c * vec3(1.0, 0.78, 0.5) * lit * gNight * 1.3;
      float through = 1.0 - 0.88 * pow(1.0 - clamp(rd.z,0.0,1.0),5.0);
      totalEmissiveRadiance += L * through * gM;
      diffuseColor.rgb *= 1.0 - 0.6 * gM * (1.0 - gRoom.z); // tinted office panes (gRoom.z) hide the room by day and mirror the sky
    }
  }`);
  };
  m.customProgramCacheKey = () => prevKey + '|glass' + (paint ? 'P' : 'G'); m.needsUpdate = true; return m;
}
function glassHall(m, d = 14) { if (m.userData.gU) { m.userData.gU.gHall.value = 1; m.userData.gU.gRoom.value.y = d; } return m; }
