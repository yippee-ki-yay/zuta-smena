"""Quick stills of a car while its shape is being worked on. Not part of the game."""
import math
import bpy
from mathutils import Vector
from core import xyz, rgb


CLOCK_X = -.345


def stills(car, name, folder, views=None):
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x, scene.render.resolution_y = 900, 500
    scene.eevee.taa_render_samples = 12
    scene.view_settings.view_transform = 'AgX'
    world = bpy.data.worlds.new('w')
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    grad, coord, ramp = nt.nodes.new('ShaderNodeTexGradient'), nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeValToRGB')
    mapping = nt.nodes.new('ShaderNodeMapping')
    mapping.inputs['Rotation'].default_value = (0, math.pi/2, 0)
    mapping.inputs['Location'].default_value = (.5, 0, 0)
    mapping.inputs['Scale'].default_value = (.5, .5, .5)
    nt.links.new(coord.outputs['Generated'], mapping.inputs['Vector'])
    nt.links.new(mapping.outputs['Vector'], grad.inputs['Vector'])
    nt.links.new(grad.outputs['Color'], ramp.inputs['Fac'])
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = .46, (.95, .97, 1, 1)
    e[1].position, e[1].color = .56, (.10, .10, .11, 1)
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = .9
    # Vertex colours multiply the base colour, as in the game.
    for mat in bpy.data.materials:
        t = mat.node_tree
        b = t.nodes.get('Principled BSDF')
        if not b:
            continue
        col = t.nodes.new('ShaderNodeVertexColor')
        col.layer_name = 'Tint'
        mul = t.nodes.new('ShaderNodeMix')
        mul.data_type, mul.blend_type = 'RGBA', 'MULTIPLY'
        mul.inputs[0].default_value = 1
        mul.inputs[6].default_value = b.inputs['Base Color'].default_value
        t.links.new(col.outputs['Color'], mul.inputs[7])
        t.links.new(mul.outputs[2], b.inputs['Base Color'])
        if mat.name == 'Lens':
            b.inputs['Alpha'].default_value = .12
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy, sun.data.angle = 2.6, .1
    sun.rotation_euler = (.7, .35, .6)
    scene.collection.objects.link(sun)
    plane = bpy.data.meshes.new('road')
    g = -car.lift
    plane.from_pydata([(-20, -20, g), (20, -20, g), (20, 20, g), (-20, 20, g)], [], [(0, 1, 2, 3)])
    road = bpy.data.objects.new('road', plane)
    m = bpy.data.materials.new('road')
    m.use_nodes = True
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.12, .12, .125, 1)
    plane.materials.append(m)
    scene.collection.objects.link(road)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.clip_start = .03
    scene.collection.objects.link(cam)
    scene.camera = cam
    mid = car.fa+car.wb/2
    shots = {
        'front': ((-3.6, 1.35, mid-5.1), (0, .60, mid-.2), 36), 'rear': ((3.9, 1.55, mid+5.2), (0, .62, mid+.2), 36),
        'side': ((-9.5, .95, mid), (0, .66, mid), 36), 'nose': ((-.9, .9, mid-4.6), (0, .52, mid-2), 42),
        'top': ((-3.2, 4.6, mid-3.2), (0, .6, mid), 40), 'tail': ((.9, 1., mid+4.7), (0, .6, mid+2), 42),
        'right': ((9.5, .95, mid), (0, .66, mid), 36),
        'driver': ((-.344, 1.105, .232), (-.20, .93, -.6), 82), 'seat': ((.62, 1.18, .95), (-.25, .72, -.55), 72),
        'wheel': ((1.9, .52, car.fa-.75), (.8, .30, car.fa), 34), 'glance': ((-.344, 1.105, .232), (-1.0, .95, -.45), 60),
        'deck': ((1.25, 1.75, car.L*0+mid+3.1), (.25, .95, mid+1.9), 40), 'door': ((2.2, 1.3, 1.6), (.7, .7, -.1), 50),
        'back': ((0, 1.25, -.35), (0, .75, 1.4), 80),
        'dash': ((.05, 1.12, .28), (.06, .70, -.55), 78), 'rider': ((.30, 1.15, 1.05), (-.05, .78, -.4), 80), 'clocks': ((CLOCK_X, .93, .05), (CLOCK_X, .765, -.42), 46),
    }
    for key in views or ['front', 'rear', 'side']:
        eye, aim, fov = shots[key]
        cam.location = xyz(eye)
        d = Vector(xyz(aim))-Vector(xyz(eye))
        cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        cam.data.angle = math.radians(fov)
        for o in bpy.data.objects:
            if o.name.startswith('Door'):
                o.rotation_euler.z = 1.04 if key == 'door' else 0
        scene.render.filepath = f'{folder}/{name}-{key}.png'
        bpy.ops.render.render(write_still=True)
