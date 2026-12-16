"""APK içindeki sıkıştırılmamış girdilerin hizasını yerel başlıklara bakarak denetler (zipalign -c eşdeğeri)."""
import struct, sys, zipfile
yol = sys.argv[1]; kotu = []
with open(yol, "rb") as f:
    for zi in zipfile.ZipFile(yol).infolist():
        if zi.compress_type != zipfile.ZIP_STORED: continue
        f.seek(zi.header_offset); lh = f.read(30); n, m = struct.unpack("<HH", lh[26:30])
        veri = zi.header_offset + 30 + n + m; h = 16384 if zi.filename.endswith(".so") else 4
        if veri % h: kotu.append((zi.filename, veri % h))
print("hizasız:", kotu[:10] if kotu else "yok"); sys.exit(1 if kotu else 0)
