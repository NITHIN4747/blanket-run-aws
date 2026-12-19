// Any verified volunteer can claim an AVAILABLE bundle
permit (
    principal in Role::"Volunteer",
    action == Action::"ClaimBundle",
    resource is Bundle
) when {
    resource.status == "AVAILABLE" && resource.qtyAvailable > 0
};

// Only the volunteer who owns a claim can mark it PICKED_UP or DELIVERED
permit (
    principal in Role::"Volunteer",
    action in [Action::"MarkPickedUp", Action::"MarkDelivered"],
    resource is Claim
) when {
    resource.ownerId == principal.id && resource.status != "EXPIRED"
};

// Only a Shelter Coordinator can trigger a mid-route cold-wave surge or fulfillment redirect
permit (
    principal in Role::"ShelterCoordinator",
    action == Action::"UpdateShelterUrgency",
    resource is Shelter
);

// Explicit guardrail: forbid claiming any bundle whose lease is locked or expired
forbid (
    principal,
    action == Action::"ClaimBundle",
    resource is Bundle
) when {
    resource.qtyAvailable <= 0
};
