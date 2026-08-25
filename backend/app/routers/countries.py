# ============================================================
# Countries router — powers the world-country filter dropdown.
# ============================================================
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.database import get_db
from app.models import Country
from app.schemas import CountryOut

router = APIRouter()


@router.get("", response_model=list[CountryOut])
def list_countries(db: Session = Depends(get_db)):
    """Returns the full list of countries, alphabetically sorted."""
    countries = db.execute(select(Country).order_by(Country.name)).scalars().all()
    return countries
