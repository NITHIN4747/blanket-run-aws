export type Role = "CollectionHub" | "Volunteer" | "ShelterCoordinator";

export interface Hub {
  hubId: string;
  name: string;
  city: string;
  lat: number;
  lng: number;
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
  lat: number;
  lng: number;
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

export interface ClaimRequest {
  volunteerId: string;
  hubId: string;
  bundleId: string;
  shelterId: string;
  qty: number;
  expectedVersion: number;
  clientRequestToken: string;
}
