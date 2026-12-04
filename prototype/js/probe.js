// Dev only (?probe): window.__probeSet(car, 'front'|'rear'|'side'|'q', dist, h, ty) frames one car head-on.
export function probe(api, { camera }) {
  const st = { i: 0, yaw: 0, dist: 7, h: 1.0, ty: 0.6 };
  const views = { front: 0, rear: Math.PI, side: Math.PI / 2, q: -0.6 };
  window.__probeSet = (i, view = 'front', dist = 7, h = 1.0, ty = 0.6) => {
    Object.assign(st, { i, yaw: views[view] ?? 0, dist, h, ty });
    api.goTo(i); api.pos.snap(i);
    const s = api.slots[i];
    return s.state;
  };
  setInterval(() => {
    const s = api.slots[st.i];
    if (s.state !== 'ready') return;
    s.enter.snap(0); s.inertia = 0;
    s.yaw.snap(s.yaw.x + (st.yaw - s.pivot.rotation.y));
    camera.clearViewOffset();
    camera.position.set(0, st.h, st.dist);
    camera.lookAt(0, st.ty, 0); camera.updateProjectionMatrix();
    api.kick();
  }, 100);
}
