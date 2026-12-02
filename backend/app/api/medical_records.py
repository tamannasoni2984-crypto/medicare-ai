
from fastapi import (
    APIRouter,
    UploadFile,
    File,
    Form,
    HTTPException,
    Depends
)

from app.api.auth import get_current_user

from app.services.medical_records.report_service import (
    process_uploaded_report,
    get_patient_reports,
    delete_patient_report
)

router = APIRouter(
    prefix="/medical-records",
    tags=["Medical Records"]
)

MAX_FILE_SIZE = 10 * 1024 * 1024


@router.post("/upload")
async def upload_medical_report(
    patient_id: str = Form(...),
    file: UploadFile = File(...),
    current_user=Depends(get_current_user)
):
    if not patient_id.strip() or len(patient_id) > 100:
        raise HTTPException(
            status_code=400,
            detail="A valid patient ID is required."
        )

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed."
        )

    pdf_bytes = await file.read(MAX_FILE_SIZE + 1)
    await file.close()

    if len(pdf_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="PDF must be 10 MB or smaller."
        )

    if not pdf_bytes.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a valid PDF."
        )

    try:
        record = process_uploaded_report(
            patient_id=patient_id.strip(),
            owner_user_id=current_user.id,
            filename=file.filename,
            pdf_bytes=pdf_bytes
        )

        return {
            "message": "Medical report uploaded successfully.",
            "record": record
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        print(f"Medical report processing error: {error}")
        raise HTTPException(
            status_code=500,
            detail="Unable to process this medical report."
        )


@router.get("/{patient_id}")
def view_patient_reports(
    patient_id: str,
    current_user=Depends(get_current_user)
):
    if not patient_id.strip() or len(patient_id) > 100:
        raise HTTPException(
            status_code=400,
            detail="A valid patient ID is required."
        )

    reports = get_patient_reports(
        patient_id,
        current_user.id,
        user_role=current_user.role
    )

    return {
        "patient_id": patient_id,
        "total_reports": len(reports),
        "reports": reports
    }


@router.delete("/{report_id}")
def delete_medical_report(
    report_id: str,
    current_user=Depends(get_current_user)
):
    deleted = delete_patient_report(
        report_id=report_id,
        owner_user_id=current_user.id,
        user_role=current_user.role
    )

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Report not found or you do not have permission to delete it."
        )

    return {
        "message": "Medical report deleted successfully.",
        "report_id": report_id
    }
