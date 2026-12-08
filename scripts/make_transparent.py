import io
import json
import os
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from PIL import Image
from rembg import remove, new_session

ROOT = Path(r"C:\Users\patinn\.gemini\antigravity\scratch\tadc-api")
DATA_DIR = ROOT / "data"
RAW_DIR = DATA_DIR / "raw"
CAST_ORIG_DIR = RAW_DIR / "cast_orig"
IMG_ROOT = ROOT / "public" / "images"
CHAR_WEBP_DIR = IMG_ROOT / "characters"
CAST_WEBP_DIR = IMG_ROOT / "cast"
TRANS_CHAR_DIR = IMG_ROOT / "transparent" / "characters"
TRANS_CAST_DIR = IMG_ROOT / "transparent" / "cast"

for d in [CAST_ORIG_DIR, CHAR_WEBP_DIR, CAST_WEBP_DIR, TRANS_CHAR_DIR, TRANS_CAST_DIR]:
    d.mkdir(parents=True, exist_ok=True)

UA = "TADC-API-bot/1.0 (proyecto fan sin fines de lucro)"
last_fetch = 0.0


def polite_download(url: str, out_file: Path) -> bytes | None:
    global last_fetch
    if out_file.exists() and out_file.stat().st_size > 1000:
        return out_file.read_bytes()
    wait = max(0.0, 1.05 - (time.time() - last_fetch))
    if wait > 0:
        time.sleep(wait)
    last_fetch = time.time()
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "image/*,*/*"})
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = resp.read()
            if len(data) > 1000:
                out_file.write_bytes(data)
                return data
    except Exception as e:
        print(f"[warn] download failed for {url}: {e}")
    return None


def cutout_and_save(img_bytes: bytes, session, png_path: Path, webp_path: Path):
    src = Image.open(io.BytesIO(img_bytes)).convert("RGBA")
    out = remove(src, session=session, post_process_mask=True)
    # Tight crop around non-transparent pixels with a tiny 4px margin
    bbox = out.getbbox()
    if bbox:
        pad = 4
        x0 = max(0, bbox[0] - pad)
        y0 = max(0, bbox[1] - pad)
        x1 = min(out.width, bbox[2] + pad)
        y1 = min(out.height, bbox[3] + pad)
        out = out.crop((x0, y0, x1, y1))
    out.thumbnail((512, 512), Image.Resampling.LANCZOS)
    out.save(png_path, format="PNG", optimize=True)
    out.save(webp_path, format="WEBP", quality=88, method=6)
    return out.width, out.height


print("Loading rembg session (isnet-general-use)...")
session = new_session("isnet-general-use")

characters = json.loads((DATA_DIR / "characters.json").read_text(encoding="utf-8"))
cast = json.loads((DATA_DIR / "cast.json").read_text(encoding="utf-8"))
images_manifest = json.loads((DATA_DIR / "images.json").read_text(encoding="utf-8"))
manifest_by_id = {item["id"]: item for item in images_manifest}

# 1. Characters -> transparent PNG + transparent WebP
print("\n=== Processing Character Portraits (transparent background) ===")
char_count = 0
for ch in characters:
    if not ch.get("portrait_path"):
        continue
    webp_path = CHAR_WEBP_DIR / f"{ch['id']}.webp"
    png_path = TRANS_CHAR_DIR / f"{ch['slug']}.png"
    if not webp_path.exists():
        continue
    w, h = cutout_and_save(webp_path.read_bytes(), session, png_path, webp_path)
    rec = manifest_by_id.get(f"character-{ch['id']}")
    if rec:
        rec["width"] = w
        rec["height"] = h
    char_count += 1
    print(f"  [char {char_count}] {ch['name']} -> {png_path.name} ({w}x{h})")

# 2. Cast -> download from TVMaze + transparent PNG + transparent WebP
print("\n=== Processing Cast Portraits (transparent background) ===")
tvm_cast = json.loads(json.loads((RAW_DIR / "tvmaze_cast.json").read_text(encoding="utf-8"))["body"])
tvm_person_img = {}
for entry in tvm_cast:
    p = entry.get("person") or {}
    name = (p.get("name") or "").lower()
    img = (p.get("image") or {}).get("original") or (p.get("image") or {}).get("medium")
    if name and img and name not in tvm_person_img:
        tvm_person_img[name] = img

cast_count = 0
now_iso = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
for person in cast:
    url = tvm_person_img.get(person["name"].lower())
    if not url:
        continue
    orig_file = CAST_ORIG_DIR / f"{person['id']}.jpg"
    raw = polite_download(url, orig_file)
    if not raw:
        continue
    webp_path = CAST_WEBP_DIR / f"{person['id']}.webp"
    png_path = TRANS_CAST_DIR / f"{person['slug']}.png"
    w, h = cutout_and_save(raw, session, png_path, webp_path)
    person["photo_path"] = f"/cast/{person['id']}.webp"
    manifest_by_id[f"cast-{person['id']}"] = {
        "id": f"cast-{person['id']}",
        "local_path": f"/images/cast/{person['id']}.webp",
        "original_url": url,
        "source_site": "TVMaze",
        "credit": "Cast portrait via TVMaze (background removed locally)",
        "width": w,
        "height": h,
        "retrieved_at": now_iso,
    }
    cast_count += 1
    print(f"  [cast {cast_count}] {person['name']} -> {png_path.name} ({w}x{h})")

(DATA_DIR / "cast.json").write_text(json.dumps(cast, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
(DATA_DIR / "images.json").write_text(
    json.dumps(list(manifest_by_id.values()), indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
)
print(f"\nDONE! Transparent characters: {char_count}, Transparent cast: {cast_count}")
