# Imagem da tela de entrada: barra com a anilha da academia. uso: python3 capa.py saida.png largura altura amostras fonte.ttf
import bpy, sys, math
from mathutils import Vector, Matrix
saida, W, H, N, fonte = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; C = S.collection
def mat(n, cor, rug, metal=0, bump=0, esc=400, **k):
    m = bpy.data.materials.new(n); m.use_nodes = True; T = m.node_tree; b = T.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*cor, 1); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    if bump:
        t = T.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = esc; t.inputs['Detail'].default_value = 6; u = T.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .0006; c = T.nodes.new('ShaderNodeTexCoord'); T.links.new(c.outputs['Object'], t.inputs['Vector']); T.links.new(t.outputs['Fac'], u.inputs['Height']); T.links.new(u.outputs['Normal'], b.inputs['Normal'])
        r = T.nodes.new('ShaderNodeMapRange'); t2 = T.nodes.new('ShaderNodeTexNoise'); t2.inputs['Scale'].default_value = 14; t2.inputs['Detail'].default_value = 8; T.links.new(c.outputs['Object'], t2.inputs['Vector']); T.links.new(t2.outputs['Fac'], r.inputs['Value']); r.inputs['To Min'].default_value = rug - .13; r.inputs['To Max'].default_value = rug + .13; T.links.new(r.outputs['Result'], b.inputs['Roughness'])
    return m
LAR = mat('laranja', (1, .105, .0), .4, bump=.35); PRE = mat('borracha', (.012, .012, .013), .46, bump=.45); LET = mat('letra', (.008, .008, .009), .38); ACO = mat('aco', (.78, .78, .8), .2, 1, bump=.08, esc=900); CHAO = mat('chao', (.018, .018, .019), .5, bump=.9, esc=260); BR = mat('branco', (.9, .9, .9), .45)
def torno(n, perfil, m, x=0, seg=256): # perfil: (raio, x) girado em volta do eixo X
    V = [(x + px, r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg)) for i in range(seg) for r, px in perfil]; k = len(perfil)
    F = [(i * k + j, i * k + j + 1, ((i + 1) % seg) * k + j + 1, ((i + 1) % seg) * k + j) for i in range(seg) for j in range(k - 1)]
    me = bpy.data.meshes.new(n); me.from_pydata(V, [], F); me.update(); o = bpy.data.objects.new(n, me); C.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    b = o.modifiers.new('b', 'BEVEL'); b.width = .0016; b.segments = 3; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(25); w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; return o
def anilha(m, x, e, R=.225, miolo=True):
    h = e / 2
    torno('anilha', [(.026, x * 0 - h), (R - .012, -h), (R, -h + .012), (R, h - .012), (R - .012, h), (R - .03, h), (R - .036, h - .008), (.098, h - .008), (.092, h + .001), (.062, h + .001), (.058, h - .002), (.026, h - .002)], m, x)
    if miolo: torno('cubo', [(.0255, h + .001), (.05, h + .001), (.053, h - .003)], ACO, x)
def texto(t, raio, tam, x, ang0, m, inv=False, esp=1.0): # letras em arco na face (plano YZ, olhando de +X)
    L = []
    for c in t:
        cu = bpy.data.curves.new(c, 'FONT'); cu.body = c; cu.font = FO; cu.size = tam; cu.extrude = .0022; cu.bevel_depth = .0005; cu.align_x = 'CENTER'; o = bpy.data.objects.new(c, cu); C.objects.link(o); cu.materials.append(m); bpy.context.view_layer.update(); L.append((o, (o.dimensions.x if c != ' ' else tam * .22) + tam * .075 * esp))
    tot = sum(w for _, w in L) / raio; a = ang0 + (tot / 2 if not inv else -tot / 2)
    for o, w in L:
        a -= (w / 2 / raio) * (1 if not inv else -1); rr = raio if not inv else raio + tam * .68
        base = Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0))).to_4x4() # x da letra -> Y, y da letra -> Z, frente -> X
        g = Matrix.Rotation(a - math.pi / 2 + (math.pi if inv else 0), 4, 'X'); o.matrix_world = Matrix.Translation((x, rr * math.cos(a), rr * math.sin(a))) @ g @ base; a -= (w / 2 / raio) * (1 if not inv else -1)
FO = bpy.data.fonts.load(fonte); Z = .225
anilha(LAR, 0, .056); anilha(PRE, -.066, .07); anilha(PRE, -.14, .07); anilha(LAR, -.203, .05); anilha(PRE, -1.6, .07); anilha(LAR, -1.67, .056)
f = .0202
texto('REVOLUTION FIT', .128, .062, f, math.pi / 2, LET); texto('20 KG', .128, .062, f, -math.pi / 2, LET, inv=True)
torno('luva', [(.0001, .165), (.022, .165), (.025, .162), (.025, -.25), (.036, -.25), (.036, -.275), (.0145, -.275), (.0145, -1.55), (.036, -1.55), (.025, -1.57), (.025, -1.9)], ACO)
torno('presilha', [(.0255, .034), (.043, .034), (.046, .037), (.046, .061), (.043, .064), (.0255, .064)], PRE)
bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -Z)); bpy.context.object.data.materials.append(CHAO)
def luz(loc, alvo, tam, ty, w, cor):
    d = bpy.data.lights.new('l', 'AREA'); d.shape = 'RECTANGLE'; d.size = tam; d.size_y = ty; d.energy = w; d.color = cor; o = bpy.data.objects.new('l', d); C.objects.link(o); o.location = loc; o.rotation_euler = (Vector(alvo) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
luz((1.1, 1.3, 1.25), (0, 0, 0), .35, 1.3, 26, (1, .96, .9))       # principal, de lado e de cima
luz((-.6, -1.5, 1.1), (0, 0, .05), .25, 1.6, 34, (1, .55, .25))    # contorno laranja
luz((-1.9, .9, 1.5), (-.4, 0, 0), .4, 2, 40, (.85, .92, 1))        # contorno frio por trás
luz((2.2, -.6, .15), (0, 0, 0), .5, .9, 4, (1, .9, .8))            # enche a sombra
luz((1.5, .1, .5), (.16, 0, 0), .5, .5, 7, (1, 1, 1))                 # reflexo na ponta da barra
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); C.objects.link(co); S.camera = co; cam.lens = 62; cam.sensor_width = 36; co.location = (.98, .62, .03); co.rotation_euler = (Vector((-.05, -.012, -.02)) - co.location).to_track_quat('-Z', 'Y').to_euler(); cam.dof.use_dof = True; cam.dof.focus_distance = (co.location - Vector((.03, .02, .1))).length; cam.dof.aperture_fstop = 3.2
R = S.render; R.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = N; S.cycles.use_denoising = True; S.cycles.use_adaptive_sampling = True; S.cycles.max_bounces = 6; R.resolution_x = W; R.resolution_y = H; S.view_settings.view_transform = 'Filmic'; S.view_settings.look = 'High Contrast'; S.view_settings.exposure = .28; S.view_settings.gamma = 1; R.filepath = saida; R.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
