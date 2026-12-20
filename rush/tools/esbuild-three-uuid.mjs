// DETERMINISM: THREE'S UUIDS (19 December; core/Determinism.js, docs/shared/render-architecture-plan.md). Every Object3D, geometry,
// material, texture and render target three makes draws 4 numbers from Math.random for its uuid (MathUtils.generateUUID). In
// deterministic mode Math.random is the one seeded stream the race draws from, so making one render object more or fewer (a
// renderer refactor, an effect made at load instead of later) moved the whole race's random numbers. This esbuild plugin rewrites
// ONLY that function in three's module, as it is loaded, so its four `Math.random()` become `(globalThis.__uuidRandom || Math.random)()`:
// Determinism.js gives it a stream of its own when det is on; otherwise __uuidRandom is unset and it is Math.random, as before.
// The text is matched EXACTLY; if a file of three's build holds a generateUUID that does not match, or no file was patched at
// all (three upgraded, or bundled from another file), the build FAILS: it never goes on quietly without the rewrite.
// Used by every tool that bundles the game: tools/build.mjs, tools/shader-usage.mjs, tools/shader-usage-card.mjs.
//   const uuid = threeUuid();  build({ ..., plugins: [..., uuid.plugin] });  uuid.check();   (check: throws if nothing was patched)
import { readFileSync } from 'node:fs';

const UUID_FROM = `function generateUUID() {

	const d0 = Math.random() * 0xffffffff | 0;
	const d1 = Math.random() * 0xffffffff | 0;
	const d2 = Math.random() * 0xffffffff | 0;
	const d3 = Math.random() * 0xffffffff | 0;
`;
const UUID_TO = UUID_FROM.replaceAll('Math.random()', '(globalThis.__uuidRandom || Math.random)()');

export function threeUuid() {
  const patched = [];
  const plugin = {
    name: 'three-uuid-random',
    setup(b) {
      b.onLoad({ filter: /[\\/]node_modules[\\/]three[\\/]build[\\/][^\\/]+\.js$/ }, (args) => {
        const src = readFileSync(args.path, 'utf8');
        if (!src.includes('generateUUID')) return null;
        const n = src.split(UUID_FROM).length - 1;
        if (n !== 1)
          throw new Error(
            `three-uuid-random: ${args.path} has generateUUID but its text matched ${n} times, not once (three changed?): tools/esbuild-three-uuid.mjs UUID_FROM`,
          );
        patched.push(args.path);
        return { contents: src.replace(UUID_FROM, () => UUID_TO), loader: 'js' };
      });
    },
  };
  const check = () => {
    if (!patched.length)
      throw new Error('three-uuid-random: no three module with generateUUID was loaded and patched (tools/esbuild-three-uuid.mjs UUID_FROM)');
  };
  return { plugin, patched, check };
}
