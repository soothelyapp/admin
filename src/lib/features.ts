// Feature switches for the admin panel.
export const FEATURES = {
  // Admin push campaigns are not in the PRD (F1–F49). Off unless the client approves them as a
  // change request; turn on together with PUSH_CAMPAIGNS=on in the backend.
  pushCampaigns: false,
} as const;
