#!/usr/bin/env python3
"""Assembles the single-file game: src/game.html plus the injected course and scenery scripts.

Outputs
  dist/driftwing-gp.html   the game (one self-contained page)
  dist/core-bundle.js   CORE + course core scripts only (no THREE, no DOM) for the tests
  dist/core-orig.js     the untouched original CORE, renamed CORE_ORIG, for snapshot tests
"""
import os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
DIST = os.path.join(ROOT, 'dist')

# Load order matters: the kit first, then courses in track-select order.
COURSES = [
    'red-rock-2', 'jade-ruins-2', 'meridian-boulevard-2', 'quarry-hollow-2', 'midnight-matinee-2',
    'cascade-caverns-2', 'starfall-ridge-2', 'neon-helix-2', 'lava-gorge-2', 'prism-ribbon-2', 'gus-loop',
    'backyard-grand-prix', 'ocean-floor-drive', 'arcade-overload', 'sky-bazaar', 'orbit-station', 'overclock',
    # short, fun courses (joined 2026-11-11)
    'gumdrop-gulch', 'snowball-sprint', 'harbor-hustle', 'neon-alley', 'desert-drift', 'volcano-hop', 'toy-box-turbo', 'cloud-hop',
]
PRACTICE = ['practice-straight', 'practice-circle']   # unranked practice maps (no scenery files)
# earlier layouts, kept registered (retired) so past daily-challenge days keep their meaning
HISTORY = ['quarry-hollow', 'prism-ribbon', 'lava-gorge', 'meridian-boulevard']
CORE_FILES = ['_kit.js', '_league.js', '_ai.js'] + [c + '.js' for c in HISTORY + COURSES + PRACTICE] + ['_retire.js']
SCENERY_FILES = ['_kit.js'] + [c + '.js' for c in COURSES]
MODEL_FILES = ['driftwing-f1.js']
MODELS_TAG = '<script src="driftwing-models.js" async onload="window.apexModelsLoaded && window.apexModelsLoaded()"></script>'   # car models converted from STL by tools/stl2js.py


