"""Export API Routes - CSV and JSON export of calculation results"""

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Any, Dict, List, Optional
import csv
import json
import io

router = APIRouter()


class ExportRequest(BaseModel):
    data: Dict[str, Any]
    filename: str = "biochem_results"
    format: str = "json"  # "json" or "csv"
    title: Optional[str] = None


def flatten_dict(d: dict, parent_key: str = "", sep: str = ".") -> dict:
    items = {}
    for k, v in d.items():
        new_key = f"{parent_key}{sep}{k}" if parent_key else k
        if isinstance(v, dict):
            items.update(flatten_dict(v, new_key, sep=sep))
        elif isinstance(v, list) and len(v) > 0 and not isinstance(v[0], (dict, list)):
            items[new_key] = str(v[:10]) + ("..." if len(v) > 10 else "")
        else:
            items[new_key] = v
    return items


@router.post("/json")
async def export_json(request: ExportRequest):
    """Export calculation results as JSON."""
    export_data = {
        "title": request.title or request.filename,
        "exported_by": "Biochemistry Calculator Platform",
        "data": request.data,
    }
    content = json.dumps(export_data, indent=2, default=str)
    return StreamingResponse(
        io.StringIO(content),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="{request.filename}.json"'},
    )


@router.post("/csv")
async def export_csv(request: ExportRequest):
    """Export calculation results as CSV (flattened)."""
    flat = flatten_dict(request.data)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Parameter", "Value"])
    for k, v in flat.items():
        writer.writerow([k, v])
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{request.filename}.csv"'},
    )
