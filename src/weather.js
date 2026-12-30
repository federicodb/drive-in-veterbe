// Pioggia: strisce cadute nel mondo attorno alla camera (non legate a lei), mosse tutte nel vertex shader; tre distanze, piegate dal vento, più visibili contro il buio e i fari.
import * as THREE from 'three';

export function buildWeather(mobile) {
  const n = mobile ? 1100 : 3000, base = new Float32Array(n * 8), capo = new Float32Array(n * 2), L = 26, HH = 18;
  for (let i = 0; i < n; i++) { const q = [Math.random() * L, Math.random() * HH, Math.random() * L, 8 + Math.random() * 2.2]; base.set(q, i * 8); base.set(q, i * 8 + 4); capo[i * 2 + 1] = 1; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); geo.setAttribute('goccia', new THREE.BufferAttribute(base, 4)); geo.setAttribute('capo', new THREE.BufferAttribute(capo, 1));
  const U = { uT: { value: 0 }, uP: { value: 0 }, uV: { value: new THREE.Vector2() }, uC: { value: new THREE.Color() } };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
    // ogni goccia ha un posto fisso nel mondo, ripetuto ogni ${L} m: chi corre le attraversa, chi sta fermo le vede cadere
    vertexShader: `attribute vec4 goccia;attribute float capo;uniform float uT,uP;uniform vec2 uV;varying float vA;
      void main(){const float L=${L}.,H=${HH}.;float cade=uT*goccia.w;vec3 p=vec3(goccia.x+uV.x*uT,goccia.y-cade,goccia.z+uV.y*uT),c=cameraPosition-vec3(L*.5,H*.42,L*.5);
        p=c+mod(p-c,vec3(L,H,L));vec3 d=normalize(vec3(uV.x,-goccia.w,uV.y));float z=distance(p,cameraPosition);
        vA=step(fract(goccia.x*7.31+goccia.z*3.17),uP)*smoothstep(.7,2.2,z)*(1.-smoothstep(9.,13.,z))*mix(.55,1.,capo);
        gl_Position=vA>0.?projectionMatrix*viewMatrix*vec4(p+d*capo*(.20+.035*goccia.w),1.):vec4(2.,2.,2.,1.);}`,
    fragmentShader: 'uniform vec3 uC;varying float vA;void main(){gl_FragColor=vec4(uC,vA*.30);}' });
  const lines = new THREE.LineSegments(geo, mat); lines.visible = false; lines.frustumCulled = false; let forza = 0;
  return {
    mesh: lines, get raining() { return forza > .15; },
    /** f 0..1 quanto piove; vento {x forza, z, w direzione}; luce: colore dell'aria */
    update(dt, f, vento, luce) { forza = f; lines.visible = f > .01; if (!lines.visible) return; U.uT.value = (U.uT.value + dt) % 2600; U.uP.value = f; U.uV.value.set(vento.z, vento.w).multiplyScalar(2.4 * vento.y); U.uC.value.copy(luce).multiplyScalar(1.25).addScalar(.035); }
  };
}
