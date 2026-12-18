import os, re, io, json
import pymupdf
from PIL import Image, ImageOps

SRC = r"C:/Users/user/WorkBuddy/2026-12-07-16-03-04/artwork-src"
PROJECT = r"C:/Users/user/WorkBuddy/2026-12-07-16-03-04/online-gallery-main/student-starters/group5-home"
OUT = os.path.join(PROJECT, "public", "artworks")
OUT_3D = os.path.join(PROJECT, "public", "artworks-3d")
TS = os.path.join(PROJECT, "src", "content", "exhibition.ts")
GALLERY_TS = os.path.join(PROJECT, "src", "content", "gallery.ts")

MAX_EDGE = 1600
MAX_EDGE_3D = 900
QUALITY = 85
QUALITY_3D = 80
DEFAULT_ARTIST = "青少年创作者"
KIND = "参展作品"

THEMES = [
    ("01-看见处境", "circumstances"),
    ("02-发现连接", "connections"),
    ("03-尝试行动", "actions"),
    ("04-辨识资源", "resources"),
]

# 需要人工判断的特例：文件名 -> (标题, 作者)
OVERRIDES = {
    "LiFePO4-1": ("LiFePO4-1", DEFAULT_ARTIST),
}

MARKERS = ["右边", "左边", "右上", "右下", "左整块", "右整块", "左上", "左下", "上", "下", "左", "右"]

def clean_title(raw, index_in_group):
    name = os.path.splitext(raw)[0].strip()
    if name in OVERRIDES:
        return OVERRIDES[name]
    name = name.replace("《", "").replace("》", "").strip()
    # 形如「XXX -3」「XXX-3」的编号
    m = re.match(r"^(.*?)[\s]*-(\d+)$", name)
    if m:
        base, num = m.group(1).strip(), m.group(2)
        if base in ("邹汶芸",):
            return (f"无题（{num}）", base)
        if base == "一一的艺术创作":
            return (f"{base}（{num}）", "一一")
        return (f"{base}（{num}）", DEFAULT_ARTIST)
    # 形如「XXX 左边」「XXX 上」的方位后缀
    for marker in MARKERS:
        if name.endswith(marker):
            base = name[: -len(marker)].strip()
            if base:
                return (f"{base}（{marker}）", DEFAULT_ARTIST)
    # 纯编号照片
    if re.match(r"^IMG_\d+$", name, re.I):
        return (f"无题（{index_in_group}）", DEFAULT_ARTIST)
    # 文件名就是作者名
    if name == "邹汶芸":
        return (f"无题（{index_in_group}）", "邹汶芸")
    return (name, DEFAULT_ARTIST)

def load_image(path):
    if path.lower().endswith(".pdf"):
        doc = pymupdf.open(path)
        page = doc[0]
        rect = page.rect
        long_inch = max(rect.width, rect.height) / 72
        dpi = int(round(max(72, min(400, MAX_EDGE / long_inch))))
        pix = page.get_pixmap(dpi=dpi)
        img = Image.open(io.BytesIO(pix.tobytes("png")))
        doc.close()
        return img
    return Image.open(path)

def normalize(img, max_edge=MAX_EDGE):
    try:
        img = ImageOps.exif_transpose(img)
    except Exception:
        pass
    if img.mode in ("RGBA", "LA", "P"):
        img = img.convert("RGBA")
        bg = Image.new("RGB", img.size, "white")
        bg.paste(img, mask=img.split()[-1])
        img = bg
    else:
        img = img.convert("RGB")
    w, h = img.size
    scale = min(1, max_edge / max(w, h))
    if scale < 1:
        img = img.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
    return img

