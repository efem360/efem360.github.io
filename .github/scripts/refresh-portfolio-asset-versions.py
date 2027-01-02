#!/usr/bin/env python3
"""Keep immutable version URLs aligned with mascot and badge asset bytes."""
import argparse
import hashlib
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / 'docs'

def version(asset):
    return hashlib.sha256((DOCS / 'assets' / asset).read_bytes()).hexdigest()[:16]

def replace(data, asset, token):
    pattern = rb'(/assets/' + re.escape(asset.encode()) + rb'\?v=)[A-Za-z0-9_-]+'
    new, count = re.subn(pattern, lambda m: m.group(1) + token.encode(), data)
    if count != 1:
        raise ValueError(f'{asset}: expected one versioned reference, got {count}')
    return new

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='validate without editing')
    args = parser.parse_args()
    badge = DOCS / 'assets/badges.js'
    before = badge.read_bytes()
    after = replace(before, 'badges.css', version('badges.css'))
    changed = []
    if after != before:
        changed.append(badge)
        if not args.check:
            badge.write_bytes(after)
    mascot = DOCS / 'assets/debug-bot.js'
    mascot_before = mascot.read_bytes()
    mascot_after = replace(mascot_before, 'debug-bot-facts.json', version('debug-bot-facts.json'))
    if mascot_before != mascot_after:
        changed.append(mascot)
        if not args.check:
            mascot.write_bytes(mascot_after)
    tokens = {'debug-bot.js': hashlib.sha256(mascot_after).hexdigest()[:16], 'debug-bot.css': version('debug-bot.css')}
    tokens['badges.js'] = hashlib.sha256(after).hexdigest()[:16]
    pages = [DOCS / 'index.html'] + sorted(DOCS.glob('*/index.html'))
    pages = [p for p in pages if b'/assets/debug-bot.js?v=' in p.read_bytes()]
    if len(pages) != 60:
        raise ValueError(f'Expected 60 portfolio locale pages, found {len(pages)}')
    for page in pages:
        before = page.read_bytes()
        after = before
        for name, token in tokens.items():
            after = replace(after, name, token)
        if before != after:
            changed.append(page)
            if not args.check:
                page.write_bytes(after)
    if args.check and changed:
        raise SystemExit('Stale immutable asset references: ' + ', '.join(str(p.relative_to(ROOT)) for p in changed))
    print(f'PASS: {len(pages)} locale pages, 3 immutable asset refs each, nested facts and badge CSS refs; {len(changed)} files updated.' if not args.check else 'PASS: 60 locale pages and nested facts/badge CSS references match SHA256 assets.')

if __name__ == '__main__':
    main()
