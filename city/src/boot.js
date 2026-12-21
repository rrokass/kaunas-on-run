async function boot() {
  try {
    const getJ = u => geoJSON(u);
    await step('Reading the hills of Kaunas…', 4);
    const bmp = await createImageBitmap(await cityAsset('terrain.png').then(r => { if (!r.ok) throw new Error('terrain.png (' + r.status + ')'); return r.blob(); }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const tc = cv(bmp.width, bmp.height), tg = tc.getContext('2d', { willReadFrequently: true }); tg.drawImage(bmp, 0, 0);
    const px = tg.getImageData(0, 0, bmp.width, bmp.height).data, hh = new Int16Array(bmp.width * bmp.height); for (let i = 0; i < hh.length; i++) hh[i] = px[i * 4] * 256 + px[i * 4 + 1] - 10000;
    TR = { x0: -9200, z0: -9600, c: bmp.width, r: bmp.height, h: hh };
    BX0 = TR.x0 + 40; BZ0 = TR.z0 + 40; BX1 = TR.x0 + (TR.c - 1) * 20 - 40; BZ1 = TR.z0 + (TR.r - 1) * 20 - 40;
    await step('Loading rivers, forests and the 11 districts…', 10);
    const [ov, big, br, dist, mr] = await Promise.all(['overview.json', 'big.json', 'bridges.json', 'districts.json', 'maproads.json'].map(getJ));
    await gridsReady;
    for(const p of [SOB,CAS,LM.th,LM.ch,VYT,MS,BAS,KM,VYC,JG])lodOverrides.set(Math.floor(p.x/CH)+'_'+Math.floor(p.z/CH),1.6); BIG = big.map(b => ({ e: [b[0], b[1]], bb: bbox(b[0]) }));
    buildWaterMask(big.filter(b => b[1] === 0).map(b => b[0]).concat(ov.a.filter(a => a[1] === 0).map(a => a[0])));
    DIST = dist.filter(d => d.n !== 'Kaunas').map(d => { const rm = d.r.map(r => r.map(v => v / 10)), o = rm.reduce((a, b) => Math.abs(signedArea(b)) > Math.abs(signedArea(a)) ? b : a); let sx = 0, sz = 0; for (let i = 0; i < o.length; i += 2) { sx += o[i]; sz += o[i + 1]; } const c = [sx / (o.length / 2), sz / (o.length / 2)], b = bbox([o.map(v => v * 10)]); return { n: d.n, rm, c, bb: b, go: d.n === 'Centras' ? [90, 33] : c }; }).sort((a, b) => a.n.localeCompare(b.n, 'lt'));
    MS.base=Hbase(1244,451);
    $('dsel').setAttribute('aria-label','Travel to a landmark or district');
    $('dsel').innerHTML = '<option value="">Go to…</option><optgroup label="Landmarks">' +
      '<option value="front">Prisikėlimo bazilika</option><option value="basin">Bazilikos vidus</option><option value="roof">Bazilikos terasa</option>' +
      '<option value="vbridge">Vytauto Didžiojo tiltas</option><option value="vbridge-air">Aleksoto tiltas – panorama</option><option value="vbridge-path">Aleksoto tiltas · Nemuno krantinė</option>' +
      '<option value="aleksotas">Aleksoto panorama</option><option value="aleksotas-air">Aleksoto apžvalgos aikštelė</option>' +
      '<option value="science">Mokslo sala</option><option value="science-air">Mokslo sala – panorama</option>' +
      '<option value="castle">Kauno pilis</option><option value="castle-air">Kauno pilis – panorama</option><option value="rider">Laisvės karys</option><option value="cathedral">Kauno arkikatedra</option><option value="cathedral-air">Arkikatedra – panorama</option><option value="rotuse">Kauno rotušė</option>' +
      '<option value="xavier">Šv. Pranciškaus Ksavero bažnyčia</option>' +
      '<option value="soboras">Soboras</option><option value="vytautas">Vytauto Didžiojo bažnyčia</option></optgroup><optgroup label="Districts">' +
      DIST.map(d => `<option>${d.n}</option>`).join('') + '</optgroup>';
    await step('Mixing asphalt, cobbles and plaster…', 18); makeAsphalt(); makePavers('cobble'); makePavers('tiles'); makeGroundDetail(); makeWaterNormal(); makeRoofs(); makeShopfronts();
    await step('Shaping the valleys of the Nemunas and Neris…', 30); setG(BX0, BZ0, BX1, BZ1); buildFarGround(ov, mr); buildWater(); buildGrassBlades();
    D = { br }; buildBridges(); buildVytBridge(); buildAleksotasVP(); buildBasilica();
    await step('Drawing the city map…', 42); buildMap(ov, mr);
    await step('Lighting the sky…', 48); setHour(+$('hour').value);
    const saved = window.claude?.hot?.data; if (saved && saved.x != null) Object.assign(player, saved);
    const hp = location.hash.match(/at=(-?[\d.]+),(-?[\d.]+)(?:,(-?[\d.]+))?(?:,(-?[\d.]+))?/); if (hp) { player.x = +hp[1]; player.z = +hp[2]; if (hp[3]) player.yaw = +hp[3]; if (hp[4]) player.pitch = +hp[4]; }
    player.feet = H(player.x, player.z);
    // the first ring of chunks around you, before the walk starts
    resumeView();
    computeWant(); const first = want.filter(w => w[2]);
    const initial=[...new Set(first.flatMap(w=>dependencies(w[1])))].map(loadPack);
    await Promise.all(initial.map(job=>job.p));
    if(initial.some(job=>!job.j))throw Error('Missing local city pack. Reload to retry.');
    for (let i = 0; i < first.length; i++) { await step(`Building ${districtAt(player.x, player.z)}: block ${i + 1} of ${first.length}…`, 50 + 45 * i / first.length); stream(performance.now()); }
    if(!flying){player.feet = groundAt(player.x, player.z); freeSpot();} pendingFree = false;
    window.claude?.hot?.snapshot?.(() => ({ x: player.x, z: player.z, yaw: player.yaw, pitch: player.pitch }));
    $('hour').addEventListener('input', e => { const h = +e.target.value; $('clock').textContent = `${Math.floor(h)}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`; clearTimeout(boot.t); boot.t = setTimeout(() => setHour(h), 60); });
    updatePlayer(0, 0); composer.render(0);
    $('lmsg').textContent = 'About 99,000 buildings across all 11 districts stream in as you go.'; $('bar').firstChild.style.width = '100%';
    window.cityReady=true;
    $('start').style.display = 'inline-block'; $('start').focus();
    $('start').onclick = () => { $('load').remove(); try { const p = view.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
    requestAnimationFrame(frame);
  } catch (e) { console.error(e); if(WEBGPU)window.gpuFallback(e); $('lmsg').textContent = 'Could not build the city: ' + e.message; }
}
boot();
}
