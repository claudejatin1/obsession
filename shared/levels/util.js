// Orientation of something mounted against a wall: N means "against the north wall, facing south".
export const N = 0, S = Math.PI, W = Math.PI / 2, E = -Math.PI / 2;

// Scatter non-solid clutter so no room is bare. Kept away from walls so decals lie flat.
export function scatter(b, rng, roomId, types, n) {
  const r = b.roomById[roomId];
  for (let i = 0; i < n; i++) {
    b.prop(rng.pick(types), rng.range(r.x + 0.7, r.x + r.w - 0.7), rng.range(r.z + 0.7, r.z + r.d - 0.7), rng.range(0, 6.28), { v: rng.int(0, 7) });
  }
}

// Place `items` in randomly chosen spots so nothing sits in the same place twice in a row.
// spot = [x, z, height above floor]
export function hideItems(b, rng, spots, items) {
  const chosen = rng.shuffle(spots);
  if (items.length > chosen.length) throw new Error(b.id + ': not enough item spots');
  items.forEach(([id, kind, extra], i) => {
    const [x, z, y] = chosen[i];
    b.obj(id, extra?.type ?? 'item', x, z, { y, kind, ...extra });
  });
  return chosen.slice(items.length);
}

export function lockerAt(b, id, x, z, rot) {
  b.prop('locker', x, z, rot, { v: 1 });
  const fx = Math.sin(rot), fz = Math.cos(rot);
  b.obj(id, 'hide', x + fx * 0.32, z + fz * 0.32, { y: 1.2, exit: [x + fx * 0.8, z + fz * 0.8], yaw: rot + Math.PI, inside: [x, z] });
}
