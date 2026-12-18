export type Role = "CollectionHub" | "Volunteer" | "ShelterCoordinator";

export interface Hub {
  hubId: string;
  name: string;
  city: string;
  lat: number | string;
  lng: number | string;
  openUntil: string;
  contact: string;
}

export interface Bundle {
  bundleId: string;
  hubId: string;
  itemType: "blanket" | "jacket";
  qtyTotal: number;
  qtyAvailable: number;
  status: "AVAILABLE" | "CLAIMED" | "IN_TRANSIT" | "DELIVERED";
  version: number;
  updatedAt: string;
}

export interface Shelter {
  shelterId: string;
  name: string;
  city: string;
  lat: number | string;
  lng: number | string;
  neededQty: number;
  inTransitQty: number;
  deliveredQty: number;
  urgency: "NORMAL" | "SURGE" | "FULFILLED";
  updatedAt: string;
}

export interface BoardResponse {
  city: string;
  updatedAt?: string;
  hubs: Hub[];
  bundles: Bundle[];
  shelters: Shelter[];
}

export interface ParsedIntakeItem {
  itemType: "blanket" | "jacket";
  qty: number;
}

export interface IntakeParseResponse {
  engine: string;
  rawText: string;
  items: ParsedIntakeItem[];
  urgency: "NORMAL" | "SURGE";
}

export interface CreateBundleRequest {
  hubId: string;
  city: string;
  itemType: "blanket" | "jacket";
  qtyTotal: number;
}

export interface ClaimRequest {
  volunteerId: string;
  hubId: string;
  bundleId: string;
  shelterId: string;
  qty: number;
  expectedVersion: number;
  clientRequestToken: string;
}

export interface ClaimSuccessResponse {
  claimId: string;
  status: "CLAIMED" | "PICKED_UP" | "DELIVERED";
  bundleId: string;
  qty: number;
  leaseExpiresAt: number;
  remainingAvailable: number;
}

export interface AlternateBundle {
  bundleId: string;
  hubId: string;
  qtyAvailable: number;
  status: string;
  version: number;
}

export interface ClaimConflictResponse {
  error: string;
  message: string;
  alternateBundle?: AlternateBundle;
}

export interface UpdateClaimStatusResponse {
  claimId: string;
  status: "PICKED_UP" | "DELIVERED";
  shelterId: string;
  updatedAt: string;
}

export interface UpdateShelterUrgencyResponse {
  shelterId: string;
  urgency: "NORMAL" | "SURGE" | "FULFILLED";
  neededQty: number;
  rerouteTriggered: boolean;
  updatedAt: string;
}

export interface ApiErrorResponse {
  error: string;
  message?: string;
}
