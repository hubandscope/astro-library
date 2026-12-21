"""Build data/objects.json from Stellarium's DSO catalogue (catalog.txt, names.dat).

Usage: python3 build_catalog.py catalog.txt names.dat out.json
Sources: https://github.com/Stellarium/stellarium/tree/master/nebulae/default
"""
import json, re, sys
from astropy.coordinates import SkyCoord, get_constellation
import astropy.units as u

cat, names_path, out = sys.argv[1:4]

# catalogue key -> (column index, label format, names.dat prefix)
CATS = [
    ("M", 18, "M {}", "M"), ("C", 19, "C {}", "C"), ("NGC", 16, "NGC {}", "NGC"),
    ("IC", 17, "IC {}", "IC"), ("Sh2", 21, "Sh2-{}", "SH2"), ("B", 20, "B {}", "B"),
    ("vdB", 22, "vdB {}", "VDB"), ("LDN", 24, "LDN {}", "LDN"), ("LBN", 25, "LBN {}", "LBN"),
    ("Cr", 26, "Cr {}", "CR"), ("Mel", 27, "Mel {}", "MEL"), ("Arp", 31, "Arp {}", "ARP"),
    ("HCG", 37, "HCG {}", "HCG"), ("RCW", 23, "RCW {}", "RCW"), ("Tr", 41, "Tr {}", "TR"),
    ("St", 42, "St {}", "ST"),
]
TYPES = {
    "Gx": "G", "G": "G", "AGx": "G", "rG": "G", "IG": "GI", "IG2": "GI", "IG3": "GI", "PoG": "G",
    "ClG": "GC+", "GGr": "GC+", "GPair": "GI", "GTrpl": "GI",
    "GC": "GCl", "OC": "OCl", "Cl": "OCl", "CL": "OCl", "C+N": "CN", "SA": "Ast", "SC": "Ast", "MoC": "Ast",
    "PN": "PN", "PN?": "PN", "DN": "DN", "RN": "RN", "RNe": "RN", "HII": "EN", "EN": "EN", "BN": "EN",
    "GNe": "EN", "ISM": "EN", "HA": "EN", "SNR": "SNR", "SR?": "SNR", "*": "Star", "**": "Star",
}

def num(v):
    v = v.strip()
    try:
        f = float(v)
    except ValueError:
        return None
    return None if f in (0, 99) else f

names = {}
for line in open(names_path, encoding="utf-8"):
    if line.startswith("#") or len(line) < 21:
        continue
    pre, oid = line[:5].strip(), line[5:20].strip()
    m = re.search(r'_\("(.+?)"\)', line[20:])
    if pre and oid and m:
        names.setdefault((pre, oid), [])
        if m.group(1) not in names[(pre, oid)]:
            names[(pre, oid)].append(m.group(1))

objs, ra_l, de_l = [], [], []
for line in open(cat, encoding="utf-8"):
    if line.startswith("#"):
        continue
    r = line.rstrip("\n").split("\t")
    r += [""] * (45 - len(r))
    ids, nm = [], []
    for key, col, fmt, pre in CATS:
        v = r[col].strip()
        if v in ("", "0"):
            continue
        v = re.sub(r"^0+(?=\d)", "", v)
        ids.append(fmt.format(v))
        for n in names.get((pre, v), []):
            if n not in nm:
                nm.append(n)
    if not ids:
        continue
    ra, de = float(r[1]), float(r[2])
    mag = num(r[4]) or num(r[3])
    o = {"id": ids[0], "x": ids[1:], "t": TYPES.get(r[5].strip(), "Other"),
         "ra": round(ra, 4), "de": round(de, 4)}
    if mag: o["m"] = round(mag, 1)
    s = num(r[7])
    if s: o["s"] = round(s, 1)
    s2 = num(r[8])
    if s2: o["s2"] = round(s2, 1)
    if nm: o["n"] = nm[:3]
    objs.append(o); ra_l.append(ra); de_l.append(de)

const = get_constellation(SkyCoord(ra_l * u.deg, de_l * u.deg), short_name=True)
for o, c in zip(objs, const):
    o["c"] = str(c)

order = {k: i for i, (k, *_ ) in enumerate(CATS)}
def sortkey(o):
    k, n = re.match(r"([A-Za-z]+2?)[ -]?(\d+)", o["id"]).groups()
    return (order.get(k, 99), int(n))
objs.sort(key=sortkey)
with open(out, "w") as f:
    f.write("[\n" + ",\n".join(json.dumps(o, separators=(",", ":"), ensure_ascii=False) for o in objs) + "\n]\n")
print(len(objs), "objects")
