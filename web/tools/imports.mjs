// Where the libraries are, and how to write their imports out in full. The page has an import map for them, but a worker cannot use one, so serve.mjs and build-site.mjs both do this.
export const IMPORTS = { three: 'three/build/three.module.js', 'three/addons/': 'three/examples/jsm/', 'three-bvh-csg': 'three-bvh-csg/build/index.module.js', 'three-mesh-bvh': 'three-mesh-bvh/build/index.module.js' };
/** The file in node_modules that a name stands for, or null. */
export const library = (spec) => { const key = Object.keys(IMPORTS).find(k => k.endsWith('/') ? spec.startsWith(k) : spec === k); return key ? IMPORTS[key] + spec.slice(key.length) : null; };
/** Writes every library import in some code as a path. to(file) gives the path for a file in node_modules. */
export const written = (code, to) => code.replace(/(\bfrom\s*|\bimport\s*)(['"])(three[^'"]*)\2/g, (all, word, q, spec) => { const f = library(spec); return f ? `${word}${q}${to(f)}${q}` : all; });
