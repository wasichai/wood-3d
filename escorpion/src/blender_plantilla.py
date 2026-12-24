# Escorpión de triplay: modelo y animación de armado para Blender (3.6 o posterior).
# __INFO__
# Uso: pestaña Scripting > Open > este archivo > Run Script. Luego, barra espaciadora para reproducir.
# Crea una escena NUEVA. No borra ni modifica las escenas, objetos o materiales que ya tengas.
import bpy, json, math
from mathutils import Matrix, Vector

# ---------------- Ajustes ----------------
UNIDAD = 0.01          # unidades de Blender por mm (0.01: 1 m de Blender = 100 mm reales)
FPS = 24
INICIO = 24            # cuadros con solo el título
CUADROS_PASO = 30      # duración de cada paso: entra, encaja y pausa
CUADROS_FINAL = 120    # vuelta final con el modelo terminado
ESPESOR = __ESPESOR__  # mm
EXPORTAR_FBX = ""      # ruta completa, por ejemplo r"C:\maquetas\escorpion.fbx"; vacío = no exportar
PIEZAS = json.loads(r'''__DATOS__''')

# ---------------- Escena nueva ----------------
esc = bpy.data.scenes.new("Escorpion_Armado")
if bpy.context.window:
    bpy.context.window.scene = esc
capa_vista = esc.view_layers[0]
def coleccion(nombre):
    c = bpy.data.collections.new(nombre); esc.collection.children.link(c); return c
col_piezas, col_grab = coleccion("ESC_Piezas"), coleccion("ESC_Grabado")
col_rot, col_set = coleccion("ESC_Rotulos"), coleccion("ESC_Estudio")

def material(nombre, color, rugosidad=.65, emision=0):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; m.diffuse_color = (*color, 1)
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rugosidad
    if emision:
        clave = "Emission Color" if "Emission Color" in b.inputs else "Emission"
        b.inputs[clave].default_value = (*color, 1); b.inputs["Emission Strength"].default_value = emision
    return m
MADERA = {g: material("ESC_" + g, c) for g, c in {
    'espina': (.62, .40, .20), 'patas': (.70, .48, .27), 'costillas': (.76, .55, .33), 'cabeza': (.66, .43, .22),
    'brazos': (.70, .48, .27), 'garras': (.62, .40, .20), 'anillos': (.78, .58, .36)}.items()}
CANTO = material("ESC_canto_quemado", (.10, .045, .02), .8)
TINTA = material("ESC_grabado", (.06, .025, .012), .9)
ROTULO = material("ESC_rotulo", (.95, .97, 1), .5, 1.2)
FONDO = material("ESC_fondo", (.045, .16, .36), .9)

# ---------------- Piezas ----------------
def a_malla(curva, nombre, col, mats):
    """Convierte una curva temporal en objeto de malla y elimina solo esa curva."""
    tmp = bpy.data.objects.new(nombre + "_tmp", curva); esc.collection.objects.link(tmp)
    capa_vista.update()
    dg = capa_vista.depsgraph; dg.update()
    malla = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg)); malla.name = nombre
    bpy.data.objects.remove(tmp); bpy.data.curves.remove(curva)
    malla.materials.clear()
    for m in mats: malla.materials.append(m)
    ob = bpy.data.objects.new(nombre, malla); col.objects.link(ob); return ob
def curva(nombre, lineas, cerrada, z=0):
    c = bpy.data.curves.new(nombre, 'CURVE'); c.dimensions = '2D' if cerrada else '3D'
    if cerrada: c.fill_mode = 'BOTH'
    for l in lineas:
        s = c.splines.new('POLY'); s.points.add(len(l) - 1); s.use_cyclic_u = cerrada
        for p, (x, y) in zip(s.points, l): p.co = (x * UNIDAD, y * UNIDAD, z, 1)
    return c
objetos = []
for p in PIEZAS:
    U, V = Vector(p['U']), Vector(p['V']); W = U.cross(V)
    c = curva(p['cod'], [p['cont']] + p['agujeros'], True); c.extrude = ESPESOR * UNIDAD / 2
    ob = a_malla(c, f"{p['cod']}_{p['nombre']}", col_piezas, [MADERA[p['grupo']], CANTO])
    for f in ob.data.polygons:                       # caras claras, cantos quemados
        f.use_smooth = False; f.material_index = 0 if abs(f.normal.z) > .5 else 1
    R = Matrix((U, V, W)).transposed(); ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = R.to_quaternion(); ob.location = Vector(p['o']) * UNIDAD
    c = curva(p['cod'] + "_g", p['grab'], False, (ESPESOR / 2 + .03) * UNIDAD)
    c.bevel_depth = .16 * UNIDAD; c.bevel_resolution = 0
    g = a_malla(c, f"{p['cod']}_grabado", col_grab, [TINTA]); g.parent = ob
    objetos.append(ob)

