"""Make dist/Astro Library.html: one file with the CSS, script and catalogue inlined."""
import pathlib
root = pathlib.Path(__file__).parent
html = (root / "index.html").read_text(encoding="utf-8")
css = (root / "style.css").read_text(encoding="utf-8")
js = (root / "app.js").read_text(encoding="utf-8")
data = (root / "data/objects.json").read_text(encoding="utf-8").replace("</", "<\\/")
html = html.replace('<link rel="stylesheet" href="style.css">', f"<style>\n{css}</style>")
html = html.replace('<script src="app.js"></script>', f"<script>window.OBJECTS={data};</script>\n<script>\n{js}</script>")
out = root / "dist" / "Astro Library.html"
out.parent.mkdir(exist_ok=True)
out.write_text(html, encoding="utf-8")
print(out, out.stat().st_size)
