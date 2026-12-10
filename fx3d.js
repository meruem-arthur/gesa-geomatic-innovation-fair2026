/* GIF 2026 — 3D layer: survey globe + orbiting lights + rings + floating shapes.
   Hero (big, centred) while the #fx-hero block is on screen, then it shrinks to a
   subtle background. Needs three.js r128 loaded first. Fails silently without WebGL. */
(function () {
  if (!window.THREE) return;
  const T = THREE, rnd = (a, b) => a + Math.random() * (b - a);
  const small = innerWidth < 720;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let R;
  try { R = new T.WebGLRenderer({ antialias: !small, alpha: true, powerPreference: 'low-power' }); } catch (e) { return; }
  const cv = R.domElement; cv.id = 'fx3d';
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none';
  (document.getElementById('wave-bg') || document.body.firstChild).after(cv);

  const scene = new T.Scene(), cam = new T.PerspectiveCamera(45, 1, .1, 100);
  cam.position.z = 10;
  const rig = new T.Group(); scene.add(rig);
  const globe = new T.Group(); rig.add(globe);

  const glowTex = (r, g, b) => {
    const k = document.createElement('canvas'); k.width = k.height = 64;
    const x = k.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(.35, `rgba(${r},${g},${b},.45)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(k);
  };
  const GOLD = [251, 191, 36], PURPLE = [192, 132, 252], PINK = [255, 0, 170];

  // Globe body + lat/long grid
  globe.add(new T.Mesh(new T.SphereGeometry(2, 48, 32),
    new T.MeshStandardMaterial({ color: 0x1b0f2e, roughness: .5, metalness: .35, transparent: true, opacity: .93 })));
  globe.add(new T.LineSegments(new T.WireframeGeometry(new T.SphereGeometry(2.02, 24, 16)),
    new T.LineBasicMaterial({ color: 0xc084fc, transparent: true, opacity: .26 })));

  // Survey points, arcs between them, and a signal pulse travelling along each arc
  const ll = (lat, lon, r) => {
    const p = (90 - lat) * Math.PI / 180, t = (lon + 180) * Math.PI / 180;
    return new T.Vector3(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t));
  };
  const N = small ? 80 : 190, pts = [], pa = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const v = ll(Math.asin(rnd(-1, 1)) * 180 / Math.PI, rnd(-180, 180), 2.03); pts.push(v); v.toArray(pa, i * 3);
  }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pa, 3));
  const pm = new T.PointsMaterial({ map: glowTex(...GOLD), size: .2, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  globe.add(new T.Points(pg, pm));
  const home = new T.BufferGeometry().setFromPoints([ll(5.3, -2.0, 2.05)]); // Tarkwa, home of UMaT
  const hm = new T.PointsMaterial({ map: glowTex(...PINK), size: .6, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  globe.add(new T.Points(home, hm));

  const arcs = [], ARCS = small ? 8 : 14;
  for (let i = 0; i < ARCS; i++) {
    const a = i % 2 ? ll(5.3, -2.0, 2) : pts[(Math.random() * N) | 0], b = pts[(Math.random() * N) | 0];
    const lift = a.distanceTo(b) * .18, path = [];
    for (let s = 0; s <= 40; s++) { const t = s / 40; path.push(a.clone().lerp(b, t).normalize().multiplyScalar(2.03 + Math.sin(Math.PI * t) * lift)); }
    globe.add(new T.Line(new T.BufferGeometry().setFromPoints(path),
      new T.LineBasicMaterial({ color: 0xe879f9, transparent: true, opacity: .32, blending: T.AdditiveBlending })));
    arcs.push({ path, t: Math.random(), sp: rnd(.08, .2) });
  }
  const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(new Float32Array(ARCS * 3), 3));
  globe.add(new T.Points(tg, new T.PointsMaterial({ map: glowTex(255, 255, 255), size: .17, transparent: true, depthWrite: false, blending: T.AdditiveBlending })));

  // Gyroscope rings
  const rings = [[2.75, 0xc084fc, .5, .2], [3.05, 0xfbbf24, 1.2, -.7]].map(([r, c, tx, tz]) => {
    const m = new T.Mesh(new T.TorusGeometry(r, .012, 8, 140), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .55 }));
    m.rotation.set(tx, 0, tz); rig.add(m); return m;
  });

  // Orbiting lights with glowing heads and fading trails
  scene.add(new T.AmbientLight(0x6b4a9e, .6));
  const TL = 46, orbs = [
    { r: 3.4, sp: .75, inc: .4, ph: 0, c: GOLD }, { r: 3.9, sp: -.55, inc: -.95, ph: 2, c: PURPLE }, { r: 4.5, sp: .38, inc: 1.35, ph: 4, c: PINK },
  ].map(o => {
    o.light = new T.PointLight(new T.Color(o.c[0] / 255, o.c[1] / 255, o.c[2] / 255), 2.6, 14); rig.add(o.light);
    o.head = new T.Sprite(new T.SpriteMaterial({ map: glowTex(...o.c), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    o.head.scale.setScalar(.9); rig.add(o.head);
    o.pos = new Float32Array(TL * 3); const col = new Float32Array(TL * 3);
    for (let i = 0; i < TL; i++) { const f = 1 - i / TL; col.set([o.c[0] / 255 * f, o.c[1] / 255 * f, o.c[2] / 255 * f], i * 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(o.pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    o.trail = new T.Line(g, new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending })); o.trail.frustumCulled = false; rig.add(o.trail);
    return o;
  });

  // Floating wireframe shapes at different depths (parallax against scroll)
  const geos = [new T.OctahedronGeometry(1), new T.IcosahedronGeometry(1), new T.TetrahedronGeometry(1), new T.BoxGeometry(1.2, 1.2, 1.2)];
  const SPAN = 30, shapes = [];
  for (let i = 0; i < (small ? 9 : 16); i++) {
    const m = new T.LineSegments(new T.EdgesGeometry(geos[i % 4]),
      new T.LineBasicMaterial({ color: i % 3 ? 0xc084fc : 0xfbbf24, transparent: true, opacity: rnd(.25, .55) }));
    const d = rnd(.2, 1); m.scale.setScalar(rnd(.25, .7) * (1.4 - d * .4));
    m.userData = { x: rnd(-11, 11) * (small ? .55 : 1), y: rnd(0, SPAN), z: -d * 12 - 2, spd: .5 + d * 1.5, rs: rnd(.2, .7) };
    scene.add(m); shapes.push(m);
  }

  // State
  let mx = 0, my = 0, sc = scrollY, pHero = 1, last = performance.now(), time = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  const resize = () => { R.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2)); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();
  const heroAmount = () => {   // 0 = hero fully in view, 1 = scrolled past (or no hero on this tab)
    const h = document.getElementById('fx-hero');
    if (!h || !h.offsetParent) return 1;
    const r = h.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / (r.height * .75)));
  };
  const lerp = (a, b, t) => a + (b - a) * t;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000) * (reduce ? .25 : 1); last = now; time += dt;
    const target = scrollY, vel = target - sc; sc += vel * .08;
    pHero += (heroAmount() - pHero) * .08;
    const boost = reduce ? 0 : Math.min(2.5, Math.abs(vel) * .012);

    const hw = Math.tan(cam.fov * Math.PI / 360) * cam.position.z * cam.aspect;
    rig.position.set(lerp(0, small ? 0 : hw * .72, pHero), lerp(small ? 1.3 : .5, small ? -2.2 : -.9, pHero), 0);
    rig.scale.setScalar(lerp(small ? .85 : 1.15, small ? .55 : .62, pHero));
    cv.style.opacity = lerp(1, small ? .3 : .42, pHero);

    globe.rotation.y = -Math.PI / 2 + time * .18 + sc * .0025;
    globe.rotation.x = .25 + my * .25;
    rings.forEach((m, i) => { m.rotation.y += dt * (.35 + boost) * (i ? -1 : 1); m.rotation.x += dt * .08; });

    pm.size = .2 + Math.sin(time * 3) * .03; hm.size = .55 + Math.sin(time * 4) * .2;
    const tp = tg.attributes.position;
    arcs.forEach((a, i) => { a.t = (a.t + dt * a.sp) % 1; a.path[(a.t * 40) | 0].toArray(tp.array, i * 3); }); tp.needsUpdate = true;

    orbs.forEach(o => {
      const ang = o.ph + time * o.sp * (1 + boost * .8);
      const x = Math.cos(ang) * o.r, y = Math.sin(ang) * o.r * Math.sin(o.inc), z = Math.sin(ang) * o.r * Math.cos(o.inc);
      o.light.position.set(x, y, z); o.head.position.set(x, y, z);
      o.pos.copyWithin(3, 0, (TL - 1) * 3); o.pos[0] = x; o.pos[1] = y; o.pos[2] = z;
      o.trail.geometry.attributes.position.needsUpdate = true;
    });

    shapes.forEach(m => {
      const u = m.userData;
      m.position.set(u.x, ((u.y + sc * .006 * u.spd) % SPAN) - SPAN * .6, u.z);
      m.rotation.x += dt * u.rs * (1 + boost); m.rotation.y += dt * u.rs * .7;
    });

    cam.position.x += (mx * 1.2 - cam.position.x) * .04; cam.position.y += (-my * .8 - cam.position.y) * .04;
    cam.lookAt(0, 0, 0);
    R.render(scene, cam);
  }
  requestAnimationFrame(frame);
})();
