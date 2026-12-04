"""Procedural botanical bouquet blueprint & persistent configuration engine."""

from __future__ import annotations

import json
import math
import random
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
AUDIO_DIR = Path(__file__).resolve().parent.parent / "assets" / "audio"
PHOTOS_DIR = Path(__file__).resolve().parent.parent / "assets" / "photos"

DEFAULT_PHOTO_CAPTIONS: dict[str, str] = {
    "memory_01.jpg": "my favorite place is right next to you ♡",
    "memory_02.jpg": "every quiet moment with you feels special",
    "memory_03.jpg": "always you, mongmong ✨",
}

DEFAULT_NOTE: dict[str, Any] = {
    "version": 2,
    "eyebrow": "A little love letter",
    "dedication": "For my mongmong ♡",
    "message": (
        "If I could send you a little piece of happiness, I'd probably send you a garden.\n"
        "Until I can give you all the flowers in the world, here's a little one made just for you.\n"
        "I hope you never forget how lovely you are, even on days when you don't feel like it.\n"
        "Take care of yourself, pretty girl."
    ),
    "signature": "Always yours. ♡",
    "song": {
        "title": "a castle by the sea",
        "artist": "Powfu",
        "youtubeId": "RWoYFSut218",
        "loop": True,
    },
}

DEFAULT_REASONS: list[dict[str, str]] = [
    {
        "id": "r1",
        "title": "The warmth in your smile",
        "detail": "Even a quick glimpse of you smiling turns the quietest, most ordinary day into something I want to remember forever.",
        "accent": "blush",
    },
    {
        "id": "r2",
        "title": "Your gentle heart",
        "detail": "The way you care about the little things and show up with kindness makes being around you feel soft and safe.",
        "accent": "blue",
    },
    {
        "id": "r3",
        "title": "How calm life feels with you",
        "detail": "Sitting right beside you—even doing nothing at all—is still my favorite place to be in the whole world.",
        "accent": "lavender",
    },
    {
        "id": "r4",
        "title": "Your quiet strength",
        "detail": "Even on days when things feel heavy, you keep going with so much grace. I hope you always see how remarkable you are.",
        "accent": "ivory",
    },
    {
        "id": "r5",
        "title": "Every tiny memory together",
        "detail": "From quiet study corners to late talks under the evening sky, every moment becomes sweeter just because it's with you.",
        "accent": "blush",
    },
    {
        "id": "r6",
        "title": "Simply being you",
        "detail": "You don't ever have to try to be anything else—who you are, right as you are, means everything to me.",
        "accent": "blue",
    },
]

GERBERA_VARIANTS = [
    {
        "name": "sapphire",
        "label": "Electric Sapphire Gerbera",
        "petalBase": "#082ca8",
        "petalMid": "#1468ff",
        "petalTip": "#6bb8ff",
        "petalGlow": "#1a6cff",
        "petalVein": "#062182",
        "discCenter": "#080e24",
        "discRing": "#182c61",
        "pollen": "#ffd15c",
    },
    {
        "name": "cerulean",
        "label": "Vibrant Azure Sky Gerbera",
        "petalBase": "#0d4ed4",
        "petalMid": "#2893ff",
        "petalTip": "#a6dcff",
        "petalGlow": "#2e96ff",
        "petalVein": "#0a3ba3",
        "discCenter": "#0c1738",
        "discRing": "#1d3d78",
        "pollen": "#ffe074",
    },
    {
        "name": "cobalt_velvet",
        "label": "Rich Royal Cobalt Gerbera",
        "petalBase": "#061d82",
        "petalMid": "#0f52eb",
        "petalTip": "#4b9bff",
        "petalGlow": "#1554e6",
        "petalVein": "#04145e",
        "discCenter": "#060b1c",
        "discRing": "#13224a",
        "pollen": "#f7c948",
    },
    {
        "name": "ivory_white",
        "label": "Radiant Snow-Ivory Gerbera",
        "petalBase": "#dce9e2",
        "petalMid": "#fbfdff",
        "petalTip": "#ffffff",
        "petalGlow": "#eef6ff",
        "petalVein": "#d6e2ec",
        "discCenter": "#192014",
        "discRing": "#394823",
        "pollen": "#ffcb42",
    },
    {
        "name": "pearl_white",
        "label": "Luminous Pearl Gerbera",
        "petalBase": "#dce9fb",
        "petalMid": "#fafcff",
        "petalTip": "#ffffff",
        "petalGlow": "#f2f8ff",
        "petalVein": "#d8e4f2",
        "discCenter": "#222b18",
        "discRing": "#4e5f2e",
        "pollen": "#ffd95e",
    },
]


