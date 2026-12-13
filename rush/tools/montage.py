# Several pictures into one sheet (used by drive.sh and views.sh): python3 tools/montage.py <out> <picture …>
import sys
from PIL import Image
files = sys.argv[2:]; ims = [Image.open(f) for f in files]
cols = 2 if len(ims) > 1 else 1; rows = (len(ims) + cols - 1) // cols
w, h = ims[0].size
m = Image.new('RGB', (w * cols, h * rows))
for i, im in enumerate(ims): m.paste(im, ((i % cols) * w, (i // cols) * h))
m.save(sys.argv[1])
