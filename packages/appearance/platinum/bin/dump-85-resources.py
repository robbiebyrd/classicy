# Reads the icon resources of Mac OS 8.5's System, System Resources and Finder
# files from an HFS disk image, for bin/export-85-icons.mjs, which makes the
# pictures. A dev tool, not shipped and not run by any build.
#
# The image is the one resources/README.md names under `mac-os-8.5-icons/`
# (Infinite Mac's "Mac OS 8.5 HD"). Neither it nor what this script writes is
# ever committed: keep both outside the repository. The image is only read as
# data.
#
# It needs machfs 1.3 and macresources 1.2, the versions resources/README.md
# gives, in a virtual environment of their own:
#   <venv>/bin/python3 -I packages/appearance/platinum/bin/dump-85-resources.py \
#     <disk image> <out>
#
# <out> is a new or empty directory. Each `icns`, `ICN#` and `icl8` resource
# becomes <out>/<file name>/<type>/<id>.bin, the layout `readResources` in
# packages/appearance/system7/bin/macResources.mjs reads. A resource the system
# keeps compressed is written expanded.
import struct
import sys
from pathlib import Path

from machfs import Volume
from macresources import greggybits, instacomp, parse_file

FOLDER = "System Folder"
FILES = ("System", "System Resources", "Finder")
TYPES = ("icns", "ICN#", "icl8")
COMPRESSED = 0x01  # the resource attribute


def expanded(resource):
    """The resource's data, or None when neither decompressor can read it."""
    if not resource.attribs & COMPRESSED:
        return bytes(resource)
    for method in (greggybits, instacomp):
        try:
            return bytes(method.unpack(bytes(resource)))
        except method.WrongFormatError:
            continue
        except (ValueError, IndexError, struct.error):
            # Its header is this method's, and its data uses a coding that
            # macresources has not implemented, or ends too soon.
            return None
    return None


if len(sys.argv) != 3:
    sys.exit("usage: python3 -I dump-85-resources.py <disk image> <out>")
image, out = Path(sys.argv[1]), Path(sys.argv[2])
if out.exists() and (not out.is_dir() or any(out.iterdir())):
    sys.exit(f"{out}: exists and is not an empty directory")

volume = Volume()
volume.read(image.read_bytes())
try:
    forks = {name: volume[FOLDER, name].rsrc for name in FILES}
except KeyError as missing:
    sys.exit(f"{image}: its {FOLDER} lacks a file, or is itself missing: {missing}")

for name, fork in forks.items():
    counts = dict.fromkeys(TYPES, 0)
    for resource in parse_file(fork):
        kind = resource.type.decode("mac_roman")
        if kind not in counts:
            continue
        data = expanded(resource)
        if data is None:
            print(f"{name}: {kind} {resource.id} left out, its compression is unknown")
            continue
        folder = out / name / kind
        folder.mkdir(parents=True, exist_ok=True)
        (folder / f"{resource.id}.bin").write_bytes(data)
        counts[kind] += 1
    print(f"{name}: " + ", ".join(f"{n} {kind}" for kind, n in counts.items()))
