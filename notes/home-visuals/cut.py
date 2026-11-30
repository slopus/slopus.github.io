"""The homepage's phone picture (the mobile row in src/DesktopApp.tsx): the take's phone once the fix
Steve tapped is verified, in the iPhone frame.

    python3 notes/home-visuals/cut.py /path/to/phone-post-fix.png

The screen is happy-desktop's still from the take (`.context/takes/<take>/stills/` of the
`landing-genui-video` workspace), the native app's own 1206×2622 at 3x. Written to
public/img/happy-one/ as AVIF and WebP, at 2x and 3x of the width the page draws it (DRAWN).
The other rows are drawn in HTML (src/HomeFeatureDemos.tsx).

Needs ffmpeg with libwebp, avifenc, and Pillow.
"""
import pathlib
import subprocess
import sys
import tempfile

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/img/happy-one'
DEVICE = ROOT / 'public/video/happy-one/device'
NAME = 'mobile-post-fix'
# CSS px wide, as .one-feature[data-picture='mobile'] draws it at most.
DRAWN = 280
# The screen opening in the iPhone frame (docs/happy-one-demo.md).
SCREEN = (102, 100)


def write(image: Image.Image, width: int, work: pathlib.Path) -> None:
    image = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
    png = work / f'{width}.png'
    image.save(png)
    name = f'{NAME}-{width}'
    # avifenc keeps the frame's transparency, which ffmpeg's AVIF muxer drops.
    subprocess.run(['avifenc', '-q', '74', '--qalpha', '90', '-y', '444', '-s', '4', str(png), str(OUT / f'{name}.avif')],
                   check=True, stdout=subprocess.DEVNULL)
    subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', str(png), '-c:v', 'libwebp', '-quality', '90',
                    '-alpha_quality', '100', str(OUT / f'{name}.webp')], check=True)
    print(name, image.size, (OUT / f'{name}.avif').stat().st_size, (OUT / f'{name}.webp').stat().st_size)


def main(still: pathlib.Path) -> None:
    screen = Image.open(still).convert('RGB')
    assert screen.size == (1206, 2622), screen.size
    device = Image.open(DEVICE / 'iphone-16-pro-black.png').convert('RGBA')
    phone = Image.new('RGBA', device.size, (0, 0, 0, 0))
    phone.paste(screen, SCREEN, Image.open(DEVICE / 'screen-alpha.png').convert('L'))
    framed = Image.alpha_composite(phone, device)
    with tempfile.TemporaryDirectory(dir=ROOT / '.context') as temp:
        for ratio in (2, 3):
            write(framed, DRAWN * ratio, pathlib.Path(temp))


if __name__ == '__main__':
    main(pathlib.Path(sys.argv[1]))
