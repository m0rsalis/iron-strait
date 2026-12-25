// Thins the rock scans to a budget: node rocks.mjs in.glb out.glb [ratio]
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { simplify, weld } from '@gltf-transform/functions'; import { MeshoptSimplifier } from 'meshoptimizer';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const d = await io.read(process.argv[2]), n = () => d.getRoot().listMeshes().map((m) => m.listPrimitives().reduce((a, p) => a + p.getIndices().getCount() / 3, 0)).join(' '); const b = n(); await d.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: +(process.argv[4] || .28), error: .02 })); console.log(b, '->', n()); await io.write(process.argv[3], d);
