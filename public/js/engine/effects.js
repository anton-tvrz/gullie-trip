// Feathers, splashes, splats, water squirts and scream rings.
import * as THREE from 'three';
const N = 220, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color(), V = THREE.Vector3;
export class Effects {
  constructor(scene, city) {
    this.city = city; this.p = []; this.k = 0; this.m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.1), new THREE.MeshBasicMaterial({}), N); this.m.frustumCulled = false; scene.add(this.m);
    for (let i = 0; i < N; i++) { this.p.push({ l: 0, x: new V(), v: new V(), s: new V(1, 1, 1), g: 0, r: 0 }); this.m.setMatrixAt(i, M.makeScale(0, 0, 0)); this.m.setColorAt(i, C.set('#fff')); }
    const dg = new THREE.CircleGeometry(.55, 9); dg.rotateX(-Math.PI / 2); this.d = new THREE.InstancedMesh(dg, new THREE.MeshBasicMaterial({ color: '#fbfcf2', polygonOffset: true, polygonOffsetFactor: -2 }), 60); this.d.frustumCulled = false; this.di = 0; for (let i = 0; i < 60; i++) this.d.setMatrixAt(i, M.makeScale(0, 0, 0)); scene.add(this.d);
    this.rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 5, 40), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })); r.visible = false; r.t = 9; scene.add(r); return r; });
  }
  add(pos, vel, col, life = 1, size = [1, 1, 1], grav = 9) { const i = this.k++ % N, p = this.p[i]; p.x.copy(pos); p.v.copy(vel); p.l = p.L = life; p.s.set(...size); p.g = grav; p.r = Math.random() * 6; this.m.setColorAt(i, C.set(col)); this.m.instanceColor.needsUpdate = true; }
  burst(pos, n, col, sp = 4, up = 3, life = .9, size, grav) { for (let i = 0; i < n; i++) this.add(pos, new V((Math.random() - .5) * sp * 2, Math.random() * up + up * .4, (Math.random() - .5) * sp * 2), Array.isArray(col) ? col[i % col.length] : col, life * (.6 + Math.random() * .6), size, grav); }
  feathers(pos, n = 8) { this.burst(pos, n, ['#fff', '#dfe5e8', '#93a3af'], 2.5, 2, 1.7, [.5, .25, 2.4], 1.6); }
  splash(pos, k = 1) { this.burst(pos, Math.round(18 * k), ['#fff', '#bfe6ea', '#7fc9cf'], 3 * k, 7 * k, 1, [1.4, 1.4, 1.4], 14); }
  decal(x, y, z, s = 1) { this.d.setMatrixAt(this.di++ % 60, M.makeRotationY(Math.random() * 6).scale(new V(s, 1, s * (.7 + Math.random() * .5))).setPosition(x, y, z)); this.d.instanceMatrix.needsUpdate = true; }
  // big: a shock wave that goes out in every direction instead of a cone in front
  ring(pos, yaw, i, col = '#ffffff', big) { const r = this.rings[i % 3]; r.material.color.set(col); r.big = big; r.t = -i * .09; r.o = pos.clone(); r.yaw = yaw; }
  update(dt) {
    this.p.forEach((p, i) => { if (p.l <= 0) return; p.l -= dt; p.v.y -= p.g * dt; if (p.g < 3) { p.v.multiplyScalar(1 - dt * 1.2); p.x.x += Math.sin(p.l * 7 + p.r) * dt; } p.x.addScaledVector(p.v, dt); p.r += dt * 4; const k = p.l <= 0 ? 0 : Math.min(1, p.l / p.L * 2); this.m.setMatrixAt(i, M.compose(p.x, Q.setFromEuler(E.set(p.r, p.r * .7, 0)), new V(p.s.x * k, p.s.y * k, p.s.z * k))); }); this.m.instanceMatrix.needsUpdate = true;
    for (const r of this.rings) { if (r.t > .75) { r.visible = false; continue; } r.t += dt; if (r.t < 0) continue; r.visible = true; const k = r.t / .75; const go = r.big ? 0 : k * 9; r.position.set(r.o.x + Math.sin(r.yaw) * go, r.o.y + .3 - (r.big ? k * .4 : 0), r.o.z + Math.cos(r.yaw) * go); if (r.big) r.rotation.set(Math.PI / 2, 0, 0); else r.rotation.set(0, r.yaw, 0); r.scale.setScalar(.4 + k * (r.big ? 17 : 6)); r.material.opacity = (1 - k) * .8; }
  }
}
