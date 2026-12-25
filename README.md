# SlapFirst

A political satire arcade featuring seven stylized leader caricatures. The selection is a curated list of the US, China, India, Russia, France, UK and Germany, as of December 2026.

## Run

Requires Python 3. Run from this folder

```sh
python3 server.py --port 8000
```

Open http://127.0.0.1:8000. If the port is occupied, choose another with `--port`.

Choose your country, select a leader, then click the portrait, press Slap Now or use Space. The two counters show slaps from people reporting the leader's country and from people reporting another country. Counts are shared across visitors to this server and stored in `votes.sqlite3`. Country is self-reported and unverified. Each click counts, so totals represent actions, not unique people. The server binds to localhost by default.

## Blender

Blender is optional for running the arena. The included meshes are procedural caricatures with flat-shaded triangles. To edit them in Blender, run

```sh
blender --background --python tools/blender-workflow.py -- import
```

This creates `slapfirst.blend` with seven editable meshes. Save your edits, then run

```sh
blender --background slapfirst.blend --python tools/blender-workflow.py -- export
```

Keep each object's `slap_index` and material assignments. The exporter writes local mesh coordinates to `mesh-data.js`. Apply desired object transforms to the mesh before exporting. Material colors come from each material's `slap_color` property.

The procedural source is in `scene.js`. Running `node tools/bake-meshes.cjs` regenerates the baked meshes and overwrites Blender edits.

## Checks

```sh
node --check scene.js
python3 -m unittest discover -s tests
```

## Three.js rendering

The arena now uses a bundled Three.js WebGL renderer with a Canvas fallback. For adding a textured Blender GLB head, see [THREEJS.md](THREEJS.md). No CDN or npm installation is needed to run the site.

## Satirical dialogue

The Trump character displays labeled synthetic parody dialogue at 10, 20, 30, 50 and 100 hits within a rolling 60-second window per browser tab. Audio plays at 10, 20, 30 and 50 hits. The 100-hit milestone currently uses a caption only. Clips queue without overlapping. Sound can be muted in the header. Milestones rearm when the rolling count drops below their thresholds.

The narrator is a synthetic fictional voice, not a Trump recording or voice clone. Dialogue is invented satire and is not a factual quotation. The Epstein reference is phrased as a question rather than a claim of involvement.