# ---------------- Animación del armado ----------------
def clave(ob, ruta, cuadro): ob.keyframe_insert(data_path=ruta, frame=cuadro)
esc.render.fps = FPS; esc.frame_start = 1
def cuadro_de(i): return INICIO + i * CUADROS_PASO
FIN_ARMADO = cuadro_de(len(PIEZAS)); esc.frame_end = FIN_ARMADO + CUADROS_FINAL
for i, (p, ob) in enumerate(zip(PIEZAS, objetos)):
    f, final = cuadro_de(i), ob.location.copy()
    puntos = [final + Vector(d) * UNIDAD for d in p['ruta']] + [final]
    if i == 0: puntos = [final + Vector((0, 0, 60)) * UNIDAD, final]
    ob.scale = (.001,) * 3; clave(ob, 'scale', 1); clave(ob, 'scale', f)          # la escala sí viaja en el FBX
    ob.scale = (1, 1, 1); clave(ob, 'scale', f + 5)
    cuadros = [f + 5, f + 24] if len(puntos) == 2 else [f + 5, f + 15, f + 24]
    for q, k in zip(puntos, cuadros): ob.location = q; clave(ob, 'location', k)
    esc.timeline_markers.new(f"{i+1:02d} {p['cod']}", frame=f)
esc.timeline_markers.new("Terminado", frame=FIN_ARMADO)

# ---------------- Cámara, luces y rótulos ----------------
centro = Vector((15, 0, 66)) * UNIDAD
pivote = bpy.data.objects.new("ESC_giro_camara", None); col_set.objects.link(pivote); pivote.location = centro
camd = bpy.data.cameras.new("ESC_camara"); camd.lens = 50; camd.clip_start = .05; camd.clip_end = 200
cam = bpy.data.objects.new("ESC_camara", camd); col_set.objects.link(cam); cam.parent = pivote
cam.location = Vector((0, -640, 235)) * UNIDAD
cam.rotation_euler = (-cam.location).to_track_quat('-Z', 'Y').to_euler(); esc.camera = cam
for k, ang in ((1, 28), (FIN_ARMADO, 62), (esc.frame_end, 62 + 360)):
    pivote.rotation_euler = (0, 0, math.radians(ang)); clave(pivote, 'rotation_euler', k)
def luz(nombre, pos, potencia, tam, color):
    d = bpy.data.lights.new(nombre, 'AREA'); d.energy = potencia; d.size = tam; d.color = color
    o = bpy.data.objects.new(nombre, d); col_set.objects.link(o); o.location = Vector(pos) * UNIDAD
    o.rotation_euler = (centro - o.location).to_track_quat('-Z', 'Y').to_euler()
luz("ESC_luz_principal", (260, -330, 420), 420, 2.0, (1, .93, .82))
luz("ESC_luz_relleno", (-420, -180, 220), 130, 3.5, (.75, .86, 1))
luz("ESC_luz_contra", (-120, 420, 330), 260, 2.0, (1, .96, .9))
mundo = bpy.data.worlds.new("ESC_mundo"); mundo.use_nodes = True; esc.world = mundo
fondo = next((n for n in mundo.node_tree.nodes if n.type == 'BACKGROUND'), None)
if fondo: fondo.inputs[0].default_value = (.05, .17, .38, 1); fondo.inputs[1].default_value = .55
R = 60; suelo = bpy.data.meshes.new("ESC_suelo")
suelo.from_pydata([(-R, -R, 0), (R, -R, 0), (R, R, 0), (-R, R, 0)], [], [(0, 1, 2, 3)]); suelo.materials.append(FONDO)
col_set.objects.link(bpy.data.objects.new("ESC_suelo", suelo))
def rotulo(texto, tam, y, desde, hasta):
    """Texto fijo delante de la cámara, visible solo entre dos cuadros."""
    d = bpy.data.curves.new("ESC_texto", 'FONT'); d.body = texto; d.size = tam; d.align_x = 'CENTER'; d.materials.append(ROTULO)
    o = bpy.data.objects.new("ESC_" + texto[:24], d); col_rot.objects.link(o); o.parent = cam; o.location = (0, y, -3)
    for k, oculto in ((1, desde > 1), (desde, False), (hasta, True)):
        if k <= esc.frame_end:
            o.hide_render = o.hide_viewport = oculto; clave(o, 'hide_render', k); clave(o, 'hide_viewport', k)
rotulo("Escorpión de triplay", .13, .42, 1, INICIO)
for i, p in enumerate(PIEZAS):
    a = cuadro_de(i)
    rotulo(f"Paso {i+1} de {len(PIEZAS)}   {p['cod']}  {p['nombre']}", .085, -.47, a, a + CUADROS_PASO)
    rotulo(p['hacia'], .055, -.56, a, a + CUADROS_PASO)
rotulo("Terminado", .13, -.52, FIN_ARMADO, esc.frame_end + 1)
esc.render.resolution_x, esc.render.resolution_y = 1920, 1080
esc.frame_set(1)
print(f"Listo: {len(objetos)} piezas, {esc.frame_end} cuadros, escena '{esc.name}'")

# ---------------- FBX para Unity (opcional) ----------------
if EXPORTAR_FBX:
    for o in capa_vista.objects: o.select_set(o.name in col_piezas.objects or o.name in col_grab.objects)
    bpy.ops.export_scene.fbx(filepath=EXPORTAR_FBX, use_selection=True, object_types={'MESH'}, apply_scale_options='FBX_SCALE_ALL',
        axis_forward='-Z', axis_up='Y', use_mesh_modifiers=True, bake_anim=True, bake_anim_use_all_bones=False,
        bake_anim_use_nla_strips=False, bake_anim_use_all_actions=False, bake_anim_simplify_factor=0)
    print("FBX guardado en", EXPORTAR_FBX)
