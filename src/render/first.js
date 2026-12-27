// A graphics program is only finished when something is drawn with it for the first time, and the large ones take 20 ms and more: the first
// soldier, the first torpedo or the first falling tree stopped the picture. So everything that is still hidden is drawn once behind the
// loading screen, one copy each. Returns the function that hides it again.
export function reveal(scenes) {
  const back = [];
  for (const s of scenes) s.traverse((o) => {
    if (!o.visible) { o.visible = true; back.push(() => { o.visible = false; }); }
    const g = o.geometry; if (!g) return; if (g.isInstancedBufferGeometry && !g.instanceCount) { g.instanceCount = 1; back.push(() => { g.instanceCount = 0; }); }
    if (o.isInstancedMesh && !o.count) { o.count = 1; back.push(() => { o.count = 0; }); }
  });
  return () => { while (back.length) back.pop()(); };
}