def read(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


def present(folder, names):
    out = []
    for n in names:
        path = os.path.join(SRC, folder, n)
        if os.path.exists(path):
            out.append((n, read(path)))
        elif not n.startswith('_'):
            print('build: missing %s/%s' % (folder, n), file=sys.stderr)
    return out


def tag(name, js):
    if '</script' in js:
        raise SystemExit('build: %s contains a closing script tag' % name)
    return '<script>/* %s */\n%s\n</script>' % (name, js)


def core_block(html):
    m = re.search(r'<script>\n(/\* ===== DRIFTWING GP CORE.*?)</script>', html, re.S)
    if not m:
        raise SystemExit('build: CORE script not found')
    return m.group(1)


def main():
    game = read(SRC, 'game.html')
    core = present('courses', CORE_FILES)
    scen = present('scenery', SCENERY_FILES)
    for marker in ('<!--@CORE_EXT-->', '<!--@SCENERY-->'):
        if marker not in game:
            raise SystemExit('build: marker %s missing' % marker)
    if '<!--@I18N-->' not in game:
        raise SystemExit('build: marker <!--@I18N--> missing')
    game = game.replace('<!--@I18N-->', tag('i18n.js', read(SRC, 'i18n.js')))
    out = game.replace('<!--@CORE_EXT-->', '\n'.join(tag('courses/' + n, js) for n, js in core))
    # car models load from their own file after the page (the game shows a stand-in car until they land)
    models = present('models', MODEL_FILES)
    models_js = '\n'.join('/* models/%s */\n%s' % (n, js) for n, js in models)
    out = out.replace('<!--@SCENERY-->', MODELS_TAG + '\n' + '\n'.join(tag('scenery/' + n, js) for n, js in scen))
    os.makedirs(DIST, exist_ok=True)
    with open(os.path.join(DIST, 'driftwing-gp.html'), 'w', encoding='utf-8') as f:
        f.write(out)
    with open(os.path.join(DIST, 'driftwing-models.js'), 'w', encoding='utf-8') as f:
        f.write(models_js)
    with open(os.path.join(DIST, 'core-bundle.js'), 'w', encoding='utf-8') as f:
        f.write(core_block(game) + '\n' + '\n'.join('/* %s */\n%s' % (n, js) for n, js in core))
    orig = core_block(read(SRC, 'original.html')).replace('var CORE = (function', 'var CORE_ORIG = (function', 1)
    orig = orig.replace("if (typeof module !== 'undefined') module.exports = CORE;", '')
    with open(os.path.join(DIST, 'core-orig.js'), 'w', encoding='utf-8') as f:
        f.write(orig)
    pub = os.path.join(ROOT, 'firebase', 'public')
    if os.path.isdir(pub):
        with open(os.path.join(pub, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(out)
        with open(os.path.join(pub, 'driftwing-models.js'), 'w', encoding='utf-8') as f:
            f.write(models_js)
    portal_builds(out, models_js)
    print('build: %d course scripts, %d scenery scripts, %d KB' % (len(core), len(scen), len(out) // 1024))


PORTALS = {
    'crazygames': '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>',
    'poki': '<script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>',
}


ADSENSE_TAG = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9922226676562167" crossorigin="anonymous"></script>'


def portal_builds(html, models_js):
    """Self-contained portal packages: three.js and fonts bundled, the portal SDK added,
    ads only through the portal. Poki gets no outside servers at all (offline leaderboards, no rooms)."""
    import shutil, zipfile
    assets = os.path.join(ROOT, 'portal', 'assets')
    if not os.path.isdir(assets):
        print('build: portal assets missing, skipping portal builds', file=sys.stderr)
        return
    for kind, sdk in PORTALS.items():
        h = html.replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>', '<script src="three.min.js"></script>')
        h = re.sub(r'<link rel="preconnect" href="https://fonts\.(googleapis|gstatic)\.com"[^>]*>\n?', '', h)
        h = re.sub(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com/[^"]*">', '<link rel="stylesheet" href="fonts/fonts.css">', h)
        h = h.replace('<title>Driftwing GP</title>', '<title>Driftwing GP</title>\n' + sdk + '\n<script>window.APEX_PORTAL = "%s";</script>' % kind, 1)
        h = h.replace('\n%s' % ADSENSE_TAG, '')
        h = h.replace('<script src="ads-config.js" onerror="window.APEX_ADSENSE = null"></script>', '<script>window.APEX_ADSENSE = null;</script>')
        h = re.sub(r'<p class="note" id="site-links">.*?</p>\n', '', h)
        # model credit (CC BY 4.0) stays, as plain text: portal builds may not link to outside sites
        h = re.sub(r'(<p class="note credit"[^>]*>)(.*?)(</p>)', lambda m: m.group(1) + re.sub(r'<a [^>]*>(.*?)</a>', r'\1', m.group(2)) + ' (sketchfab.com/Tyler_Dave, creativecommons.org/licenses/by/4.0)' + m.group(3), h, flags=re.S)
        if kind != 'crazygames':
            h = re.sub(r'    <p class="note" id="privacy-note".*?</p>\n', '', h, flags=re.S)   # the policy note is for the CrazyGames build
        if kind == 'poki':
            h = h.replace('<script src="firebase-config.js" onerror="window.APEX_FIREBASE_CONFIG = window.APEX_FIREBASE_CONFIG || null"></script>', '<script>window.APEX_FIREBASE_CONFIG = null;</script>')
        bad = [u for u in re.findall(r'(?:src|href)="(https?://[^"]+)"', h) if 'poki.com' not in u and 'crazygames.com' not in u]
        if kind == 'poki' and bad:
            raise SystemExit('build: Poki build still loads outside resources: %s' % bad)
        d = os.path.join(DIST, 'portal-' + kind)
        shutil.rmtree(d, ignore_errors=True)
        shutil.copytree(assets, d)
        with open(os.path.join(d, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(h)
        with open(os.path.join(d, 'driftwing-models.js'), 'w', encoding='utf-8') as f:
            f.write(models_js)
        if kind == 'crazygames':
            cfg = os.path.join(ROOT, 'firebase', 'public', 'firebase-config.js')
            if os.path.exists(cfg):
                c = open(cfg, encoding='utf-8').read()
                c = re.sub(r',\s*measurementId: "[^"]*"', '', c)   # no Google Analytics inside the portal
                open(os.path.join(d, 'firebase-config.js'), 'w', encoding='utf-8').write(c)
        z = os.path.join(DIST, 'driftwing-gp-%s.zip' % kind)
        with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
            for root, _, files in os.walk(d):
                for fn in files:
                    full = os.path.join(root, fn)
                    zf.write(full, os.path.relpath(full, d))


if __name__ == '__main__':
    main()
