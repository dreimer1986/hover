#!/usr/bin/env python3
"""Rebuild the gallery assets from the 1995 MFC archives and a portrait (Pillow 10.1+)."""
import argparse
import io
import json
from pathlib import Path
import struct

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'archive/credits-1995'
ENVIRONMENT = {'CBASE', 'BACKGRND', 'FBASE'}


class Archive(io.BytesIO):
    def __init__(self, path):
        super().__init__(path.read_bytes())
        self.classes = {}
        self.next_index = 1

    def take(self, size):
        data = self.read(size)
        if len(data) != size:
            raise ValueError(f'Truncated archive at {self.tell()}')
        return data

    def numbers(self, fmt):
        return struct.unpack('<' + fmt, self.take(struct.calcsize('<' + fmt)))

    def word(self):
        return self.numbers('H')[0]

    def string(self):
        size = self.take(1)[0]
        if size == 255:
            size = self.word()
            if size == 65535:
                size, = self.numbers('I')
        return self.take(size).decode('ascii')

    def object_type(self):
        tag = self.word()
        if tag == 65535:
            self.word()  # class schema
            name = self.take(self.word()).decode('ascii')
            self.classes[self.next_index] = name
            self.next_index += 1
        else:
            if not tag & 0x8000:
                raise ValueError('Expected an MFC class reference')
            name = self.classes[tag & 0x7fff]
        self.next_index += 1
        return name

    def end(self):
        if self.read(1):
            raise ValueError('Unexpected trailing archive data')


def read_maze(path):
    ar = Archive(path)
    ar.numbers('4H')  # map bounds
    surfaces = []
    start = None
    for _ in range(4):
        for _ in range(ar.word()):
            kind = ar.object_type()
            name = ar.string()
            ar.take(ar.word())
            coordinates = list(ar.numbers('4H'))
            ar.take(ar.word())
            if kind == 'CMerlinStatic':
                materials = [ar.string() for _ in range(6)]
                low, high, _, _ = ar.numbers('4H')
                ar.take(3)
                ar.take(ar.word())  # version-sized extension
                surfaces.append(dict(segment=coordinates, bottom=low, top=high,
                                     front=materials[2], back=materials[3]))
            elif kind == 'CMerlinLocation':
                if name == 'HUMAN_00':
                    start = coordinates
            elif kind == 'CMerlinBSP':
                ar.take(26)
                ar.take(ar.word())
            else:
                raise ValueError(f'Unexpected maze object {kind}')
    ar.end()
    if start is None:
        raise ValueError('Missing HUMAN_00')
    return dict(start=start, surfaces=surfaces)


def read_textures(path):
    ar = Archive(path)
    palette = ar.take(1024)
    colors = bytes(value for index, value in enumerate(palette) if index % 4 != 3)
    images = {}
    for _ in range(ar.word()):
        if ar.object_type() != 'CMerlinTexture':
            raise ValueError('Expected a texture')
        name = ar.string()
        _, decal, frames = ar.numbers('3H')
        for mip in range(frames):
            width, _, height, _, _ = ar.numbers('5H')
            length, = ar.numbers('I')
            payload = ar.take(length)
            count, = ar.numbers('I')
            used = spans = 0
            if mip == 0:
                pixels = bytearray(width * height)
                alpha = bytearray(width * height)
            for x in range(width):
                for _ in range(ar.word()):
                    first, last = ar.numbers('2H')
                    first >>= mip
                    last >>= mip
                    if not 0 <= first <= last < height:
                        raise ValueError(f'Invalid column in {name}')
                    size = last - first + 1
                    if mip == 0:
                        target = slice(first * width + x, (last + 1) * width + x, width)
                        pixels[target] = payload[used:used + size]
                        alpha[target] = bytes([255]) * size
                    spans += 1
                    used += size
            ar.take(2)
            if (used, spans) != (length, count):
                raise ValueError(f'Invalid texture span count in {name}')
            if mip == 0:
                im = Image.frombytes('P', (width, height), bytes(pixels))
                im.putpalette(colors)
                images[name] = im.convert('RGB')
                if decal:
                    images[name].putalpha(Image.frombytes('L', im.size, bytes(alpha)))
    if ar.word() != 0:
        raise ValueError('Invalid texture trailer')
    ar.end()
    return images