entries = []
report = []
for folder, slug in THEMES:
    src_dir = os.path.join(SRC, folder)
    files = sorted(os.listdir(src_dir))
    out_dir = os.path.join(OUT, slug)
    out_dir_3d = os.path.join(OUT_3D, slug)
    for d in (out_dir, out_dir_3d):
        if os.path.isdir(d):
            for old in os.listdir(d):
                os.remove(os.path.join(d, old))
        os.makedirs(d, exist_ok=True)
    unnamed = 0
    n = 0
    for f in files:
        if f.startswith("."):
            continue
        path = os.path.join(src_dir, f)
        base = os.path.splitext(f)[0].strip()
        if re.match(r"^IMG_\d+$", base, re.I) or base == "邹汶芸":
            unnamed += 1
            idx = unnamed
        else:
            idx = 0
        try:
            title, artist = clean_title(f, idx)
        except Exception as e:
            print("title error", f, e)
            continue
        try:
            img = normalize(load_image(path))
        except Exception as e:
            print("IMAGE FAIL", f, e)
            continue
        n += 1
        fname = f"{slug}-{n:02d}.jpg"
        img.save(os.path.join(out_dir, fname), "JPEG", quality=QUALITY, optimize=True, progressive=True)
        # 3D 展厅用小尺寸贴图，省显存
        small = normalize(img, MAX_EDGE_3D)
        small.save(os.path.join(out_dir_3d, fname), "JPEG", quality=QUALITY_3D, optimize=True, progressive=True)
        size_kb = round(os.path.getsize(os.path.join(out_dir, fname)) / 1024)
        entries.append({
            "id": f"{slug}-{n:02d}",
            "title": title,
            "artist": artist,
            "theme": slug,
            "image": f"/artworks/{slug}/{fname}",
            "image3d": f"/artworks-3d/{slug}/{fname}",
            "width": img.width,
            "height": img.height,
            "kind": KIND,
        })
        report.append((slug, fname, title, artist, f"{img.width}x{img.height}", f"{size_kb}KB", f))

# 生成首页三维展厅专用的作品清单（作品页仍保持原样，由各主题 HTML 自行接入）
def esc(s):
    return s.replace("\\", "\\\\").replace('"', '\\"')

lines = [
    'import type { Artwork } from "./exhibition";',
    "",
    "/**",
    " * 首页三维展厅挂载的作品，按主题顺序排列：处境 → 连接 → 行动 → 资源。",
    " * 仅供 3D 展厅使用；作品总览与详情页由各主题自己的页面提供。",
    " */",
    "export const galleryWorks: Artwork[] = [",
]
for e in entries:
    lines.append("  {")
    lines.append(f'    id: "{esc(e["id"])}",')
    lines.append(f'    title: "{esc(e["title"])}",')
    lines.append(f'    artist: "{esc(e["artist"])}",')
    lines.append(f'    theme: "{esc(e["theme"])}",')
    lines.append(f'    image: "{esc(e["image"])}",')
    lines.append(f'    image3d: "{esc(e["image3d"])}",')
    lines.append(f'    width: {e["width"]},')
    lines.append(f'    height: {e["height"]},')
    lines.append(f'    kind: "{esc(e["kind"])}",')
    lines.append("  },")
lines.append("];")
block = "\n".join(lines)
open(GALLERY_TS, "w", encoding="utf-8").write(block + "\n")

# 作品列表恢复为空，避免影响作品页
src = open(TS, encoding="utf-8").read()
pattern = re.compile(r"export const artworks: Artwork\[\] = \[[\s\S]*?\n\];")
if not pattern.search(src):
    raise SystemExit("未找到 artworks 声明，请检查 exhibition.ts")
src = pattern.sub("export const artworks: Artwork[] = [];", src, count=1)
open(TS, "w", encoding="utf-8").write(src)

print(f"\n共导入 {len(entries)} 件作品")
for slug in ("circumstances", "connections", "actions", "resources"):
    print(" ", slug, sum(1 for e in entries if e["theme"] == slug), "件")
print("\n明细：")
for r in report:
    print(f"  {r[0]:13s} {r[1]:22s} {r[2]:34s} {r[3]:8s} {r[4]:11s} {r[5]:7s} <- {r[6]}")
