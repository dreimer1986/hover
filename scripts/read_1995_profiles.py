#!/usr/bin/env python3
"""Read the three retail player parameter blocks from the supported 1995 executable."""
import argparse
import hashlib
import json
from pathlib import Path
import struct

IMAGE_SHA256 = 'e49b284bed8773bc2a14f4977d1be4ce5eedd1df79896e7b556e7eb538e2f09a'


def profiles(image):
    if hashlib.sha256(image).hexdigest() != IMAGE_SHA256:
        raise ValueError('Unknown HOVER.EXE build')

    def at(address):
        return address - 0x401000 + 0x400  # .text in this verified PE image

    def integer(address):
        return struct.unpack_from('<i', image, at(address))[0]

    # The beginner constructor sets its 11 fields directly. One register supplies two fields.
    easy = [integer(addr) for addr in [0x433376, 0x433380, 0x43339a, 0x4333a4, 0x4333ae,
                                       0x433386, 0x433386, 0x4333b8, 0x4333c2, 0x4333cc, 0x4333d6]]

    def constructor(start, end):
        # The other constructors push the halves of 11 doubles in reverse order.
        pos, stop = at(start), at(end)
        words = []
        while pos < stop:
            op = image[pos]
            if op == 0x68:
                words.append(image[pos+1:pos+5])
                pos += 5
            elif op == 0x6a:
                words.append(struct.pack('<i', struct.unpack_from('b', image, pos+1)[0]))
                pos += 2
            elif op == 0xb9:  # destination block in ECX
                pos += 5
            else:
                raise ValueError(f'Unexpected constructor opcode {op:x}')
        args = struct.unpack('<11d', b''.join(reversed(words)))
        return [int(value * 65536) for value in args]

    return {'HBegParams': easy, 'HIntParams': constructor(0x4333da, 0x433438),
            'HExpParams': constructor(0x43343d, 0x43349b)}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('exe', type=Path)
    args = parser.parse_args()
    print(json.dumps(profiles(args.exe.read_bytes()), indent=2))
