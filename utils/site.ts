const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "http://127.0.0.1:8000";

export const SITE_URL = rawSiteUrl.replace(/\/+$/, "");
export const SITE_NAME = "SIMS Raipur";
