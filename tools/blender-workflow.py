"""SlapFirst Blender workflow.

Import:
 blender --background --python tools/blender-workflow.py -- import
Edit the four mesh objects in the saved .blend file, then export:
 blender --background slapfirst.blend --python tools/blender-workflow.py -- export
Paths are resolved from this script. Export replaces mesh-data.js.
"""
import bpy
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSET = ROOT / "mesh-data.js"
MODE = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "import"

def import_meshes():
    data = json.loads(ASSET.read_text().removeprefix("globalThis.SLAP_MESHES=").strip().removesuffix(";"))
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    materials = {}
    for index, character in enumerate(data):
        vertices, polygons, colors = [], [], []
        for face in character["faces"]:
            start = len(vertices)
            for x, y, z in face["p"]:
                vertices.append((x, -z, -y))
            polygons.append((start, start+1, start+2))
            colors.append(face["col"])
        mesh = bpy.data.meshes.new(character["name"])
        mesh.from_pydata(vertices, [], polygons)
        mesh.update()
        obj = bpy.data.objects.new(character["name"], mesh)
        bpy.context.collection.objects.link(obj)
        obj["slap_index"] = index
        slots = {}
        for polygon, color in zip(mesh.polygons, colors):
            if color not in materials:
                mat = bpy.data.materials.new(color)
                mat.diffuse_color = tuple(int(color[i:i+2], 16)/255 for i in (1,3,5)) + (1,)
                mat["slap_color"] = color
                materials[color] = mat
            if color not in slots:
                slots[color] = len(mesh.materials)
                mesh.materials.append(materials[color])
            polygon.material_index = slots[color]
            polygon.use_smooth = False
        obj.location.x = (index - 1.5) * 3.5
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "slapfirst.blend"))

def export_meshes():
    objects = sorted((o for o in bpy.context.scene.objects if o.type == "MESH" and "slap_index" in o), key=lambda o: o["slap_index"])
    if len(objects) != 7:
        raise RuntimeError("Expected seven character meshes with slap_index properties.")
    result = []
    for obj in objects:
        mesh = obj.data
        mesh.calc_loop_triangles()
        faces = []
        for triangle in mesh.loop_triangles:
            points = []
            for vi in triangle.vertices:
                x, y, z = mesh.vertices[vi].co
                points.append([round(x, 5), round(-z, 5), round(-y, 5)])
            mat = mesh.materials[triangle.material_index]
            faces.append({"p": points, "col": mat.get("slap_color", "#999999")})
        result.append({"name": obj.name, "faces": faces})
    ASSET.write_text("globalThis.SLAP_MESHES=" + json.dumps(result, separators=(",", ":")) + ";\n")

if MODE == "import":
    import_meshes()
elif MODE == "export":
    export_meshes()
else:
    raise ValueError("Choose import or export.")
