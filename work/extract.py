import pymupdf, sys, os, glob, unicodedata, re
root = r"C:\Users\luzur\OneDrive - Universidad de Alcala\Documentos\UNIVERSIDAD\MUCAF\SEGUNDO AÑO\Renta Fija"
out = sys.argv[1]
for f in glob.glob(root + r"\**\*.pdf", recursive=True):
    d = pymupdf.open(f)
    t = "\n".join(f"\n=== PAGE {i+1} ===\n" + p.get_text() for i, p in enumerate(d))
    rel = os.path.relpath(f, root)
    rel = unicodedata.normalize("NFKD", rel).encode("ascii","ignore").decode()
    rel = re.sub(r"[^A-Za-z0-9._-]+", "_", rel)
    open(os.path.join(out, rel + ".txt"), "w", encoding="utf-8").write(t)
    print(rel, len(d), "pages", len(t), "chars")
