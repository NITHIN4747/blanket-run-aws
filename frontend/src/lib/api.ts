import type { BoardResponse, ClaimRequest, Role } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4566";

async function request<T>(
  path: string,
  options: RequestInit & { role?: Role; volunteerId?: string } = {}
): Promise<{ status: number; data: T }> {
  const { role = "Volunteer", volunteerId = "vol-1", headers, ...rest } = options;
  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      "X-Role": role,
      "X-Volunteer-Id": volunteerId,
      ...headers,
    },
  });
  const data = (await res.json()) as T;
  return { status: res.status, data };
}

export const api = {
  getBoard: (city = "Delhi") => request<BoardResponse>(`/board?city=${encodeURIComponent(city)}`),

  parseIntake: (text: string, role: Role = "CollectionHub") =>
    request("/intake/parse", { method: "POST", role, body: JSON.stringify({ text }) }),

  createBundle: (
    payload: { hubId: string; city: string; itemType: "blanket" | "jacket"; qtyTotal: number },
    role: Role = "CollectionHub"
  ) => request("/bundles", { method: "POST", role, body: JSON.stringify(payload) }),

  createClaim: (payload: ClaimRequest) =>
    request("/claims", {
      method: "POST",
      role: "Volunteer",
      volunteerId: payload.volunteerId,
      body: JSON.stringify(payload),
    }),

  updateClaimStatus: (claimId: string, status: "PICKED_UP" | "DELIVERED", volunteerId: string) =>
    request(`/claims/${claimId}/status`, {
      method: "PATCH",
      role: "Volunteer",
      volunteerId,
      body: JSON.stringify({ status }),
    }),

  updateShelterUrgency: (shelterId: string, urgency: "NORMAL" | "SURGE" | "FULFILLED", neededQtyDelta = 0) =>
    request(`/shelters/${shelterId}/urgency`, {
      method: "PATCH",
      role: "ShelterCoordinator",
      body: JSON.stringify({ urgency, neededQtyDelta }),
    }),
};
