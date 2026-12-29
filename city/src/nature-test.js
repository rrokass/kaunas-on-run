const envTest=archTest&&archParams.has('nature');
if(envTest){
  benchViews.length=0;
  for(const [x,z,yaw,height,pitch,name] of [
    [86,426,0,9,-.26,'Aleksotas bridge'],[28,628,0,4,-.17,'Aleksotas panorama'],
    [-675,121,1.36,13,-.25,'Santaka'],[1280,508,-1.7,6,-.19,'Nemuno sala'],
    [4070,-197,.7,2,-.08,'Ąžuolynas'],[4760,2320,1.62,2,-.09,'Panemunės šilas'],
    [1750,58,-1.48,1.7,.04,'Laisvės al.'],[2784,-1193,-2.14,25,-.32,'Žaliakalnis'],
    [3050,-256,.55,9,-.25,'Parodos kalnas'],[8350,1800,-1.9,48,-.33,'Kauno marios'],
    [-1279,-2052,-1.23,38,-.37,'Šilainiai'],[-45,-145,.18,4,-.1,'Kauno pilis']
  ])benchViews.push([x,height,z,yaw,pitch,name+' '+height+'m 14h',14]);
}
