// Is anything solid inside the space cars drive through?  node tools/clip-audit.mjs <track,track…> [quality]
// Every vertex of every prop and of the road's own furniture is tested against the driving envelope (road surface to
// 4 m above it, kerb to kerb) of the circuit and of each of its routes. Things meant to be there (obstacles) are listed apart.
import { chromium } from 'playwright';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
for (const id of (process.argv[2] || 'solstice').split(',')) {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('file://' + process.cwd() + '/dist/index.html#q=' + (process.argv[3] || 'high') + '&sky=128x16&nodr&keepgeo&track=' + id);
  while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
  const out = await page
    .evaluate(() => {
      const g = window.__game,
        T = g.track,
        paths = [T, ...T.routes],
        CELL = 24,
        hash = new Map(),
        F = new T.constructor.Frame();
      const key = (x, y, z) => Math.floor(x / CELL) + ',' + Math.floor(y / CELL) + ',' + Math.floor(z / CELL);
      paths.forEach((p, pi) => {
        for (let k = 0; k < p.count; k++) {
          const q = key(p.pos[k * 3], p.pos[k * 3 + 1], p.pos[k * 3 + 2]);
          let a = hash.get(q);
          if (!a) hash.set(q, (a = []));
          a.push(pi, k);
        }
      });
      // is the point in the driving envelope of some path (other than `own`)? → [path index, sample] or null
      const inside = (x, y, z, own) => {
        const cx = Math.floor(x / CELL),
          cy = Math.floor(y / CELL),
          cz = Math.floor(z / CELL);
        for (let ix = cx - 1; ix <= cx + 1; ix++)
          for (let iy = cy - 1; iy <= cy + 1; iy++)
            for (let iz = cz - 1; iz <= cz + 1; iz++) {
              const a = hash.get(ix + ',' + iy + ',' + iz);
              if (!a) continue;
              for (let i = 0; i < a.length; i += 2) {
                const pi = a[i],
                  k = a[i + 1];
                if (pi === own) continue;
                const p = paths[pi],
                  dx = x - p.pos[k * 3],
                  dy = y - p.pos[k * 3 + 1],
                  dz = z - p.pos[k * 3 + 2];
                if (dx * dx + dy * dy + dz * dz > 60 * 60) continue;
                p.frameAt(k, F);
                const al = dx * F.tx + dy * F.ty + dz * F.tz;
                if (al < -1.1 || al > 1.1) continue;
                const d = dx * F.rx + dy * F.ry + dz * F.rz,
                  h = dx * F.nx + dy * F.ny + dz * F.nz,
                  hw = F.halfWidth,
                  kc = F.kc || 0;
                if (kc > 1e-4) {
                  const R = 1 / kc,
                    rho = Math.hypot(d, h - R),
                    ang = Math.atan2(d, R - h);
                  if (rho < R - 0.4 && rho > R - 4 && Math.abs(ang) * R < hw - 0.3) return [pi, k];
                } else if (Math.abs(d) < hw - 0.3 && h > 0.4 && h < 4) return [pi, k];
              }
            }
        return null;
      };
      const res = {},
        note = (name, hit) => {
          const p = paths[hit[0]],
            where = (hit[0] ? p.name + ' j' : 's') + (hit[0] ? hit[1] : Math.round(hit[1] * T.ds));
          const r = (res[name] = res[name] || { n: 0, at: [] });
          r.n++;
          if (r.at.length < 5 && !r.at.includes(where)) r.at.push(where);
        };
      // props
      const sc = g.world.scenery.sc,
        M = new Float32Array(16);
      for (const b of sc.built)
        for (const mesh of [b.solid, b.glow]) {
          if (!mesh) continue;
          const P = mesh.geometry.attributes.position.array,
            IM = mesh.instanceMatrix.array,
            nV = P.length / 3,
            stepV = Math.max(1, Math.floor(nV / 400));
          for (let i = 0; i < b.n; i++) {
            M.set(IM.subarray(i * 16, i * 16 + 16));
            for (let v = 0; v < nV; v += stepV) {
              const px = P[v * 3],
                py = P[v * 3 + 1],
                pz = P[v * 3 + 2],
                x = M[0] * px + M[4] * py + M[8] * pz + M[12],
                y = M[1] * px + M[5] * py + M[9] * pz + M[13],
                z = M[2] * px + M[6] * py + M[10] * pz + M[14];
              const hit = inside(x, y, z, -1);
              if (hit) {
                note(b.prop, hit);
                break;
              }
            }
          }
        }
      // the road's own furniture (rails, hoops, shells) against the *other* paths
      const tm = g.world.trackMesh,
        groups = [[tm, 0], ...tm.subs.map((s, i) => [s, i + 1])];
      for (const [m, own] of groups)
        m.group.traverse((o) => {
          if (!o.isMesh || !o.geometry || o.isInstancedMesh) return;
          let top = o;
          while (top.parent && top.parent !== m.group) top = top.parent;
          if (own === 0 && tm.subs.some((s) => s.group === top)) return;
          const P = o.geometry.attributes.position.array,
            E = o.matrixWorld.elements,
            nV = P.length / 3;
          for (let v = 0; v < nV; v += 3) {
            const px = P[v * 3],
              py = P[v * 3 + 1],
              pz = P[v * 3 + 2],
              x = E[0] * px + E[4] * py + E[8] * pz + E[12],
              y = E[1] * px + E[5] * py + E[9] * pz + E[13],
              z = E[2] * px + E[6] * py + E[10] * pz + E[14];
            const hit = inside(x, y, z, own);
            if (hit) note((own ? paths[own].name : 'circuit') + ' road furniture', hit);
          }
        });
      // other loose meshes in the scenery (lofted shells and the like)
      g.world.scenery.group.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes.position || o.isPoints) return;
        const P = o.geometry.attributes.position.array,
          E = o.matrixWorld.elements,
          nV = P.length / 3,
          st = Math.max(1, Math.floor(nV / 60000));
        for (let v = 0; v < nV; v += st) {
          const px = P[v * 3],
            py = P[v * 3 + 1],
            pz = P[v * 3 + 2],
            x = E[0] * px + E[4] * py + E[8] * pz + E[12],
            y = E[1] * px + E[5] * py + E[9] * pz + E[13],
            z = E[2] * px + E[6] * py + E[10] * pz + E[14];
          const hit = inside(x, y, z, -1);
          if (hit) note('scenery mesh ' + (o.name || o.geometry.type) + ' (' + nV + 'v)', hit);
        }
      });
      const meant = new Set(T.obstacles.map((o) => 'x_' + o.kind));
      return Object.entries(res)
        .map(([k, r]) => `${meant.has(k) ? '   (obstacle) ' : '   '}${k} ×${r.n} @ ${r.at.join(', ')}`)
        .join('\n');
    })
    .catch((e) => 'ERR ' + e.message);
  console.log(id + ':\n' + (out || '   nothing in the way') + (errs.length ? '\n' + errs.join('\n') : ''));
  await page.close();
}
await browser.close();
