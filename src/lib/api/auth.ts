import type { SessionProfile } from "../../types/auth";
import { ApiError, apiClient } from "./client";

export function login(input: { identifier: string; password: string }) {
  return apiClient<SessionProfile>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getSession(options: RequestInit = {}, origin = "") {
  return apiClient<SessionProfile>("/auth/me", options, origin);
}

// A successful POST only proves the credentials were accepted. The next request
// proves the browser can use the cookie before navigating to a protected page.
export async function loginWithSession(input: { identifier: string; password: string }) {
  const authenticated = await login(input);
  try {
    const session = await getSession();
    if (session.user.id === authenticated.user.id) return session;
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 401)) throw error;
  }
  throw new ApiError(401, "LOGIN_SESSION_UNAVAILABLE", "The new session could not be used");
}

export function logout() {
  return apiClient<void>("/auth/logout", { method: "POST" });
}

export function authErrorMessage(error: unknown, action: "login" | "session" | "logout" | "activation"): string {
  if (error instanceof ApiError) {
    if (error.code === "LOGIN_SESSION_UNAVAILABLE") {
      return "Identifiants acceptés, mais la session ne peut pas être utilisée. Vérifiez que votre navigateur autorise les cookies pour cette adresse, puis reconnectez-vous.";
    }
    if (error.code === "PASSWORD_CHANGE_REQUIRED") return "Vous devez définir un mot de passe personnel pour continuer.";
    if (action === "activation") {
      if (error.code === "TEMPORARY_PASSWORD_REUSED") return "Choisissez un mot de passe différent du secret temporaire.";
      if (error.code === "SESSION_REVOKED") return "Cette session d’activation a été révoquée. Reconnectez-vous ou demandez un nouveau secret à votre administrateur.";
      if (error.code === "SESSION_REQUIRED") return "La session d’activation est introuvable. Revenez à la connexion ou demandez un nouveau secret si le vôtre a déjà servi.";
      if (error.status === 401) return "La session de remplacement a expiré ou n’est plus valide. Demandez un nouveau secret à votre administrateur.";
      if (error.status >= 500) return "Le service d’activation est temporairement indisponible. Réessayez dans un instant.";
    }
    switch (error.status) {
      case 400: return "Vérifiez les informations saisies.";
      case 401: return action === "login"
        ? "Identifiant ou mot de passe incorrect. Si vous utilisez un secret temporaire, il peut être expiré ou déjà utilisé."
        : "Votre session a expiré.";
      case 403: return error.code === "CSRF_REJECTED" ? "Requête refusée. Rechargez la page et réessayez." : "Accès refusé.";
      case 429: return "Trop de tentatives. Réessayez dans quelques instants.";
      case 500:
      case 502:
      case 503:
      case 504: return "Le service de connexion est temporairement indisponible.";
    }
  }
  if (action === "activation") return "Impossible de joindre le service d’activation. Réessayez.";
  return action === "logout" ? "La déconnexion a échoué. Réessayez." :
    "Impossible de joindre le service de connexion. Réessayez.";
}


export function replaceTemporaryPassword(password: string) {
  return apiClient<SessionProfile>("/auth/password/temporary", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
}


export function changeCurrentPassword(currentPassword: string, password: string) {
  return apiClient<SessionProfile>("/auth/password/change", {
    method: "POST",
    body: JSON.stringify({ currentPassword, password }),
  });
}


export function requestAccountEmail(email: string, password: string) {
  return apiClient<{ challengeId: string; expiresIn: number }>("/auth/email/request", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function confirmAccountEmail(email: string, challengeId: string, code: string) {
  return apiClient<SessionProfile>("/auth/email/confirm", {
    method: "POST",
    body: JSON.stringify({ email, challengeId, code }),
  });
}
