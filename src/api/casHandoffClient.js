import axios from "axios";
import { API_BASE } from "./apiBase";

const BASE = API_BASE;

/**
 * Browser → Attendance backend only. Never talks to CAS with app-client secrets.
 * @param {string} code one-time handoff code
 */
export async function redeemCasHandoff(code) {
  const { data } = await axios.post(`${BASE}/auth/cas/handoff/redeem`, { code });
  return data;
}
