"""Optional developer tool. Make the offline coast geometry from a QGIS Natural Earth layer.
Run with the system Python with GDAL/OGR bindings: python3 scripts/build-coast.py world_map.gpkg
Input: QGIS data/world_map.gpkg, countries, EPSG:4326. No network, no app data.
"""
import base64
from pathlib import Path
import sys
from osgeo import ogr

ROOT = Path(__file__).resolve().parents[1]
ogr.UseExceptions()
data = ogr.Open(sys.argv[1])
layer = data.GetLayerByName('countries')
if str(layer.GetSpatialRef().GetAuthorityCode(None)) != '4326':
    raise ValueError('Expected WGS 84')
polys = ogr.Geometry(ogr.wkbMultiPolygon)


def append(geometry):
    if geometry.GetGeometryName() == 'POLYGON':
        polys.AddGeometry(geometry)
    elif geometry.GetGeometryName() in ('MULTIPOLYGON', 'GEOMETRYCOLLECTION'):
        for member in geometry:
            append(member)


for f in layer:
    append(f.GetGeometryRef())
# Keep the shorelines and holes. Do not include country names, internal borders or metadata.
land = polys.Buffer(0)
buf = bytearray()


def write(n):
    while n >= 128:
        buf.append((n & 127) | 128)
        n >>= 7
    buf.append(n)


def diff(n):
    write(2*n if n >= 0 else -2*n-1)


rings = 0
vertices = 0
for poly in land:
    for ring in poly:
        pts = []
        for lon, lat, *_ in ring.GetPoints()[:-1]:
            p = (round(lon*10000), round(lat*10000))
            if not pts or pts[-1] != p:
                pts.append(p)
        if len(pts) < 3:
            continue
        rings += 1
        vertices += len(pts)
        write(len(pts))
        x = y = 0
        for u,v in pts:
            diff(u-x)
            diff(v-y)
            x,y = u,v

assert rings > 1000 and vertices > 40000
raw = base64.b64encode(buf).decode('ascii')
out = ROOT / 'assets' / 'coast.js'
out.write_text("// Natural Earth via QGIS, simplified shorelines. See MAP_SOURCES.md and scripts/build-coast.py.\n"
               "(function(g){const data='"+raw+"';if(typeof module!=='undefined'&&module.exports)module.exports=data;"
               "else g.TBCoast=data;})(globalThis);\n", encoding='utf-8')
print(rings, 'rings,', vertices, 'points,', out.stat().st_size, 'bytes')
