"""PC de escritorio TiendaTech, por piezas, para la animación 3D del inicio.

Unidades en milímetros, +Z arriba. El frente del gabinete mira a -Y y el vidrio
lateral está en -X, por donde se ven los componentes. Cada pieza es un hijo con
nombre propio, así que el GLB trae una malla por pieza para animarla en la web.
"""

import build123d as bd
from cad import model

MORADO = "#7a4bd3"
MORADO_OSCURO = "#180b32"
MORADO_PLACA = "#15111d"

# Gabinete (medidas exteriores)
ANCHO, FONDO, ALTO, PARED = 210.0, 440.0, 460.0, 2.0
# Placa madre ATX, montada en la pared +X con separadores
PLACA_Y, PLACA_Z, PLACA_E = 244.0, 305.0, 1.6
PLACA_X = ANCHO / 2 - PARED - 6.0          # cara trasera de la placa
CARA_PLACA = PLACA_X - PLACA_E               # cara donde van los componentes
SOCKET_Y, SOCKET_Z = 130.0, 350.0


def caja(x0, x1, y0, y1, z0, z1):
    """Caja entre dos esquinas."""
    return bd.Pos((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2) * bd.Box(x1 - x0, y1 - y0, z1 - z0)


def ventilador(nombre, centro, eje="y"):
    """Ventilador de 120 mm: marco, buje y 7 aspas, en el color de la marca."""
    marco = bd.Box(120, 120, 25) - bd.Cylinder(58, 26)
    marco = marco - [bd.Pos(x, y, 0) * bd.Cylinder(2.2, 26) for x in (-52.5, 52.5) for y in (-52.5, 52.5)]
    buje = bd.Cylinder(20, 22)
    aspas = []
    for i in range(7):
        aspa = bd.Pos(38, 0, 0) * bd.Rot(30, 0, 0) * bd.Box(38, 16, 1.6)
        aspas.append(bd.Rot(0, 0, i * 360 / 7) * aspa)
    pieza = marco + buje + aspas
    if eje == "y":
        pieza = bd.Rot(90, 0, 0) * pieza
    pieza = bd.Pos(*centro) * pieza
    pieza.label = nombre
    pieza.color = MORADO
    return pieza


@model
def pc_tiendatech():
    from bd_materials import glass, metals
    from cad.build123d import materials, paint

    # Gabinete: caja hueca abierta por el lado del vidrio (-X)
    exterior = caja(-ANCHO / 2, ANCHO / 2, -FONDO / 2, FONDO / 2, 0, ALTO)
    interior = caja(-ANCHO / 2 - 1, ANCHO / 2 - PARED, -FONDO / 2 + PARED, FONDO / 2 - PARED, PARED, ALTO - PARED)
    gabinete = exterior - interior
    # rejillas del frente y del techo
    gabinete = gabinete - [caja(-80, 80, -FONDO / 2 - 1, -FONDO / 2 + PARED + 1, z, z + 6) for z in range(40, 420, 14)]
    gabinete = gabinete - [caja(-70, 70, y, y + 6, ALTO - PARED - 1, ALTO + 1) for y in range(-150, 200, 14)]
    gabinete.material = materials.powder_coat(MORADO_OSCURO, finish="satin")
    gabinete.label = "gabinete"

    # Vidrio lateral templado, con 1 mm de aire respecto al gabinete
    vidrio = caja(-ANCHO / 2 - 3, -ANCHO / 2 - 1, -FONDO / 2, FONDO / 2, 0, ALTO)
    look = glass.soda_lime()
    look.pbr = look.pbr.override(transmission=1, roughness=0.05)
    vidrio.material = look
    vidrio.color = "#f1edff"
    vidrio.label = "vidrio_lateral"

    # Placa madre ATX
    placa = caja(CARA_PLACA, PLACA_X, FONDO / 2 - 10 - PLACA_Y, FONDO / 2 - 10, ALTO - 20 - PLACA_Z, ALTO - 20)
    placa.material = materials.soldermask(MORADO_PLACA, finish="matte")
    placa.label = "placa_madre"

    # Procesador
    procesador = caja(CARA_PLACA - 4, CARA_PLACA, SOCKET_Y - 20, SOCKET_Y + 20, SOCKET_Z - 20, SOCKET_Z + 20)
    procesador.material = metals.stainless()
    procesador.label = "procesador"

    # Disipador de torre: base, 4 tubos de calor y aletas verticales
    base_x0 = CARA_PLACA - 4 - 12
    base = caja(base_x0, CARA_PLACA - 4, SOCKET_Y - 25, SOCKET_Y + 25, SOCKET_Z - 25, SOCKET_Z + 25)
    tubos = [
        bd.Pos(base_x0 - 65, SOCKET_Y + dy, SOCKET_Z + dz) * bd.Rot(0, 90, 0) * bd.Cylinder(3, 130)
        for dy in (-12, 12) for dz in (-30, 30)
    ]
    aletas = [caja(x, x + 0.8, SOCKET_Y - 25, SOCKET_Y + 25, SOCKET_Z - 62, SOCKET_Z + 62) for x in range(-58, int(base_x0) - 4, 4)]
    tapa = caja(-62, -58, SOCKET_Y - 25, SOCKET_Y + 25, SOCKET_Z - 62, SOCKET_Z + 62)
    disipador = base + tubos + aletas + tapa
    disipador.material = metals.aluminum()
    paint(disipador, disipador.faces().filter_by(bd.Axis.X).sort_by(bd.Axis.X)[:1], MORADO)
    disipador.label = "disipador"

    vent_cpu = ventilador("ventilador_cpu", (12, SOCKET_Y - 25 - 12.5 - 1, SOCKET_Z))

    # Dos memorias RAM al lado del procesador
    rams = []
    for i, y in enumerate((172.0, 182.0), start=1):
        ram = caja(CARA_PLACA - 31, CARA_PLACA, y, y + 6, SOCKET_Z - 66.5, SOCKET_Z + 66.5)
        ram.material = materials.anodized(MORADO)
        ram.label = f"ram_{i}"
        rams.append(ram)

    # Disco SSD M.2 sobre la placa
    ssd = caja(CARA_PLACA - 2.5, CARA_PLACA, 20, 100, 270, 292)
    ssd.material = materials.soldermask_matte_black()
    ssd.label = "ssd_m2"

    # Tarjeta gráfica: carcasa, 3 ventiladores abajo y franja morada arriba
    gpu_x0, gpu_x1, gpu_y0, gpu_y1, gpu_z0, gpu_z1 = CARA_PLACA - 120, CARA_PLACA - 2, -90.0, 210.0, 215.0, 265.0
    gpu = caja(gpu_x0, gpu_x1, gpu_y0, gpu_y1, gpu_z0, gpu_z1)
    xc = (gpu_x0 + gpu_x1) / 2
    gpu = gpu - [bd.Pos(xc, y, gpu_z0 + 2) * bd.Cylinder(46, 6) for y in (-40, 60, 160)]
    gpu = gpu + [bd.Pos(xc, y, gpu_z0 + 4) * bd.Cylinder(12, 4) for y in (-40, 60, 160)]
    gpu = gpu + [
        bd.Pos(xc, y, gpu_z0 + 4) * bd.Rot(0, 0, a) * bd.Pos(28, 0, 0) * bd.Box(30, 8, 1.2)
        for y in (-40, 60, 160) for a in range(0, 360, 40)
    ]
    gpu.material = materials.powder_coat("#b9b2cc", finish="satin")
    paint(gpu, gpu.faces().filter_by(bd.Axis.Z).sort_by(bd.Axis.Z)[-1:] + gpu.faces().filter_by(bd.Axis.X).sort_by(bd.Axis.X)[:1], MORADO)
    gpu.label = "tarjeta_grafica"

    # Fuente de poder abajo y atrás
    fuente = caja(-70, 70, 60, 210, PARED + 1, PARED + 1 + 86)
    fuente = fuente - [bd.Pos(0, 135, PARED + 1 + 86) * bd.Cylinder(60, 4)]
    fuente.material = materials.powder_coat_black()
    fuente.label = "fuente_poder"

    # Ventiladores: tres al frente y uno atrás
    y_frente = -FONDO / 2 + PARED + 1 + 12.5
    frentes = [ventilador(f"ventilador_frontal_{i}", (0, y_frente, z)) for i, z in enumerate((95.0, 220.0, 345.0), start=1)]
    trasero = ventilador("ventilador_trasero", (0, FONDO / 2 - PARED - 1 - 12.5, 370))

    hijos = [gabinete, vidrio, placa, procesador, disipador, vent_cpu, *rams, ssd, gpu, fuente, *frentes, trasero]
    for pieza in hijos:
        assert pieza.solids(), f"{pieza.label} quedó vacía"
    return bd.Compound(children=hijos, label="pc_tiendatech")


if __name__ == "__main__":
    pc_tiendatech()
