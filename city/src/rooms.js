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
    const col=t.texture(atlas,data.xy.add(q).mul(.25)).rgb;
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
        vec3 col=texture2D(map,(meta.xy+q)*.25).rgb;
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
  add(pos,u,y,w,h,nx,nz,sgn,tile,r,depth=.024){
    const i=this.p.length/3;
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      this.p.push(...pos(u+(a-.5)*w*(-sgn),y+b*h,depth));
      this.n.push(nx,0,nz);this.uv.push(a,b);this.data.push(tile%4,3-(tile>>2),r);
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
