import os
import json
from datetime import datetime
from pypdf import PdfReader

PDF_DIR = "pdfs"
OUT_FILE = "mevzuat-index.json"

def build_index():
    os.makedirs(PDF_DIR, exist_ok=True)
    docs = []

    for filename in sorted(os.listdir(PDF_DIR)):
        if not filename.lower().endswith(".pdf"):
            continue

        filepath = os.path.join(PDF_DIR, filename)
        try:
            reader = PdfReader(filepath)
            pages = []
            for i, page in enumerate(reader.pages, start=1):
                text = (page.extract_text() or "").strip()
                # Fazla boşluk ve satır sonlarını temizle
                text = " ".join(text.split())
                if text:
                    pages.append({"page": i, "text": text})

            docs.append({
                "file": filename,
                "pagesCount": len(reader.pages),
                "pages": pages
            })
            print(f"İndekslendi: {filename} ({len(pages)} dolu sayfa)")
        except Exception as e:
            print(f"Hata ({filename}): {e}")

    payload = {
        "updatedAt": datetime.now().strftime("%d.%m.%Y %H:%M"),
        "documentsCount": len(docs),
        "documents": docs
    }

    with open(OUT_FILE, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    print(f"Tamamlandı -> {OUT_FILE} ({len(docs)} PDF)")

if __name__ == "__main__":
    build_index()
