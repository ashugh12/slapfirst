# NextFace evaluation workflow

NextFace reconstructs a face from one or more photographs and exports an OBJ. Its README describes research and educational use only. Review the repository license and the separate Basel shape and albedo model terms before use. Obtain appropriate rights before any public or commercial deployment. The code and model weights are not bundled here.

1. Follow the upstream installation instructions at https://github.com/abdallahdib/NextFace, including its required model downloads and environment setup. The upstream project uses older dependencies, so a compatible Python/PyTorch environment may be needed. Check its CPU/CUDA configuration for your machine.
2. Run the upstream optimizer on an authorized frontal photo.

```sh
python optimizer.py --input /path/to/portrait.jpg --output /path/to/nextface-result
```

For multiple photos of the same person use `--sharedIdentity` and an input directory. The upstream README describes the resulting `mesh0.obj` and texture maps.

3. Open the OBJ in Blender and inspect its orientation. Record the 3D coordinates of the eye centers, chin and nose in the original OBJ coordinate system. Copy the example landmarks JSON and replace its illustrative values. Left and right refer to the viewer's left and right.
4. From the SlapFirst project folder, create a candidate asset.

```sh
python3 tools/import-nextface.py \
  --obj /path/to/nextface-result/mesh0.obj \
  --landmarks /path/to/landmarks.json \
  --leader USA --output /path/to/candidate-mesh-data.js
```

The converter aligns the face to the arena's coordinate system and retains the suit and neck. Add `--keep-hair` to retain the original hair. This is an approximation. Inspect the candidate in Blender and adjust landmarks or hair as needed. The current Canvas renderer uses flat colors and does not display NextFace UV textures. Large meshes should be decimated in Blender before conversion.

5. Once the result and usage rights are verified, back up `mesh-data.js`, replace it with the candidate, and refresh the arena. The other six characters remain unchanged. A later run of `tools/bake-meshes.cjs` replaces the imported mesh.
