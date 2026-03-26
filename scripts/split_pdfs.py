#!/usr/bin/env python3
"""
Split large PDFs into parts of at most MAX_SIZE_MB each.
Single-page parts that are still too large are compressed via image re-rendering.
Original files are deleted after a successful split.

Walks all class6-class12 subject folders under docs/schools.

Usage:
    pip install pypdf pymupdf
    python split_pdfs.py
"""

import os
import sys
import math
import tempfile
from pathlib import Path

try:
    from pypdf import PdfReader, PdfWriter
except ImportError:
    print("pypdf not found. Run:  pip install pypdf")
    sys.exit(1)

try:
    import fitz  # PyMuPDF
    HAVE_FITZ = True
except ImportError:
    HAVE_FITZ = False
    print("PyMuPDF not found — single-page compression disabled. Run:  pip install pymupdf")

# ── Configuration ────────────────────────────────────────────────────────────
DOCS_ROOT    = Path(r"C:\Users\arjun\OneDrive\Desktop\openschools-utils\docs\schools")
MAX_SIZE_MB  = 3.0   # each output part must be <= this
THRESHOLD_MB = 6.0   # only process files larger than this
# ─────────────────────────────────────────────────────────────────────────────


def _measure_writer(writer: PdfWriter) -> float:
    """Write PdfWriter to a temp file and return size in MB."""
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        tmp_path = tmp.name
    try:
        writer.write(tmp_path)
        return os.path.getsize(tmp_path) / (1024 * 1024)
    finally:
        os.unlink(tmp_path)


def compress_pdf(input_path: Path, output_path: Path, target_mb: float) -> float:
    """
    Re-render every page as a JPEG image at decreasing DPI until the file
    fits within target_mb. Returns the final size in MB.
    Always writes to a temp file first, then replaces output_path.
    """
    if not HAVE_FITZ:
        return input_path.stat().st_size / (1024 * 1024)

    for dpi, quality in [(150, 82), (120, 78), (96, 72), (72, 65)]:
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
            tmp_path = Path(tmp.name)

        try:
            doc = fitz.open(str(input_path))
            out_doc = fitz.open()

            for page in doc:
                pix = page.get_pixmap(dpi=dpi, alpha=False)
                img_bytes = pix.tobytes("jpeg", jpg_quality=quality)
                img_page = out_doc.new_page(width=page.rect.width, height=page.rect.height)
                img_page.insert_image(img_page.rect, stream=img_bytes)

            doc.close()
            out_doc.save(str(tmp_path), garbage=4, deflate=True)
            out_doc.close()

            result_mb = tmp_path.stat().st_size / (1024 * 1024)

            if result_mb <= target_mb:
                # Replace output with compressed version
                if output_path.exists():
                    output_path.unlink()
                tmp_path.rename(output_path)
                return result_mb

            print(f"      {dpi} DPI / q{quality} -> {result_mb:.2f} MB, trying lower...")
        finally:
            if tmp_path.exists():
                tmp_path.unlink()

    # If nothing worked, keep the last attempt
    return output_path.stat().st_size / (1024 * 1024)


