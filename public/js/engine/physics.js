// A thin wrapper round the Rapier physics engine.
import RAPIER from '../../vendor/rapier.mjs';

export const GROUP = { STATIC: 1, GULL: 2, RAG: 4, LOOT: 8 };
const pack = (member, filter) => (member << 16) | filter;
export const Q_STATIC = pack(GROUP.GULL, GROUP.STATIC);

export async function makePhysics() {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -16, z: 0 }), sg = pack(GROUP.STATIC, 0xffff), yq = a => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });
  const P = { R: RAPIER, world, owners: new Map() };
  P.solid = s => {
    const C = RAPIER.ColliderDesc; let d;
    if (s.t === 'box') d = C.cuboid(...s.h).setRotation(yq(s.ry)); else if (s.t === 'cyl') d = C.cylinder(s.hh, s.r); else if (s.t === 'ball') d = C.ball(s.r);
    else { const a = s.a, q = { x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) }, L = s.len / 2, T = 2; d = C.cuboid(s.w, T, L).setRotation(q); s.p = [s.p[0], s.p[1] - Math.sin(a) * L - Math.cos(a) * T, s.p[2] + Math.cos(a) * L - Math.sin(a) * T]; }
    world.createCollider(d.setTranslation(...s.p).setCollisionGroups(sg).setFriction(.8));
  };
  P.trimesh = (verts, tris) => world.createCollider(RAPIER.ColliderDesc.trimesh(verts, tris).setCollisionGroups(sg).setFriction(.8));
  P.kinematic = (o, pos, quat) => {
    const b = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x, pos.y, pos.z)); if (quat) b.setRotation(quat, true);
    if (o.parts) { b.named = {}; for (const q of o.parts) { const e = q.r ? RAPIER.ColliderDesc.cylinder(q.h / 2, q.r) : RAPIER.ColliderDesc.cuboid(q.w / 2, q.h / 2, q.d / 2).setRotation(yq(q.ry || 0)), c = world.createCollider(e.setTranslation(q.x || 0, q.y + q.h / 2, q.z || 0).setCollisionGroups(sg), b); P.owners.set(c.handle, b.handle); if (q.name) b.named[q.name] = c; } return b; } // hollow things: a floor, walls and a roof
    const h = o.h, d = o.r ? RAPIER.ColliderDesc.cylinder(h / 2, o.r) : RAPIER.ColliderDesc.cuboid(o.w / 2, h / 2, o.d / 2);
    const c = world.createCollider(d.setTranslation(0, h / 2 + (o.y || 0), 0).setCollisionGroups(sg), b); P.owners.set(c.handle, b.handle); b.colliderHandle = c.handle; return b;
  };
  P.moveKinematic = (b, p, q) => { b.setNextKinematicTranslation(p); b.setNextKinematicRotation(q); };
  const ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  P.cast = (o, d, max) => { ray.origin = o; ray.dir = d; return world.castRay(ray, max, true, undefined, Q_STATIC); };
  P.pack = pack; return P;
}
