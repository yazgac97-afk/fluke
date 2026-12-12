import pathlib, sys
src = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2])
css = (src/'style.css').read_text(encoding='utf-8')
js = '\n'.join((src/f).read_text(encoding='utf-8') for f in ['data1.js','data2.js','data3.js','data4.js','i18n.js','app.js'])
assert '</script' not in js
html = f'''<!DOCTYPE html>
<html lang="tr" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark light">
<title>Fluke Atlas — HTML prototipi</title>
<style>
{css}
</style>
</head>
<body>
<noscript>Fluke Atlas JavaScript gerektirir. / Fluke Atlas requires JavaScript.</noscript>
<div id="app"></div>
<script>
{js}
</script>
</body>
</html>
'''
out.write_text(html, encoding='utf-8')
print(out, len(html))
