
import axios, { AxiosError } from "axios";
import {
  parseCookies,
  destroyCookie,
} from "nookies";

import { AuthTokenError } from "./errors/AuthTokenError";

function obterBaseURL() {
  return (
    process.env.NEXT_PUBLIC_API_URL ||
    (typeof window !== "undefined"
      ? "/api"
      : "http://localhost:3000")
  );
}

// Cliente exclusivo da área administrativa.
export function setupAPIClient(
  ctx?: Parameters<typeof parseCookies>[0]
) {
  const api = axios.create({
    baseURL: obterBaseURL(),
    withCredentials: true,
  });

  api.interceptors.request.use((config) => {
    const cookies = parseCookies(ctx);
    const token = cookies["@nextauth.token"];

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  });

  api.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      if (error.response?.status === 401) {
        if (typeof window !== "undefined") {
          destroyCookie(undefined, "@nextauth.token");
          window.location.href = "/";
        } else {
          return Promise.reject(new AuthTokenError());
        }
      }

      return Promise.reject(error);
    }
  );

  return api;
}

// Cliente exclusivo da área do professor.
export function setupProfessorAPIClient(
  ctx?: Parameters<typeof parseCookies>[0]
) {
  const professorApi = axios.create({
    baseURL: obterBaseURL(),
    withCredentials: true,
  });

  professorApi.interceptors.request.use((config) => {
    const cookies = parseCookies(ctx);
    const token = cookies["@gestaom.professor.token"];

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  });

  professorApi.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      if (
        error.response?.status === 401 &&
        typeof window !== "undefined" &&
        window.location.pathname !== "/professor/acesso"
      ) {
        window.location.href = "/professor/acesso";
      }

      return Promise.reject(error);
    }
  );

  return professorApi;
}

// Mantém o cliente administrativo padrão.
export const api = setupAPIClient();
