// Ray intersection with a unit room. color.xy selects a tile, color.z seeds depth and light.
let roomNight,roomPaint;
function roomMaterial(){
  if(roomPaint)return roomPaint;
  const atlas=roomAtlas(),reflect=quality.glass/100;
  if(WEBGPU){
    const t=TX,m=new t.MeshBasicNodeMaterial(),uv=t.uv(),data=t.varying(t.attribute('color','vec3'));
    roomNight=t.uniform(night);
    const n=t.normalWorld,v=t.normalize(t.positionWorld.sub(t.cameraPosition));
    const facing=t.clamp(t.dot(v,n).negate(),.05,1);
    const d=t.vec2(t.dot(v,t.vec3(n.z,0,n.x.negate())),v.y).div(facing);
    const dist=t.step(t.vec2(0),d).sub(uv).abs().div(d.abs().add(.0001));
    const hit=t.min(t.min(dist.x,dist.y),data.z.mul(.55).add(.45));
    const q=uv.add(d.mul(hit)).mul(.77).add(.115);
    const bare=t.step(7.5,data.x),cell=t.vec2(data.x.sub(bare.mul(8)),data.y);
    // curtains, nets, blinds and plants hang right behind the glass: each window has its own (the same lines in both engines)
    const hv=t.fract(data.z.mul(t.vec3(57.31,173.7,911.1))),X=uv.x,Y=uv.y;
    const cloth=t.mix(t.vec3(.93,.9,.83),t.mix(t.vec3(.72,.58,.4),t.vec3(.62,.7,.74),t.step(.5,hv.z)),t.step(.45,hv.x).mul(.7));
    const drape=t.step(hv.y,.42).mul(t.step(t.min(X,X.oneMinus()),hv.x.mul(.24).add(.1)));
    const net=t.step(.42,hv.y).mul(t.step(hv.y,.62)).mul(.5).mul(t.step(Y,t.mix(t.float(1),t.float(.62),t.step(.5,hv.x))));
    const blind=t.step(.62,hv.y).mul(t.step(hv.y,.86)).mul(t.step(t.float(.8).sub(hv.x.mul(.65)),Y));
    const weave=t.mix(t.sin(X.mul(85)).mul(.2).add(.8),t.mix(t.float(1),t.step(.35,t.fract(Y.mul(22))).mul(.18).add(.82),t.step(.5,hv.z)),blind);
    const room=t.mix(t.texture(atlas,cell.add(q).mul(.25)).rgb,cloth.mul(weave),t.max(t.max(drape.mul(.95),net),blind.mul(.93)).mul(bare.oneMinus()));
    const plant=bare.oneMinus().mul(t.step(hv.z,.18)).mul(t.step(Y,t.sin(X.mul(11).add(hv.x.mul(9))).max(0).mul(.15).mul(t.sin(X.mul(61)).mul(.28).add(.72)).add(.04)));
    const col=t.mix(room,t.vec3(.13,.25,.09),plant);
    const strength=t.mix(t.float(.42),t.step(.58,data.z).mul(1.7).add(.035),roomNight);
    const paint=col.mul(strength).mul(t.mix(t.vec3(1,.74,.47),t.vec3(.73,.88,1),data.z));
    const shine=t.pow(t.float(1).sub(facing),4).mul(.62).add(reflect);
    m.colorNode=t.mix(paint,t.vec3(.26,.41,.53).mul(t.float(.86).sub(roomNight.mul(.76)).sub(v.y.mul(.29)).max(.025)),shine.min(.92));
    roomPaint=m;
  }else{
    roomNight={value:night};
    const m=new THREE.MeshBasicMaterial({map:atlas});
    m.onBeforeCompile=sh=>{
      Object.assign(sh.uniforms,{roomNight,glassMix:{value:reflect}});
      sh.vertexShader='attribute vec3 color; varying vec3 meta,ray,faceN;\n'+sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nmeta=color;ray=position-cameraPosition;faceN=normal;');
      sh.fragmentShader='uniform float roomNight,glassMix; varying vec3 meta,ray,faceN;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
        vec3 v=normalize(ray);
        float facing=clamp(-dot(v,faceN),.05,1.);
        vec2 d=vec2(dot(v,vec3(faceN.z,0.,-faceN.x)),v.y)/facing;
        vec2 dist=abs(step(vec2(0.),d)-vMapUv)/(abs(d)+.0001);
        float hit=min(min(dist.x,dist.y),.45+.55*meta.z);
        vec2 q=(vMapUv+d*hit)*.77+.115;
        float bare=step(7.5,meta.x);
        vec3 col=texture2D(map,(vec2(meta.x-8.*bare,meta.y)+q)*.25).rgb;
        vec3 hv=fract(meta.z*vec3(57.31,173.7,911.1));
        vec3 cloth=mix(vec3(.93,.9,.83),mix(vec3(.72,.58,.4),vec3(.62,.7,.74),step(.5,hv.z)),.7*step(.45,hv.x));
        float drape=step(hv.y,.42)*step(min(vMapUv.x,1.-vMapUv.x),.1+.24*hv.x);
        float net=.5*step(.42,hv.y)*step(hv.y,.62)*step(vMapUv.y,mix(1.,.62,step(.5,hv.x)));
        float blind=step(.62,hv.y)*step(hv.y,.86)*step(.8-.65*hv.x,vMapUv.y);
        float weave=mix(.8+.2*sin(vMapUv.x*85.),mix(1.,.82+.18*step(.35,fract(vMapUv.y*22.)),step(.5,hv.z)),blind);
        col=mix(col,cloth*weave,max(max(drape*.95,net),blind*.93)*(1.-bare));
        col=mix(col,vec3(.13,.25,.09),(1.-bare)*step(hv.z,.18)*step(vMapUv.y,.04+.15*max(0.,sin(vMapUv.x*11.+hv.x*9.))*(.72+.28*sin(vMapUv.x*61.))));
        float strength=mix(.42,.035+1.7*step(.58,meta.z),roomNight);
        vec3 paint=col*strength*mix(vec3(1.,.74,.47),vec3(.73,.88,1.),meta.z);
        diffuseColor.rgb=mix(paint,vec3(.26,.41,.53)*max(.025,.86-.76*roomNight-.29*v.y),min(.92,glassMix+.62*pow(1.-facing,4.)));
      `);
    };
    roomPaint=m;
  }
  roomPaint.name='Kaunas interior atlas';
  return roomPaint;
}
class RoomBatch{
  p=[];n=[];uv=[];data=[];indices=[];
  add(pos,u,y,w,h,nx,nz,sgn,tile,r,depth=.024,bare=false){
    const i=this.p.length/3;
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      this.p.push(...pos(u+(a-.5)*w*(-sgn),y+b*h,depth));
      this.n.push(nx,0,nz);this.uv.push(a,b);this.data.push(tile%4+(bare?8:0),3-(tile>>2),r); // from 8 on: a room without curtains
    }
    this.indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  finish(){
    if(!this.p.length)return;
    const g=new THREE.BufferGeometry();
    for(const [k,v] of [['position',this.p],['normal',this.n],['color',this.data],['uv',this.uv]])
      g.setAttribute(k,new THREE.Float32BufferAttribute(v,k==='uv'?2:3));
    g.setIndex(this.indices);
    return new THREE.Mesh(g,roomMaterial());
  }
}
