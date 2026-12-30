// Studio neutro (gira nel browser): rende un oggetto con luce e ambiente fissi. Importato da studio-*.mjs
export async function studio(w = 800, h = 450) {
  const t = await (await fetch('/src/cat.js')).text(), T = await import(t.match(/from "([^"]*three[^"]*)"/)[1]);
  const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(w, h); r.toneMapping = T.AgXToneMapping; r.toneMappingExposure = 1.25; r.shadowMap.enabled = true;
  const es = new T.Scene(); es.add(new T.Mesh(new T.SphereGeometry(50, 32, 24), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 d=normalize(p);vec3 c=d.y>0.?mix(vec3(.95,.97,1.),vec3(.22,.40,.75),pow(d.y,.55)):vec3(.16,.15,.14);float b=step(-.02,d.y)*step(d.y,.16+.08*sin(floor(atan(d.x,d.z)*5.)*2.3));c=mix(c,vec3(.36,.28,.2),b);gl_FragColor=vec4(c,1.);}' })));
  const S = new T.Scene(); S.background = new T.Color(0x9fb0bf); S.environment = new T.PMREMGenerator(r).fromScene(es, 0, .1, 100).texture; S.environmentIntensity = .9;
  const L = new T.DirectionalLight(0xfff0dd, 4); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); S.add(L, L.target);
  const F = new T.Mesh(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x5a5854, roughness: .9 })); F.receiveShadow = true; S.add(F);
  const cam = new T.PerspectiveCamera(32, w / h, .01, 200);
  const scala = k => { L.position.set(4, 6, 5).multiplyScalar(k); L.shadow.normalBias = .02 * k; Object.assign(L.shadow.camera, { left: -5 * k, right: 5 * k, top: 5 * k, bottom: -5 * k }); L.shadow.camera.updateProjectionMatrix(); };
  scala(1);
  const scatto = (a, d, h, y = .7, fov = 32, x = 0, z = 0) => { cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(x + Math.sin(a) * d, h, z + Math.cos(a) * d); cam.lookAt(x, y, z); r.render(S, cam); return r.domElement.toDataURL('image/jpeg', .9); };
  return { T, r, S, cam, scala, scatto };
}