def split_pdf(input_path: Path) -> bool:
    """
    Split one PDF into MAX_SIZE_MB chunks.
    Single-page parts that are still oversized are compressed.
    The original is deleted on success.
    Returns True if the file was processed.
    """
    file_size_mb = input_path.stat().st_size / (1024 * 1024)
    if file_size_mb <= THRESHOLD_MB:
        return False

    print(f"\n  Splitting: {input_path.name}  ({file_size_mb:.1f} MB)")

    reader      = PdfReader(str(input_path))
    total_pages = len(reader.pages)

    if total_pages == 0:
        print("    No pages found - skipping.")
        return False

    avg_mb_per_page     = file_size_mb / total_pages
    initial_pages_chunk = max(1, int(MAX_SIZE_MB / avg_mb_per_page))

    stem   = input_path.stem
    parent = input_path.parent

    part_num   = 1
    start_page = 0
    created    = []

    while start_page < total_pages:
        end_page = min(start_page + initial_pages_chunk, total_pages)

        # Shrink window until the chunk fits (or we are down to 1 page)
        while True:
            writer = PdfWriter()
            for i in range(start_page, end_page):
                writer.add_page(reader.pages[i])

            chunk_mb = _measure_writer(writer)

            if chunk_mb <= MAX_SIZE_MB or (end_page - start_page) == 1:
                break

            new_count = max(1, math.floor((end_page - start_page) * MAX_SIZE_MB / chunk_mb))
            end_page  = start_page + new_count

        output_path = parent / f"{stem}_part{part_num}.pdf"
        with open(output_path, "wb") as f:
            writer.write(f)

        saved_mb = output_path.stat().st_size / (1024 * 1024)

        # Single-page part still too big -> compress it
        if saved_mb > MAX_SIZE_MB and (end_page - start_page) == 1:
            print(f"    part {part_num:>3}: page {start_page + 1}  {saved_mb:.2f} MB (single page, compressing...)")
            compressed_mb = compress_pdf(output_path, output_path, MAX_SIZE_MB)
            print(f"      compressed -> {compressed_mb:.2f} MB")
            saved_mb = compressed_mb
        else:
            print(f"    part {part_num:>3}: pages {start_page + 1:>4}-{end_page:<4}  {saved_mb:.2f} MB  ->  {output_path.name}")

        created.append(output_path)
        part_num   += 1
        start_page  = end_page

    parts_created = part_num - 1
    print(f"    Done - {parts_created} part(s) created.")

    # Delete original now that parts are written
    input_path.unlink()
    print(f"    Deleted original.")

    return True


def compress_existing_oversized(root: Path):
    """
    Find any existing _partN.pdf files still larger than MAX_SIZE_MB
    (left over from a previous split run) and compress them.
    """
    if not HAVE_FITZ:
        return

    oversized = [
        p for p in sorted(root.rglob("*.pdf"))
        if "_part" in p.stem
        and p.stem.rsplit("_part", 1)[-1].isdigit()
        and p.stat().st_size / (1024 * 1024) > MAX_SIZE_MB
    ]

    if not oversized:
        return

    print(f"\nFound {len(oversized)} existing part file(s) still > {MAX_SIZE_MB} MB - compressing:")
    for p in oversized:
        mb = p.stat().st_size / (1024 * 1024)
        print(f"\n  {p.name}  ({mb:.1f} MB)")
        result_mb = compress_pdf(p, p, MAX_SIZE_MB)
        print(f"  -> {result_mb:.2f} MB")


def main():
    if not DOCS_ROOT.exists():
        print(f"ERROR: DOCS_ROOT not found:\n  {DOCS_ROOT}")
        sys.exit(1)

    # Collect PDFs to split (skip files that are already named *_partN.pdf)
    candidates = [
        p for p in sorted(DOCS_ROOT.rglob("*.pdf"))
        if p.stat().st_size / (1024 * 1024) > THRESHOLD_MB
        and not (p.stem.rsplit("_part", 1)[-1].isdigit() and "_part" in p.stem)
    ]

    if candidates:
        print(f"Found {len(candidates)} PDF(s) to split:\n")
        for p in candidates:
            mb = p.stat().st_size / (1024 * 1024)
            print(f"  {p.relative_to(DOCS_ROOT)}  ({mb:.1f} MB)")

        print(f"\nMax output size  : {MAX_SIZE_MB} MB")
        print(f"Originals        : deleted after split")
        print(f"Compression      : {'enabled (PyMuPDF)' if HAVE_FITZ else 'disabled (install pymupdf)'}")
        print("\nStarting...\n")

        split_count = 0
        for pdf in candidates:
            if split_pdf(pdf):
                split_count += 1

        print(f"\nSplit {split_count} file(s).")
    else:
        print("No new PDFs larger than 6 MB found.")

    # Second pass: compress any oversized parts from previous runs
    compress_existing_oversized(DOCS_ROOT)

    print("\nAll done.")


if __name__ == "__main__":
    main()