def ensure_directories() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    PHOTOS_DIR.mkdir(parents=True, exist_ok=True)


def load_note() -> dict[str, Any]:
    ensure_directories()
    note_path = DATA_DIR / "note.json"
    if not note_path.exists():
        note_path.write_text(json.dumps(DEFAULT_NOTE, indent=2, ensure_ascii=False), encoding="utf-8")
        return json.loads(json.dumps(DEFAULT_NOTE))
    try:
        saved = json.loads(note_path.read_text(encoding="utf-8"))
        if saved.get("version") != DEFAULT_NOTE["version"]:
            note_path.write_text(json.dumps(DEFAULT_NOTE, indent=2, ensure_ascii=False), encoding="utf-8")
            return json.loads(json.dumps(DEFAULT_NOTE))
        return saved
    except (OSError, json.JSONDecodeError):
        return json.loads(json.dumps(DEFAULT_NOTE))


def _normalize(v: list[float]) -> list[float]:
    length = math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) or 1.0
    return [v[0] / length, v[1] / length, v[2] / length]


def generate_bouquet_blueprint(seed: int = 20260412) -> dict[str, Any]:
    """Build a realistic florist dome arrangement of blue & white Gerbera daisies."""
    rng = random.Random(seed)
    flowers: list[dict[str, Any]] = []

    # Bouquet geometry coordinate space (units ~ decimeters):
    # - Waist/ribbon tie sits around y = -0.35
    # - Bouquet dome center sits around (0, 1.35, 0)
    # - Tilted slightly forward (+z) toward the camera for rich presentation
    dome_center = [0.0, 1.48, 0.14]
    waist_y = -0.45
    golden_angle = math.pi * (3.0 - math.sqrt(5.0))
    total_flowers = 37

    # Alternating balanced pattern of vibrant blues and crisp whites
    variant_cycle = [
        "sapphire",
        "ivory_white",
        "cerulean",
        "pearl_white",
        "cobalt_velvet",
        "ivory_white",
        "sapphire",
        "pearl_white",
        "cerulean",
    ]

    for i in range(total_flowers):
        t = (i + 0.35) / total_flowers
        # Polar angle from crown (0) down to outer bouquet skirt (~74 deg)
        polar = math.acos(1.0 - t * 0.72)
        azimuth = i * golden_angle + rng.uniform(-0.11, 0.11)

        # Ellipsoidal floral dome radius
        r_horiz = 2.05 + rng.uniform(-0.12, 0.14)
        r_vert = 1.48 + rng.uniform(-0.08, 0.10)

        nx = math.sin(polar) * math.cos(azimuth)
        ny = math.cos(polar)
        nz = math.sin(polar) * math.sin(azimuth)

        # Gently pitch dome toward viewer (+z) so faces are welcoming
        tilt_rad = math.radians(15.0)
        ty = ny * math.cos(tilt_rad) - nz * math.sin(tilt_rad)
        tz = ny * math.sin(tilt_rad) + nz * math.cos(tilt_rad)

        hx = dome_center[0] + nx * r_horiz
        hy = dome_center[1] + ty * r_vert
        hz = dome_center[2] + tz * r_horiz

        # Outward floral face normal (blended slightly upward & forward)
        face_normal = _normalize([nx * 1.05, max(0.28, ty * 1.15), tz * 1.08 + 0.16])

        # Stem passes cleanly down through the hand-tied bouquet waist and fans slightly below
        waist_x = nx * rng.uniform(0.05, 0.24)
        waist_z = tz * rng.uniform(0.05, 0.24)
        mid_x = hx * 0.45 + waist_x * 0.55 + rng.uniform(-0.08, 0.08)
        mid_y = (hy + waist_y) * 0.5 + 0.12
        mid_z = hz * 0.45 + waist_z * 0.55 + rng.uniform(-0.08, 0.08)

        base_x = waist_x * 1.55 - nx * 0.22
        base_y = waist_y - rng.uniform(1.35, 1.85)
        base_z = waist_z * 1.55 - tz * 0.22

        variant_name = variant_cycle[i % len(variant_cycle)]
        scale = rng.uniform(0.90, 1.16)
        if i < 5:
            scale *= 1.06  # Slightly larger focal crown blooms

        flowers.append(
            {
                "id": f"gerbera_{i:02d}",
                "variant": variant_name,
                "headPos": [round(hx, 4), round(hy, 4), round(hz, 4)],
                "normal": [round(face_normal[0], 4), round(face_normal[1], 4), round(face_normal[2], 4)],
                "stemMid": [round(mid_x, 4), round(mid_y, 4), round(mid_z, 4)],
                "stemWaist": [round(waist_x, 4), round(waist_y, 4), round(waist_z, 4)],
                "stemBase": [round(base_x, 4), round(base_y, 4), round(base_z, 4)],
                "scale": round(scale, 4),
                "roll": round(rng.uniform(0, math.tau), 4),
                "outerPetals": rng.randint(30, 36),
                "midPetals": rng.randint(24, 28),
                "innerPetals": rng.randint(18, 22),
                "swayPhase": round(rng.uniform(0, math.tau), 4),
                "swaySpeed": round(rng.uniform(0.65, 1.15), 4),
                "swayAmp": round(rng.uniform(0.014, 0.028), 4),
            }
        )

    # Eucalyptus & broad salal foliage collar around and interspersed in the bouquet
    foliage: list[dict[str, Any]] = []
    foliage_count = 22
    for j in range(foliage_count):
        ang = (j / foliage_count) * math.tau + rng.uniform(-0.14, 0.14)
        is_collar = j < 14
        ring_r = rng.uniform(2.05, 2.55) if is_collar else rng.uniform(1.15, 1.85)
        y_pos = rng.uniform(0.65, 1.35) if is_collar else rng.uniform(1.35, 2.25)

        fx = math.cos(ang) * ring_r
        fz = math.sin(ang) * ring_r + 0.12
        foliage.append(
            {
                "id": f"foliage_{j:02d}",
                "kind": "salal" if j % 3 == 0 else "eucalyptus",
                "tipPos": [round(fx, 4), round(y_pos, 4), round(fz, 4)],
                "waistPos": [round(math.cos(ang) * 0.22, 4), waist_y + 0.05, round(math.sin(ang) * 0.22, 4)],
                "scale": round(rng.uniform(0.85, 1.25), 4),
                "roll": round(ang + rng.uniform(-0.3, 0.3), 4),
                "swayPhase": round(rng.uniform(0, math.tau), 4),
            }
        )

    # Delicate Baby's Breath (Gypsophila) white filler clusters tucked between Gerberas
    babys_breath: list[dict[str, Any]] = []
    bb_count = 26
    for k in range(bb_count):
        t = (k + 0.5) / bb_count
        polar = math.acos(1.0 - t * 0.78)
        az = k * golden_angle + 0.85 + rng.uniform(-0.2, 0.2)
        rr = rng.uniform(1.75, 2.25)
        bx = math.sin(polar) * math.cos(az) * rr
        by = dome_center[1] + math.cos(polar) * 1.48
        bz = dome_center[2] + math.sin(polar) * math.sin(az) * rr
        babys_breath.append(
            {
                "id": f"gypso_{k:02d}",
                "pos": [round(bx, 4), round(by, 4), round(bz, 4)],
                "normal": _normalize([bx, max(0.3, by - 0.8), bz + 0.2]),
                "sprigCount": rng.randint(7, 11),
                "scale": round(rng.uniform(0.85, 1.2), 4),
                "swayPhase": round(rng.uniform(0, math.tau), 4),
            }
        )

    return {
        "version": 2,
        "seed": seed,
        "variants": {v["name"]: v for v in GERBERA_VARIANTS},
        "domeCenter": dome_center,
        "waistY": waist_y,
        "flowers": flowers,
        "foliage": foliage,
        "babysBreath": babys_breath,
    }


