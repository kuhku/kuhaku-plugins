#!/usr/bin/env python3
"""Render README artwork at 2× using local Chrome/Chromium and Pillow."""
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import urlencode

from PIL import Image

SOURCE = Path(__file__).resolve().with_name("artwork.html")
OUTPUT = SOURCE.parent.parent
WIDTH = 800
SCALE = 2
MAC_CHROME = Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")


def find_chrome():
    if chrome := os.environ.get("CHROME_BIN"):
        return chrome
    if MAC_CHROME.is_file():
        return str(MAC_CHROME)
    for name in ("google-chrome", "chromium", "chromium-browser"):
        if chrome := shutil.which(name):
            return chrome
    raise SystemExit("Install Chrome or Chromium, or set CHROME_BIN.")


def screenshot(chrome, scratch, destination, height, **params):
    subprocess.run(
        [
            chrome, "--headless", "--disable-background-networking", "--no-first-run",
            f"--user-data-dir={scratch / 'chrome'}",
            f"--window-size={WIDTH},{height}",
            f"--force-device-scale-factor={SCALE}",
            f"--screenshot={destination}",
            f"{SOURCE.as_uri()}?{urlencode(params)}",
        ],
        capture_output=True, text=True, check=True, timeout=40,
    )
    with Image.open(destination) as shot:
        if shot.size != (WIDTH * SCALE, height * SCALE):
            raise RuntimeError(f"Unexpected screenshot size for {destination.name}: {shot.size}")
        if all(low == high for low, high in shot.convert("RGB").getextrema()):
            raise RuntimeError(f"Blank screenshot: {destination.name}")


def main():
    chrome = find_chrome()
    with TemporaryDirectory(prefix="kuhaku-artwork-") as temp:
        scratch = Path(temp)
        for theme in ("light", "dark"):
            screenshot(chrome, scratch, scratch / f"kuhaku-plugins-hero-{theme}.png",
                       200, asset="banner", theme=theme)
            for lang in ("en", "ja"):
                screenshot(chrome, scratch, scratch / f"jev-judge-how-it-works-{lang}-{theme}.png",
                           200, asset=f"diagram-{lang}", theme=theme)
        screenshot(chrome, scratch, scratch / "jev-judge-skill.png", 272, asset="skill")
        screenshot(chrome, scratch, scratch / "jev-judge-multi.png", 470, asset="multi")

        phases = ("open", "pending", "result")
        frames = []
        for phase in phases:
            path = scratch / f"{phase}.png"
            screenshot(chrome, scratch, path, 444, asset="arrival", phase=phase)
            with Image.open(path) as shot:
                frames.append(shot.convert("RGB"))
        # Use a shared palette so unchanged terminal text keeps the same color.
        palette = frames[-1].quantize(colors=256)
        indexed = [frame.quantize(palette=palette, dither=Image.Dither.NONE) for frame in frames]
        gif = scratch / "jev-judge-arrival.gif"
        indexed[0].save(gif, save_all=True, append_images=indexed[1:],
                        duration=[1500, 1000, 3000], loop=0, disposal=1, optimize=False)
        with Image.open(gif) as animation:
            if animation.n_frames != len(phases):
                raise RuntimeError("Arrival GIF is missing a phase.")
        if gif.stat().st_size > 3_000_000:
            raise RuntimeError("Arrival GIF exceeds 3 MB.")

        for filename in (
            "kuhaku-plugins-hero-light.png", "kuhaku-plugins-hero-dark.png",
            "jev-judge-how-it-works-en-light.png", "jev-judge-how-it-works-en-dark.png",
            "jev-judge-how-it-works-ja-light.png", "jev-judge-how-it-works-ja-dark.png",
            "jev-judge-skill.png", "jev-judge-multi.png", gif.name,
        ):
            shutil.copyfile(scratch / filename, OUTPUT / filename)
            print(OUTPUT / filename)


if __name__ == "__main__":
    main()
