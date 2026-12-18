import type {
  ApiErrorResponse,
  BoardResponse,
  Bundle,
  ClaimConflictResponse,
  ClaimRequest,
  ClaimSuccessResponse,
  CreateBundleRequest,
  IntakeParseResponse,
  Role,
  UpdateClaimStatusResponse,
  UpdateShelterUrgencyResponse,
} from "./types";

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
  const text = await res.text();
  let data: T;
  try {
    data = (text ? JSON.parse(text) : {}) as T;
  } catch {
    data = { error: "INVALID_RESPONSE", message: text || `HTTP ${res.status}` } as T;
  }
  return { status: res.status, data };
}

export const api = {
  getBoard: (city = "Delhi") =>
    request<BoardResponse | ApiErrorResponse>(`/board?city=${encodeURIComponent(city)}`),

  parseIntake: (text: string, role: Role = "CollectionHub") =>
    request<IntakeParseResponse | ApiErrorResponse>("/intake/parse", {
      method: "POST",
      role,
      body: JSON.stringify({ text }),
    }),

  createBundle: (payload: CreateBundleRequest, role: Role = "CollectionHub") =>
    request<Bundle | ApiErrorResponse>("/bundles", {
      method: "POST",
      role,
      body: JSON.stringify(payload),
    }),

  createClaim: (payload: ClaimRequest) =>
    request<ClaimSuccessResponse | ClaimConflictResponse | ApiErrorResponse>("/claims", {
      method: "POST",
      role: "Volunteer",
      volunteerId: payload.volunteerId,
      body: JSON.stringify(payload),
    }),

  updateClaimStatus: (claimId: string, status: "PICKED_UP" | "DELIVERED", volunteerId: string) =>
    request<UpdateClaimStatusResponse | ApiErrorResponse>(`/claims/${encodeURIComponent(claimId)}/status`, {
      method: "PATCH",
      role: "Volunteer",
      volunteerId,
      body: JSON.stringify({ status }),
    }),

  updateShelterUrgency: (
    shelterId: string,
    urgency: "NORMAL" | "SURGE" | "FULFILLED",
    neededQtyDelta = 0
  ) =>
    request<UpdateShelterUrgencyResponse | ApiErrorResponse>(
      `/shelters/${encodeURIComponent(shelterId)}/urgency`,
      {
        method: "PATCH",
        role: "ShelterCoordinator",
        body: JSON.stringify({ urgency, neededQtyDelta }),
      }
    ),
};
