"""APK Signature Scheme v2 ile APK imzalar (Android SDK olmadan, saf Python + cryptography).

Kullanım: python tools/apk_imzala_v2.py <imzasiz.apk> <cikti.apk> <anahtar.p12> <sifre-dosyasi>

- Girdi APK'sı v1 (META-INF) imzası içeriyorsa önce bunlar çıkarılır.
- Sıkıştırılmamış girdiler 4 bayta (.so dosyaları 16 KB'a) hizalanır (zipalign -p eşdeğeri).
- v2 imza bloğu merkezi dizinin önüne eklenir (RSA PKCS#1 v1.5 + SHA-256, algoritma 0x0103).
Anahtar ve şifre hiçbir yere yazılmaz; yalnızca okunur.
"""
import hashlib
import struct
import sys
import zipfile

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.serialization import pkcs12

GIRDI, CIKTI, P12, SIFRE = sys.argv[1:5]
V2_ID = 0x7109871A
ALG = 0x0103  # RSASSA-PKCS1-v1_5 / SHA2-256
PARCA = 1024 * 1024


def lp(b):  # uint32 uzunluk önekli
    return struct.pack("<I", len(b)) + b


# ---- 1) v1 imzalarını çıkar + hizala (zipalign) ------------------------------
def v1_mi(ad):
    u = ad.upper()
    return u.startswith("META-INF/") and (u.endswith((".SF", ".RSA", ".DSA", ".EC")) or u == "META-INF/MANIFEST.MF")


def hizali_yaz(girdi, cikti):
    zin = zipfile.ZipFile(girdi)
    kayitlar = []
    out = bytearray()
    for zi in zin.infolist():
        if v1_mi(zi.filename):
            continue
        veri = zin.open(zi).read() if zi.compress_type == zipfile.ZIP_STORED else None
        ham = None
        # sıkıştırılmış veriyi yeniden sıkıştırmadan kopyala
        with open(girdi, "rb") as f:
            f.seek(zi.header_offset)
            lh = f.read(30)
            assert lh[:4] == b"PK\x03\x04"
            n, m = struct.unpack("<HH", lh[26:30])
            ad_b = f.read(n)
            f.read(m)
            ham = f.read(zi.compress_size)
        if veri is not None:
            assert ham == veri
        ad_b = zi.filename.encode("utf-8") if zi.flag_bits & 0x800 else zi.filename.encode("cp437")
        hiza = 0
        if zi.compress_type == zipfile.ZIP_STORED:
            hiza = 16384 if zi.filename.endswith(".so") else 4
        ofs = len(out)
        bas = 30 + len(ad_b)
        ek = b""
        if hiza:
            dolgu = (-(ofs + bas)) % hiza
            ek = b"\x00" * dolgu
        flag = zi.flag_bits & ~0x08  # veri tanımlayıcı kullanma: boyutlar başlıkta
        out += struct.pack("<IHHHHHIIIHH", 0x04034B50, zi.extract_version or 20, flag, zi.compress_type,
                           *dos_zaman(zi), zi.CRC, zi.compress_size, zi.file_size, len(ad_b), len(ek))
        out += ad_b + ek + ham
        kayitlar.append((zi, ad_b, ofs, flag))
    cd = bytearray()
    for zi, ad_b, ofs, flag in kayitlar:
        cd += struct.pack("<IHHHHHHIIIHHHHHII", 0x02014B50, zi.create_version or 20, zi.extract_version or 20, flag,
                          zi.compress_type, *dos_zaman(zi), zi.CRC, zi.compress_size, zi.file_size, len(ad_b), 0, 0, 0, 0,
                          zi.external_attr, ofs)
        cd += ad_b
    cd_ofs = len(out)
    eocd = struct.pack("<IHHHHIIH", 0x06054B50, 0, 0, len(kayitlar), len(kayitlar), len(cd), cd_ofs, 0)
    open(cikti, "wb").write(bytes(out) + bytes(cd) + eocd)


def dos_zaman(zi):
    y, mo, d, h, mi, s = zi.date_time
    return ((h << 11) | (mi << 5) | (s // 2)), (((y - 1980) << 9) | (mo << 5) | d)


# ---- 2) v2 imzası -------------------------------------------------------------
def bolumler(apk):
    eocd_ofs = apk.rfind(b"PK\x05\x06")
    assert eocd_ofs > 0
    cd_boy, cd_ofs = struct.unpack("<II", apk[eocd_ofs + 12:eocd_ofs + 20])
    assert cd_ofs + cd_boy == eocd_ofs, "zip yorumu/yapısı beklenmedik"
    return cd_ofs, eocd_ofs


def ozet(parcalar_listesi):
    ozetler = []
    for b in parcalar_listesi:
        for i in range(0, len(b), PARCA):
            c = b[i:i + PARCA]
            ozetler.append(hashlib.sha256(b"\xa5" + struct.pack("<I", len(c)) + c).digest())
    return hashlib.sha256(b"\x5a" + struct.pack("<I", len(ozetler)) + b"".join(ozetler)).digest()


def imzala(apk, anahtar, sertifika):
    cd_ofs, eocd_ofs = bolumler(apk)
    giris, cd, eocd = apk[:cd_ofs], apk[cd_ofs:eocd_ofs], apk[eocd_ofs:]
    dgst = ozet([giris, cd, eocd])  # imza bloğu cd_ofs'a ekleneceği için EOCD'deki ofset zaten bloğu gösterir
    cert_der = sertifika.public_bytes(serialization.Encoding.DER)
    pub = anahtar.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
    imzali_veri = lp(lp(struct.pack("<I", ALG) + lp(dgst))) + lp(lp(cert_der)) + lp(b"")
    imza = anahtar.sign(imzali_veri, padding.PKCS1v15(), hashes.SHA256())
    imzaci = lp(imzali_veri) + lp(lp(struct.pack("<I", ALG) + lp(imza))) + lp(pub)
    deger = lp(lp(imzaci))
    cift = struct.pack("<QI", 4 + len(deger), V2_ID) + deger
    boy = len(cift) + 8 + 16
    blok = struct.pack("<Q", boy) + cift + struct.pack("<Q", boy) + b"APK Sig Block 42"
    yeni_eocd = bytearray(eocd)
    yeni_eocd[16:20] = struct.pack("<I", cd_ofs + len(blok))
    return giris + blok + cd + bytes(yeni_eocd)


sifre = open(SIFRE, "rb").read().strip()
anahtar, sertifika, _ = pkcs12.load_key_and_certificates(open(P12, "rb").read(), sifre)
ara = CIKTI + ".hizali"
hizali_yaz(GIRDI, ara)
apk = open(ara, "rb").read()
open(CIKTI, "wb").write(imzala(apk, anahtar, sertifika))
import os  # noqa: E402

os.remove(ara)
fp = hashlib.sha256(sertifika.public_bytes(serialization.Encoding.DER)).hexdigest().upper()
print("imzalandı:", CIKTI, os.path.getsize(CIKTI), "bayt; sertifika SHA-256", ":".join(fp[i:i + 2] for i in range(0, 64, 2)))
