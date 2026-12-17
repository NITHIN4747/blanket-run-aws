from typing import Literal

from pydantic import BaseModel, Field


class IntakeParseRequest(BaseModel):
    text: str = Field(..., min_length=1)


class CreateBundleRequest(BaseModel):
    hubId: str = Field(..., min_length=1)
    city: str = Field(..., min_length=1)
    itemType: Literal["blanket", "jacket"]
    qtyTotal: int = Field(..., ge=1)


class CreateClaimRequest(BaseModel):
    volunteerId: str = Field(..., min_length=1)
    hubId: str = Field(..., min_length=1)
    bundleId: str = Field(..., min_length=1)
    shelterId: str = Field(..., min_length=1)
    qty: int = Field(..., ge=1)
    expectedVersion: int = Field(..., ge=1)
    clientRequestToken: str = Field(..., min_length=1)


class UpdateClaimStatusRequest(BaseModel):
    status: Literal["PICKED_UP", "DELIVERED"]


class UpdateShelterUrgencyRequest(BaseModel):
    urgency: Literal["NORMAL", "SURGE", "FULFILLED"]
    neededQtyDelta: int = 0
