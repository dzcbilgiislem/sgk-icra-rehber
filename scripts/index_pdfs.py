import os
import json
from datetime import datetime
from pypdf import PdfReader

PDF_DIRS = ["pdfs", "Notlar"]
OUT_FILE = "mevzuat-index.json"

def build_index():
    docs = []

    for pdf_dir in PDF_DIRS:
        os.makedirs(pdf_dir, exist_ok=True)

        for filename in sorted(os.listdir(pdf_dir)):
            if not filename.lower().endswith(".pdf"):
                continue

            filepath = os.path.join(pdf_dir, filename)
            try:
                reader = PdfReader(filepath)
                pages = []
                for i, page in enumerate(reader.pages, start=1):
                    text = (page.extract_text() or "").strip()
                    text = " ".join(text.split())
                    if text:
                        pages.append({"page": i, "text": text})

                docs.append({
                    "file": f"{pdf_dir}/{filename}",
                    "pagesCount": len(reader.pages),
                    "pages": pages
                })
                print(f"İndekslendi: {pdf_dir}/{filename} ({len(pages)} dolu sayfa)")
            except Exception as e:
                print(f"Hata ({pdf_dir}/{filename}): {e}")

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
