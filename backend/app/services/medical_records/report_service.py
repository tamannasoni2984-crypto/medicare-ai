
import json
import uuid
from pathlib import Path
from datetime import datetime, timezone

from pypdf import PdfReader
from ai.rag.generator import generate_answer

PROJECT_ROOT = Path(__file__).resolve().parents[4]

STORAGE_DIR = PROJECT_ROOT / "backend" / "storage" / "medical_reports"
PDF_DIR = STORAGE_DIR / "pdfs"
RECORDS_FILE = STORAGE_DIR / "records.json"

PDF_DIR.mkdir(parents=True, exist_ok=True)

if not RECORDS_FILE.exists():
    RECORDS_FILE.write_text("[]", encoding="utf-8")


def read_records():
    return json.loads(RECORDS_FILE.read_text(encoding="utf-8"))


def save_records(records):
    RECORDS_FILE.write_text(
        json.dumps(records, indent=4),
        encoding="utf-8"
    )


def extract_pdf_text(pdf_path: Path) -> str:
    reader = PdfReader(str(pdf_path))

    if reader.is_encrypted:
        raise ValueError("Password-protected PDFs are not supported.")

    text = "\n".join(
        page.extract_text() or ""
        for page in reader.pages
    )

    if not text.strip():
        raise ValueError(
            "No readable text found. Scanned PDFs are not supported yet."
        )

    return text[:30000]


def summarize_report(report_text: str) -> str:
    prompt = f"""
You are a medical report education assistant.

Explain this report in simple language.

Include:
1. A short overall summary.
2. Explanation of important medical terms.
3. Values outside the reference ranges printed in the report.
4. What the reported values generally mean.

Rules:
- Only use information present in the report.
- Never invent values or reference ranges.
- Do not diagnose diseases.
- Do not prescribe medicines.
- Recommend discussing results with a qualified doctor.
- Clearly state that this is educational information only.

MEDICAL REPORT:
{report_text}
"""

    return generate_answer(prompt)


def process_uploaded_report(
    patient_id: str,
    owner_user_id: int,
    filename: str,
    pdf_bytes: bytes
):
    report_id = str(uuid.uuid4())
    safe_filename = Path(filename).name
    pdf_filename = f"{report_id}.pdf"
    pdf_path = PDF_DIR / pdf_filename

    pdf_path.write_bytes(pdf_bytes)

    try:
        report_text = extract_pdf_text(pdf_path)
        summary = summarize_report(report_text)

        record = {
            "id": report_id,
            "patient_id": patient_id,
            "owner_user_id": owner_user_id,
            "filename": safe_filename,
            "pdf_filename": pdf_filename,
            "summary": summary,
            "uploaded_at": datetime.now(timezone.utc).isoformat()
        }

        records = read_records()
        records.append(record)
        save_records(records)

        return record

    except Exception:
        if pdf_path.exists():
            pdf_path.unlink()
        raise


def get_patient_reports(
    patient_id: str,
    owner_user_id: int,
    user_role: str = "patient"
):
    records = read_records()

    if user_role == "admin":
        return [
            record for record in records
            if record.get("patient_id") == patient_id
        ]

    return [
        record for record in records
        if record.get("patient_id") == patient_id
        and record.get("owner_user_id") == owner_user_id
    ]


def delete_patient_report(
    report_id: str,
    owner_user_id: int,
    user_role: str = "patient"
):
    records = read_records()

    if user_role == "admin":
        report = next(
            (item for item in records if item.get("id") == report_id),
            None
        )
    else:
        report = next(
            (
                item for item in records
                if item.get("id") == report_id
                and item.get("owner_user_id") == owner_user_id
            ),
            None
        )

    if report is None:
        return False

    # Remove the PDF associated with this report
    pdf_filename = Path(report["pdf_filename"]).name
    pdf_path = PDF_DIR / pdf_filename

    if pdf_path.exists():
        pdf_path.unlink()

    # Remove the report metadata
    records = [
        item for item in records
        if item.get("id") != report_id
    ]

    save_records(records)

    return True
