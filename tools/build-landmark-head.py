"""Build an approximate textured face GLB from a photo using MediaPipe landmarks.

Requires mediapipe==0.10.21, numpy and Pillow. The canonical OBJ must be the
MediaPipe canonical_face_model.obj. Output is a face surface, not a full head.
"""
import argparse
import io
import json
import math
import struct
from pathlib import Path

import mediapipe as mp
import numpy as np
from PIL import Image, ImageOps

def write_glb(path, positions, normals, uvs, triangles, jpeg):
    data = bytearray()
    views = []
    def view(blob, target=None):
        while len(data)%4: data.append(0)
        start = len(data)
        data.extend(blob)
        item = {"buffer":0,"byteOffset":start,"byteLength":len(blob)}
        if target: item["target"] = target
        views.append(item)
        return len(views)-1
    def floats(values):
        return np.asarray(values,dtype="<f4").tobytes()
    pos = view(floats(positions),34962)
    norm = view(floats(normals),34962)
    uv = view(floats(uvs),34962)
    idx = view(np.asarray(triangles,dtype="<u2").tobytes(),34963)
    image = view(jpeg)
    while len(data)%4: data.append(0)
    document = {
      "asset":{"version":"2.0","generator":"SlapFirst MediaPipe face workflow"},
      "scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"mesh":0}],
      "meshes":[{"primitives":[{"attributes":{"POSITION":0,"NORMAL":1,"TEXCOORD_0":2},"indices":3,"material":0}]}],
      "materials":[{"doubleSided":True,"pbrMetallicRoughness":{"baseColorTexture":{"index":0},"metallicFactor":0,"roughnessFactor":0.9}}],
      "textures":[{"source":0}],"images":[{"bufferView":image,"mimeType":"image/jpeg"}],
      "buffers":[{"byteLength":len(data)}],"bufferViews":views,
      "accessors":[
        {"bufferView":pos,"componentType":5126,"count":len(positions),"type":"VEC3","min":np.min(positions,axis=0).tolist(),"max":np.max(positions,axis=0).tolist()},
        {"bufferView":norm,"componentType":5126,"count":len(normals),"type":"VEC3"},
        {"bufferView":uv,"componentType":5126,"count":len(uvs),"type":"VEC2"},
        {"bufferView":idx,"componentType":5123,"count":int(np.asarray(triangles).size),"type":"SCALAR"}
      ]
    }
    js=json.dumps(document,separators=(",",":")).encode()
    js+=b" "*((-len(js))%4)
    total=12+8+len(js)+8+len(data)
    path.write_bytes(struct.pack("<III",0x46546c67,2,total)+struct.pack("<II",len(js),0x4e4f534a)+js+struct.pack("<II",len(data),0x004e4942)+data)

def main():
    p=argparse.ArgumentParser()
    for arg in ("photo","model","canonical","output"):
        p.add_argument("--"+arg,type=Path,required=True)
    args=p.parse_args()
    image=ImageOps.exif_transpose(Image.open(args.photo)).convert("RGB")
    image.thumbnail((1600,1600))
    pixels=np.asarray(image)
    options=mp.tasks.vision.FaceLandmarkerOptions(
      base_options=mp.tasks.BaseOptions(model_asset_path=str(args.model), delegate=mp.tasks.BaseOptions.Delegate.CPU),
      running_mode=mp.tasks.vision.RunningMode.IMAGE,num_faces=1)
    with mp.tasks.vision.FaceLandmarker.create_from_options(options) as detector:
        result=detector.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=pixels))
    if not result.face_landmarks:
        raise ValueError("No face detected in the portrait")
    h,w=pixels.shape[:2]
    landmarks=np.array([[p.x*w,p.y*h,p.z*w] for p in result.face_landmarks[0]][:468])
    triangles=[]
    for line in args.canonical.read_text().splitlines():
        if line.startswith("f "):
            ids=[int(x.split("/")[0])-1 for x in line.split()[1:]]
            for i in range(1,len(ids)-1): triangles.append([ids[0],ids[i],ids[i+1]])
    triangles=np.asarray(triangles,dtype=np.int64)
    if not len(triangles) or triangles.max()>=468: raise ValueError("Invalid canonical topology")
    eye1,eye2=landmarks[33,:2],landmarks[263,:2]
    mid=(eye1+eye2)/2
    span=np.linalg.norm(eye2-eye1)
    if span<1: raise ValueError("Invalid eye landmarks")
    right=(eye2-eye1)/span
    if right[0]<0: right=-right
    down=np.array([-right[1],right[0]])
    chin_distance=np.dot(landmarks[152,:2]-mid,down)
    if chin_distance<=1: raise ValueError("Use an upright, frontal portrait")
    xy=landmarks[:,:2]-mid
    eye_depth=(landmarks[33,2]+landmarks[263,2])/2
    positions=np.column_stack((xy@right*.94/span,
                               .47-(xy@down)*1.25/chin_distance,
                               .62-(landmarks[:,2]-eye_depth)*.94/span))
    uvs=landmarks[:,:2]/np.array([w,h])
    # Add a stylized scalp surface with color sampled from the portrait's hair.
    # Face Landmarker does not estimate hair geometry.
    hair_positions, hair_uvs, hair_triangles = [], [], []
    rings, segments = 7, 24
    for j in range(rings):
        t=j/(rings-1)*.995
        radius=math.cos(t*math.pi/2)
        for i in range(segments):
            angle=2*math.pi*i/segments
            x=.84*radius*math.sin(angle)-.12*t
            rise=math.sin(t*math.pi/2)
            y=(.70+.23*math.cos(angle))*(1-rise)+1.78*rise
            z=.68*radius*math.cos(angle)-.04
            hair_positions.append([x,y,z])
            pixel_x=mid[0]+math.sin(angle)*span*.60
            pixel_y=mid[1]-(.38+.66*t)*chin_distance
            hair_uvs.append([pixel_x/w,pixel_y/h])
    offset=len(positions)
    for j in range(rings-1):
        for i in range(segments):
            a=offset+j*segments+i
            b=offset+j*segments+(i+1)%segments
            c=offset+(j+1)*segments+(i+1)%segments
            d=offset+(j+1)*segments+i
            hair_triangles.extend([[a,b,c],[a,c,d]])
    positions=np.vstack((positions,np.asarray(hair_positions)))
    uvs=np.vstack((uvs,np.asarray(hair_uvs)))
    triangles=np.vstack((triangles,np.asarray(hair_triangles,dtype=np.int64)))
    # Orient triangles toward the viewer (+Z) for consistent lighting.
    a,b,c=(positions[triangles[:,i]] for i in range(3))
    normals_face=np.cross(b-a,c-a)
    if normals_face[:,2].sum()<0:
        triangles=triangles[:,::-1].copy()
        normals_face=-normals_face
    normals=np.zeros_like(positions)
    for i in range(3): np.add.at(normals,triangles[:,i],normals_face)
    lengths=np.linalg.norm(normals,axis=1)
    normals/=np.maximum(lengths[:,None],1e-10)
    jpeg=io.BytesIO()
    image.save(jpeg,format="JPEG",quality=92)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    write_glb(args.output,positions,normals,uvs,triangles,jpeg.getvalue())
    print(f"Wrote {args.output}: {len(positions)} vertices, {len(triangles)} triangles")

if __name__=="__main__":
    main()
