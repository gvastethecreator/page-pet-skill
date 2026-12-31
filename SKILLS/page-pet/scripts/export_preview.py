"""Write a self-contained, read-only preview using the installed Page Pet runtime."""
import argparse
from base64 import b64encode
from html import escape
import json
from pathlib import Path
import re

from review_gaze import check

RUNTIME = Path(__file__).resolve().parents[1] / "runtime"


def data_url(kind, data):
    return f"data:{kind};base64," + b64encode(data).decode("ascii")


def module_map():
    # Data URLs have no relative base. Give local ES imports stable bare names.
    modules = {}
    for path in RUNTIME.rglob("*.js"):
        def specifier(match):
            target = (path.parent / match[2]).resolve().relative_to(RUNTIME)
            return 'from "pet/' + target.as_posix() + '"'
        source = re.sub(r'''from (["'])(\.[^"']+\.js)\1''', specifier, path.read_text(encoding="utf-8"))
        modules["pet/" + path.relative_to(RUNTIME).as_posix()] = data_url("text/javascript", source.encode())
    return json.dumps({"imports": modules})


def export(pack, output):
    manifest = json.loads((pack / "manifest.json").read_text(encoding="utf-8"))
    sheets = {}
    for frame in manifest["frames"] + manifest.get("layers", {}).get("bodyFrames", []):
        name = frame["sheet"]
        if not re.fullmatch(r"[\w-]+\.(png|webp|avif)", name, re.ASCII) or (pack / name).resolve().parent != pack.resolve():
            raise ValueError("Expected a local atlas filename")
        if name not in sheets:
            sheets[name] = data_url("image/" + name.split(".")[-1], (pack / name).read_bytes())
    for name in ["gaze-review.json", "identity-review.json", "build-report.json", "gaze-review.png"]:
        if name == "identity-review.json" and (pack / "gaze-review.json").exists():
            continue
        if not (pack / name).is_file():
            print("Missing for sharing:", name)
    if (pack / "gaze-review.json").exists():
        try:
            check(pack)
        except (ValueError, KeyError, OSError, TypeError) as error:
            print("Review incomplete:", error)
            if not (pack / "identity-review.json").exists():
                print("Missing for sharing: identity-review.json")
    notice = (RUNTIME / "vendor/gsap/NOTICE.md").read_text(encoding="utf-8")
    name = escape(manifest["name"])
    with output.open("x", encoding="utf-8") as out:
        out.write(f"""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{name}</title><style>body{{margin:0;display:grid;place-items:center;min-height:100dvh;background:#111}}
page-pet{{width:min(90vmin,600px);height:min(90vmin,600px)}}</style>
<script type="importmap">{module_map()}</script>
<page-pet size="600" label="{name}"></page-pet>
<script type="module">
import "pet/page-pet.js";
import {{ decodeImage }} from "pet/manifest.js";
const pack = JSON.parse(atob("{b64encode(json.dumps(manifest).encode()).decode()}"));
const sheets = {json.dumps(sheets)};
const images = await Promise.all(Object.entries(sheets).map(async ([key,url])=>[key,await decodeImage(url)]));
document.documentElement.lang = navigator.language.startsWith("es") ? "es" : "en";
document.querySelector("page-pet").setPack(pack, new Map(images));
</script><template>{escape(notice)}</template></html>""")
    print("Offline preview only:", output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pack", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    export(args.pack, args.output)
