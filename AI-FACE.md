# AI-assisted Trump face

The USA character uses a 468-vertex face estimated by MediaPipe Face Landmarker from a public-domain official portrait. The GLB embeds the portrait as a projected texture. The suit and hair are stylized geometry. The scalp texture samples the portrait’s hair region. Depth is estimated from one image, so the sides and back are approximate.

Reference photo: Daniel Torok, official 2025 portrait, https://commons.wikimedia.org/wiki/File:Donald_Trump_official_portrait,_2025_(headshot).jpg

MediaPipe: https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker
Canonical topology: https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/modules/face_geometry/data/canonical_face_model.obj
MediaPipe source license: Apache 2.0, https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE

## Rebuild

Install Python 3.11 and the MediaPipe dependencies for your platform. Download the Face Landmarker model from the official Google Face Landmarker model page and the canonical OBJ linked above. Run from this project directory

```sh
python3 tools/build-landmark-head.py \
  --photo /path/to/portrait.jpg \
  --model /path/to/face_landmarker.task \
  --canonical /path/to/canonical_face_model.obj \
  --output heads/USA.glb
```

The script needs `mediapipe==0.10.21`, `numpy<2` and Pillow. Some platforms require graphics services even when using CPU inference. Use a clear, upright frontal portrait. The output includes a face surface and a stylized hair cap with projected color. The back of the head and hair shape are approximations.

To use another country's model, add the corresponding GLB and configure its entry in `head-assets.js`. This exporter produces aligned geometry, so set `aligned: true`. The other leaders have not been reconstructed yet.
