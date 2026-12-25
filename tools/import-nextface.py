"""Convert an authorized NextFace OBJ into a SlapFirst candidate mesh asset."""
import argparse
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def sub(a, b):
    return tuple(x-y for x,y in zip(a,b))

def dot(a,b):
    return sum(x*y for x,y in zip(a,b))

def unit(a):
    length = math.sqrt(dot(a,a))
    if length < 1e-9:
        raise ValueError("Landmarks must be distinct and non-collinear")
    return tuple(x/length for x in a)

def cross(a,b):
    return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])

def read_obj(path):
    vertices, triangles = [], []
    for line in path.read_text().splitlines():
        parts = line.split()
        if not parts or parts[0].startswith("#"):
            continue
        if parts[0] == "v":
            vertices.append(tuple(map(float, parts[1:4])))
        elif parts[0] == "f":
            indices = []
            for item in parts[1:]:
                index = int(item.split("/")[0])
                index = index - 1 if index > 0 else len(vertices) + index
                if not 0 <= index < len(vertices):
                    raise ValueError("OBJ contains an invalid vertex index")
                indices.append(index)
            for i in range(1,len(indices)-1):
                triangles.append((indices[0],indices[i],indices[i+1]))
    if not vertices or not triangles:
        raise ValueError("OBJ must contain vertices and faces")
    return vertices, triangles

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--obj", type=Path, required=True)
    parser.add_argument("--landmarks", type=Path, required=True,
                        help="JSON with left_eye, right_eye, chin, nose 3D coordinates in OBJ space")
    parser.add_argument("--leader", choices=["USA","CHN","IND","RUS","FRA","GBR","DEU"], required=True)
    parser.add_argument("--output", type=Path, required=True, help="Candidate mesh-data.js path")
    parser.add_argument("--base", type=Path, default=ROOT/"mesh-data.js")
    parser.add_argument("--skin", default=None, help="Optional #RRGGBB flat color")
    parser.add_argument("--keep-hair", action="store_true", help="Retain original hair polygons")
    args = parser.parse_args()
    marks = json.loads(args.landmarks.read_text())
    left,right,chin,nose = [tuple(map(float,marks[k])) for k in ("left_eye","right_eye","chin","nose")]
    if any(len(v)!=3 for v in (left,right,chin,nose)):
        raise ValueError("Each landmark must contain three coordinates")
    mid = tuple((a+b)/2 for a,b in zip(left,right))
    axis_x = unit(sub(right,left))
    delta = sub(chin,mid)
    axis_y = unit(sub(delta,tuple(dot(delta,axis_x)*v for v in axis_x)))
    axis_z = unit(cross(axis_x,axis_y))
    if dot(sub(nose,mid),axis_z) < 0:
        axis_z = tuple(-v for v in axis_z)
    scale = .64 / math.sqrt(dot(sub(right,left),sub(right,left)))
    scale_y = 1.19 / dot(delta,axis_y)
    def transform(v):
        d = sub(v,mid)
        return [round(dot(d,axis_x)*scale,5),
                round(-.47+dot(d,axis_y)*scale_y,5),
                round(.62+dot(d,axis_z)*scale,5)]
    raw = args.base.read_text().strip()
    prefix = "globalThis.SLAP_MESHES="
    if not raw.startswith(prefix) or not raw.endswith(";"):
        raise ValueError("Unrecognized SlapFirst asset")
    data = json.loads(raw[len(prefix):-1])
    codes = ["USA","CHN","IND","RUS","FRA","GBR","DEU"]
    index = codes.index(args.leader)
    skin = ["#d99b73","#dca080","#c78d66","#dca27e","#d9a080","#d99e7b","#d9a587"][index]
    skin = args.skin or skin
    if len(skin)!=7 or skin[0]!="#":
        raise ValueError("Skin color must be #RRGGBB")
    int(skin[1:],16)
    hair = ["#e5b750","#292623","#e2dfd5","#a48b71","#42352b","#66584a","#a29b8e"][index]
    original = data[index]["faces"]
    # Keep the suit and neck, and optionally the original sculpted hair.
    retained = [f for f in original if sum(p[1] for p in f["p"])/3 > .88
                or (args.keep_hair and f["col"] == hair and sum(p[1] for p in f["p"])/3 < -1.0)]
    vertices, triangles = read_obj(args.obj)
    points = [transform(v) for v in vertices]
    data[index]["faces"] = retained + [{"p":[points[i] for i in t],"col":skin} for t in triangles]
    args.output.write_text(prefix+json.dumps(data,separators=(",",":"))+";\n")
    print(f"Wrote {args.output} with {len(triangles)} imported face triangles.")

if __name__ == "__main__":
    main()