def load_or_create_blueprint(force_regenerate: bool = False) -> dict[str, Any]:
    ensure_directories()
    blueprint_path = DATA_DIR / "bouquet_blueprint.json"
    if not force_regenerate and blueprint_path.exists():
        try:
            existing = json.loads(blueprint_path.read_text(encoding="utf-8"))
            if existing.get("version") == 2:
                return existing
        except (OSError, json.JSONDecodeError):
            pass
    seed = random.randint(100000, 999999) if force_regenerate else 20260412
    blueprint = generate_bouquet_blueprint(seed=seed)
    blueprint_path.write_text(json.dumps(blueprint, indent=2), encoding="utf-8")
    return blueprint


def list_photos() -> list[dict[str, Any]]:
    """Return persisted photo album items from assets/photos/ with captions."""
    ensure_directories()
    meta_path = DATA_DIR / "photos.json"
    captions: dict[str, str] = dict(DEFAULT_PHOTO_CAPTIONS)
    if meta_path.exists():
        try:
            saved = json.loads(meta_path.read_text(encoding="utf-8"))
            if isinstance(saved, dict):
                captions.update(saved)
        except (OSError, json.JSONDecodeError):
            pass

    allowed = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
    tape_palette = ["sky", "cream", "lavender", "sage"]
    tilts = [-4.2, 3.1, -2.5, 4.4]
    items: list[dict[str, Any]] = []

    for idx, entry in enumerate(sorted(PHOTOS_DIR.iterdir())):
        if not entry.is_file() or entry.suffix.lower() not in allowed:
            continue
        items.append(
            {
                "id": f"photo_{idx:02d}",
                "filename": entry.name,
                "url": f"/assets/photos/{entry.name}",
                "caption": captions.get(entry.name, "a little moment with you ♡"),
                "tiltDeg": tilts[idx % len(tilts)],
                "tape": tape_palette[idx % len(tape_palette)],
            }
        )
    return items


