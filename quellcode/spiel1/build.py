import pathlib
src = pathlib.Path(__file__).parent / 'src'
css = (src / 'style.css').read_text()
order = ['online.js', 'core.js', 'gl.js', 'game.js', 'welt3d.js', 'karte3d.js'] + [f'st/{n}.js' for n in ['sprengen', 'bagger', 'skw', 'band', 'werkstatt', 'labor', 'leitstand', 'verladung']] + ['main.js']
js = '\n'.join((src / f).read_text() for f in order if (src / f).exists())
html = f'''<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
<meta name="theme-color" content="#06223f">
<title>Steh auf Kalk · Deine erste Schicht (Nachbau)</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Jersey+15&family=Press+Start+2P&display=swap" rel="stylesheet">
<style>{css}</style>
</head>
<body>
<div class="lade"><i></i></div>
<canvas id="cv"></canvas>
<script src="../config.js?v=1796930750"></script>
<script>
{js}
</script>
</body>
</html>
'''
out = pathlib.Path(__file__).parent.parent.parent / 'spiel1' / 'index.html'
out.write_text(html)
print(out, len(html))
