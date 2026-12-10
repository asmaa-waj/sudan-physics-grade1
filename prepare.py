"""Converts textbook.pdf into clean Arabic text, one file per PDF page.
Run: python prepare.py FIRST LAST   (PDF page numbers), e.g. python prepare.py 41 45"""
import base64, io, pathlib, sys
from pypdf import PdfReader, PdfWriter
from anthropic import Anthropic

client = Anthropic()
out = pathlib.Path("pages"); out.mkdir(exist_ok=True)
pages = PdfReader("textbook.pdf").pages
first, last = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) == 3 else (1, len(pages))

for n in range(first, last + 1):
    file = out / f"{n:04}.txt"
    if file.exists():
        continue
    writer, buf = PdfWriter(), io.BytesIO()
    writer.add_page(pages[n - 1]); writer.write(buf)
    reply = client.messages.create(
        model="claude-sonnet-5-5", max_tokens=16000,
        messages=[{"role": "user", "content": [
            {"type": "document", "source": {"type": "base64", "media_type": "application/pdf",
             "data": base64.b64encode(buf.getvalue()).decode()}},
            {"type": "text", "text": "Transcribe this Arabic physics page. The PDF's embedded text "
             "uses a broken font encoding, so read from the page image. Write equations in LaTeX "
             "between $ signs. Briefly describe figures in Arabic. Mark unreadable parts [غير واضح]."}
        ]}])
    if reply.stop_reason == "max_tokens":
        raise SystemExit(f"Page {n} was cut off")
    file.write_text("".join(b.text for b in reply.content if b.type == "text"), encoding="utf-8")
    print("done", n)