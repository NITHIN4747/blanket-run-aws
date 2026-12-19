from shared.authz import authorize


def test_cedar_allows_volunteer_to_claim_available_bundle():
    allowed = authorize(
        role="Volunteer",
        principal_id="vol-1",
        action="ClaimBundle",
        resource_type="Bundle",
        resource_id="bnd-101",
        resource_attrs={"status": "AVAILABLE", "qtyAvailable": 5},
    )
    assert allowed is True


def test_cedar_forbids_claim_when_qty_available_is_zero():
    allowed = authorize(
        role="Volunteer",
        principal_id="vol-1",
        action="ClaimBundle",
        resource_type="Bundle",
        resource_id="bnd-101",
        resource_attrs={"status": "AVAILABLE", "qtyAvailable": 0},
    )
    assert allowed is False


def test_cedar_denies_non_volunteer_claim_bundle():
    allowed = authorize(
        role="CollectionHub",
        principal_id="hub-1",
        action="ClaimBundle",
        resource_type="Bundle",
        resource_id="bnd-101",
        resource_attrs={"status": "AVAILABLE", "qtyAvailable": 5},
    )
    assert allowed is False


def test_cedar_mark_picked_up_requires_owner_and_non_expired():
    assert (
        authorize(
            role="Volunteer",
            principal_id="vol-1",
            action="MarkPickedUp",
            resource_type="Claim",
            resource_id="clm-001",
            resource_attrs={"ownerId": "vol-1", "status": "CLAIMED"},
        )
        is True
    )
    assert (
        authorize(
            role="Volunteer",
            principal_id="vol-2",
            action="MarkPickedUp",
            resource_type="Claim",
            resource_id="clm-001",
            resource_attrs={"ownerId": "vol-1", "status": "CLAIMED"},
        )
        is False
    )
    assert (
        authorize(
            role="Volunteer",
            principal_id="vol-1",
            action="MarkPickedUp",
            resource_type="Claim",
            resource_id="clm-001",
            resource_attrs={"ownerId": "vol-1", "status": "EXPIRED"},
        )
        is False
    )


def test_cedar_update_shelter_urgency_requires_coordinator():
    assert (
        authorize(
            role="ShelterCoordinator",
            principal_id="coord-1",
            action="UpdateShelterUrgency",
            resource_type="Shelter",
            resource_id="shl-koyambedu",
        )
        is True
    )
    assert (
        authorize(
            role="Volunteer",
            principal_id="vol-1",
            action="UpdateShelterUrgency",
            resource_type="Shelter",
            resource_id="shl-koyambedu",
        )
        is False
    )
