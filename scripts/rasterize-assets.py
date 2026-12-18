"""
Utilitário opcional para re-rasterizar os PNGs do projeto a partir dos SVGs mestres:
- assets/athos-logo.svg -> assets/athos-logo.png (1200x467, fundo branco)
- assets/athos-logo.svg -> assets/athos-base.png (1100x289, proporção base)
- assets/icons/*.svg    -> assets/icons/*.png (64x64 RGBA transparente, #706f6f)

Requer Python 3 + Pillow + numpy e Google Chrome/Edge instalado localmente.
Uso:
    python scripts/rasterize-assets.py
"""
import os
import shutil
import subprocess
import tempfile
import numpy as np
from PIL import Image

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_DIR = os.path.join(ROOT_DIR, "assets")
ICONS_DIR = os.path.join(ASSETS_DIR, "icons")
ICON_RGB = (112, 111, 111)  # #706f6f


def find_browser():
    candidates = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        shutil.which("google-chrome"),
        shutil.which("chromium"),
        shutil.which("chrome"),
    ]
    for path in candidates:
        if path and os.path.exists(path):
            return path
    raise RuntimeError("Navegador Chromium/Chrome/Edge não encontrado para rasterização.")


def render_html(browser, html_str, out_png, width, height):
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as tmp:
        tmp.write(html_str)
        html_path = tmp.name
    try:
        url = "file:///" + html_path.replace("\\", "/")
        cmd = [
            browser,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            "--force-device-scale-factor=1",
            f"--window-size={width},{height}",
            f"--screenshot={out_png}",
            url,
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    finally:
        if os.path.exists(html_path):
            os.remove(html_path)


def main():
    browser = find_browser()
    svg_path = os.path.join(ASSETS_DIR, "athos-logo.svg")
    with open(svg_path, "r", encoding="utf-8") as f:
        logo_svg = f.read()

    # 1) assets/athos-logo.png (1200x467, fundo branco)
    logo_png = os.path.join(ASSETS_DIR, "athos-logo.png")
    html_logo = (
        "<!doctype html><html><head><style>"
        "*{margin:0;padding:0}html,body{width:1200px;height:467px;overflow:hidden;background:#fff}"
        "svg{width:1200px;height:467px;display:block}"
        f"</style></head><body>{logo_svg}</body></html>"
    )
    render_html(browser, html_logo, logo_png, 1200, 467)
    Image.open(logo_png).convert("RGB").save(logo_png, "PNG", optimize=True)
    print("Gerado:", logo_png)

    # 2) assets/athos-base.png (1100x289)
    base_png = os.path.join(ASSETS_DIR, "athos-base.png")
    html_base = (
        "<!doctype html><html><head><style>"
        "*{margin:0;padding:0}html,body{width:1100px;height:289px;overflow:hidden;background:#fff;position:relative}"
        "svg{position:absolute;left:32.23px;top:92.39px;width:504.88px;height:196.61px;display:block}"
        f"</style></head><body>{logo_svg}</body></html>"
    )
    render_html(browser, html_base, base_png, 1100, 289)
    Image.open(base_png).convert("RGB").save(base_png, "PNG", optimize=True)
    print("Gerado:", base_png)

    # 3) assets/icons/*.png (64x64 RGBA transparente)
    for name in ("pin", "facebook", "email", "globe", "phone"):
        ic_svg_path = os.path.join(ICONS_DIR, f"{name}.svg")
        ic_png_path = os.path.join(ICONS_DIR, f"{name}.png")
        with open(ic_svg_path, "r", encoding="utf-8") as f:
            ic_svg = f.read()
        html_ic = (
            "<!doctype html><html><head><style>"
            "*{margin:0;padding:0}html,body{width:256px;height:256px;overflow:hidden;background:#fff}"
            "svg{width:256px;height:256px;display:block}"
            f"</style></head><body>{ic_svg}</body></html>"
        )
        with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp_png:
            tmp_path = tmp_png.name
        try:
            render_html(browser, html_ic, tmp_path, 256, 256)
            arr = np.array(Image.open(tmp_path).convert("RGB"), dtype=np.float32)
            alpha = np.clip((255.0 - arr.mean(axis=2)) / (255.0 - 111.333), 0.0, 1.0)
            rgba = np.zeros((256, 256, 4), dtype=np.uint8)
            rgba[:, :, 0], rgba[:, :, 1], rgba[:, :, 2] = ICON_RGB
            rgba[:, :, 3] = np.round(alpha * 255.0).astype(np.uint8)
            Image.fromarray(rgba, "RGBA").resize((64, 64), Image.Resampling.LANCZOS).save(
                ic_png_path, "PNG", optimize=True
            )
            print("Gerado:", ic_png_path)
        finally:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)


if __name__ == "__main__":
    main()