def write_json(path, data):
    path.write_text(json.dumps(data, indent=2) + '\n', encoding='utf-8')


def make_portrait(photo, textures):
    panel = textures['JIM'].copy()
    # Real unlettered wood from the same horizontal rows of Jim's plaques.
    for left, y, width, height, sample in [(43, 9, 40, 8, 35), (47, 108, 38, 10, 40)]:
        grain = panel.crop((sample, y, sample + 7, y + height))
        for x in range(left, left + width, 7):
            panel.paste(grain.crop((0, 0, min(7, left + width - x), height)), (x, y))
    with Image.open(photo) as original:
        face = ImageOps.fit(ImageOps.exif_transpose(original).convert('RGB'), (64, 76),
                            method=Image.Resampling.LANCZOS, centering=(.5, .25))
    panel.paste(face.quantize(colors=112).convert('RGB'), (31, 25))

    # Crop the ink of each letter from the retail title or name at native resolution.
    title = [('PAT',61,64), ('JIM',61,65), ('JIM',67,72), ('JON',53,59),
             ('GREG',49,53), ('JON',73,74), ('JON',75,82)]
    name = [('DAVID',45,51), ('STAN',61,68), ('STAN',71,77),
            ('JULIE',69,69), ('JULIE',72,76), ('JULIE',63,67)]
    for glyphs, y, height in [(title, 9, 8), (name, 108, 10)]:
        width = sum(last - first + 2 for _, first, last in glyphs) - 1
        x = (128 - width) // 2
        for donor, first, last in glyphs:
            glyph = textures[donor].crop((first, y, last + 1, y + height))
            # The green channel isolates both brown-black and burgundy ink.
            ink = glyph.getchannel('G').point(lambda g: max(0, min(255, (145 - g) * 2)))
            panel.paste((27, 21, 21, 255), (x, y, x + glyph.width, y + height), ink)
            x += glyph.width + 1
    return panel


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--data', type=Path, default=SOURCE, help='Directory with SMALL.MAZ and SMALL.TEX')
    parser.add_argument('--photo', type=Path, default=SOURCE / 'daniel.png')
    parser.add_argument('--output', type=Path, default=ROOT / 'modifications/gallery')
    parser.add_argument('--with-original-portraits', action='store_true', help=argparse.SUPPRESS)
    parser.add_argument('--extract-originals', type=Path, metavar='DIR',
                        help='Also export all 21 source textures and all 28 original surfaces')
    args = parser.parse_args()
    maze = read_maze(args.data / 'SMALL.MAZ')
    textures = read_textures(args.data / 'SMALL.TEX')
    if args.extract_originals:
        args.extract_originals.mkdir(parents=True, exist_ok=True)
        for name, image in textures.items():
            image.save(args.extract_originals / (name + '.png'))
        write_json(args.extract_originals / 'layout.json', maze)
    args.output.mkdir(parents=True, exist_ok=True)
    for name in sorted(ENVIRONMENT):
        textures[name].save(args.output / (name + '.png'))
    make_portrait(args.photo, textures).save(args.output / 'portrait.png')
    walls = [s for s in maze['surfaces'] if s['front'] in ENVIRONMENT]
    pictures = []
    for surface in maze['surfaces']:
        name = surface['front']
        if name in ENVIRONMENT:
            continue
        textures[name].save(args.output / (name + '.png'))
        pictures.append(dict(segment=surface['segment'], texture=name))
    # Free section immediately before the first portrait on the west wall.
    personal_slot = [6152, 8456, 6152, 8712]
    pictures.append(dict(segment=personal_slot, texture='portrait'))
    write_json(args.output / 'room.json', dict(start=maze['start'], walls=walls, portraits=pictures))


if __name__ == '__main__':
    main()
