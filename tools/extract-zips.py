import zipfile, os

base = r"C:/Users/user/Documents/xwechat_files/wxid_5pgiqpxxqggj22_5a04/msg/file/2026-12"
out = r"C:/Users/user/WorkBuddy/2026-12-07-16-03-04/artwork-src"
zips = ["01-看见处境(1).zip", "02-发现连接(1).zip", "03-尝试行动.zip", "04-辨识资源.zip"]

def decode(name, flag):
    if flag & 0x800:
        return name
    for enc in ("gbk", "gb18030", "big5"):
        try:
            return name.encode("cp437").decode(enc)
        except Exception:
            continue
    return name

os.makedirs(out, exist_ok=True)
total = 0
for z in zips:
    with zipfile.ZipFile(os.path.join(base, z)) as zf:
        for info in zf.infolist():
            if info.is_dir():
                continue
            name = decode(info.filename, info.flag_bits)
            # 去掉包内那层目录名，直接按主题建目录
            parts = name.split("/")
            target = os.path.join(out, parts[0], *parts[1:]) if len(parts) > 1 else os.path.join(out, parts[0])
            os.makedirs(os.path.dirname(target), exist_ok=True)
            with zf.open(info) as src, open(target, "wb") as dst:
                dst.write(src.read())
            total += 1
print("extracted files:", total)
for d in sorted(os.listdir(out)):
    p = os.path.join(out, d)
    if os.path.isdir(p):
        print(d, "->", len(os.listdir(p)), "files")
