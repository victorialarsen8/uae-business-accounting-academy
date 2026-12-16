/** Public marketing page. The signed-in academy home is the dashboard. */
export const LANDING_PATH = "/";
export const DASHBOARD_PATH = "/dashboard";

export function isLandingPath(pathname: string): boolean {
  return pathname === LANDING_PATH;
}
