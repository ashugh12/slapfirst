# Three.js arena

The arena uses a locally bundled Three.js WebGL renderer. It loads the existing polygon characters by default. If WebGL initialization fails, the original Canvas renderer is used.

## Add a textured head

1. In Blender, prepare an authorized head mesh with its hair and materials. Orient it upright with +Y up and the face looking toward +Z in glTF coordinates. Blender's glTF exporter performs the axis conversion from Blender's own coordinates.
2. Export as a binary glTF (.glb) with textures embedded. Export only the head, without the suit or camera.
3. Name the file using the corresponding code and put it in `heads/`. Supported names are USA.glb, CHN.glb, IND.glb, RUS.glb, FRA.glb, GBR.glb and DEU.glb.
4. In `head-assets.js`, set the matching entry, for example `USA: './heads/USA.glb'`.
5. Refresh the local website. The loader fits the head to the arena's head height and retains the existing suit. If loading fails, the original character remains visible.

The head is centered automatically. For best results, align its origin, proportions and neck in Blender. Automatic fitting does not reconstruct missing geometry or create a likeness from a photo.

The server must be started with `python3 server.py --port 8000`. Three.js modules and GLB files need HTTP serving. The Three.js license is included in `vendor/three/LICENSE`.

For NextFace evaluation, see `NEXTFACE.md`. The NextFace repository and its model assets have separate usage terms. Verify rights before publishing any reconstructed model.