def save_photo_caption(filename: str, caption: str) -> list[dict[str, Any]]:
    ensure_directories()
    meta_path = DATA_DIR / "photos.json"
    captions: dict[str, str] = dict(DEFAULT_PHOTO_CAPTIONS)
    if meta_path.exists():
        try:
            saved = json.loads(meta_path.read_text(encoding="utf-8"))
            if isinstance(saved, dict):
                captions.update(saved)
        except (OSError, json.JSONDecodeError):
            pass
    captions[filename] = caption.strip()[:160]
    meta_path.write_text(json.dumps(captions, indent=2, ensure_ascii=False), encoding="utf-8")
    return list_photos()


def list_reasons() -> list[dict[str, str]]:
    ensure_directories()
    reasons_path = DATA_DIR / "reasons.json"
    if not reasons_path.exists():
        reasons_path.write_text(json.dumps(DEFAULT_REASONS, indent=2, ensure_ascii=False), encoding="utf-8")
        return json.loads(json.dumps(DEFAULT_REASONS))
    try:
        data = json.loads(reasons_path.read_text(encoding="utf-8"))
        if isinstance(data, list) and data:
            return data
    except (OSError, json.JSONDecodeError):
        pass
    return json.loads(json.dumps(DEFAULT_REASONS))


def add_reason(title: str, detail: str, accent: str = "lavender") -> list[dict[str, str]]:
    reasons = list_reasons()
    allowed_accents = {"blush", "blue", "lavender", "ivory"}
    safe_accent = accent if accent in allowed_accents else "lavender"
    reasons.append(
        {
            "id": f"r_{len(reasons) + 1}",
            "title": title.strip()[:80],
            "detail": detail.strip()[:260],
            "accent": safe_accent,
        }
    )
    reasons_path = DATA_DIR / "reasons.json"
    reasons_path.write_text(json.dumps(reasons, indent=2, ensure_ascii=False), encoding="utf-8")
    return reasons


def find_local_audio() -> Path | None:
    ensure_directories()
    allowed = {".mp3", ".wav", ".ogg", ".m4a", ".flac", ".aac", ".webm"}
    for entry in sorted(AUDIO_DIR.iterdir()):
        if entry.is_file() and entry.suffix.lower() in allowed:
            return entry
    return None

