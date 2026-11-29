import axios from "axios";
import { parseCookies } from "nookies";

function obterBaseURL(): string {
  return (
    process.env.NEXT_PUBLIC_API_URL ||
    (typeof window !== "undefined" ? "/api" : "http://localhost:3000")
  );
}

export function setupAPIClient() {
  const { "@nextauth.token": token } = parseCookies();

  const api = axios.create({
    baseURL: obterBaseURL(),
    withCredentials: true,
  });

  if (token) {
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  }

  return api;
}

export const api = setupAPIClient();