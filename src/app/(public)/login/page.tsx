"use client";

import {
  ArrowLeft,
  Building2,
  Mail,
} from "lucide-react";
import Link from "next/link";
import PasswordInput from "@/components/ui/forms/PasswordInput";
import {
  FormEvent,
  useRef,
  useState,
} from "react";

import { routes } from "@/config/routes";
import { ApiError } from "@/lib/api/client";
import { authErrorMessage, loginWithSession } from "@/lib/api/auth";
import { postLoginPath } from "@/lib/auth/workspaces";

const recipeOrigin = process.env.NEXT_PUBLIC_IKBS_UNIFIED_RECIPE === "1" ? process.env.NEXT_PUBLIC_APP_URL : undefined;

export default function LoginPage() {
  const [identifier, setIdentifier] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [error, setError] =
    useState("");

  const [loading, setLoading] = useState(false);
  const pending = useRef(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending.current) return;
    if (recipeOrigin && window.location.origin !== recipeOrigin) {
      setError("Ouvrez la connexion depuis " + recipeOrigin + " puis réessayez.");
      return;
    }
    pending.current = true;
    setError("");
    setLoading(true);
    try {
      const profile = await loginWithSession({ identifier, password });
      setPassword("");
      const redirect = new URLSearchParams(window.location.search).get("redirect");
      window.location.replace(postLoginPath(profile, redirect));
    } catch (error) {
      const message = authErrorMessage(error, "login");
      const unavailable = error instanceof ApiError ? error.status >= 500 : error instanceof TypeError;
      setError(recipeOrigin && unavailable
        ? message + " Vérifiez que le backend de recette est démarré avec npm run dev:recipe sur le port 18420."
        : message);
      pending.current = false;
      setLoading(false);
    }
  };

  return (
    <section
      className="
        min-h-[calc(100vh-64px)]
        bg-background
      "
    >
      <div
        className="
          mx-auto
          flex
          min-h-[calc(100vh-64px)]
          max-w-7xl
          items-center
          px-4
          py-10
          sm:px-6
          lg:px-8
        "
      >
        <div className="mx-auto w-full max-w-md">

          {/* ========================= */}
          {/* RETOUR */}
          {/* ========================= */}

          <Link
            href={routes.home}
            className="
              mb-6
              inline-flex
              items-center
              gap-2
              text-sm
              font-medium
              text-ikbs-muted
              transition
              hover:text-ikbs-primary
            "
          >
            <ArrowLeft
              size={16}
              aria-hidden="true"
            />

            <span>
              Retour à l&apos;accueil
            </span>
          </Link>

          {/* ========================= */}
          {/* CARTE LOGIN */}
          {/* ========================= */}

          <div
            className="
              rounded-2xl
              border
              border-ikbs-border
              bg-ikbs-card
              p-6
              shadow-sm
              sm:p-8
            "
          >
            {/* ========================= */}
            {/* HEADER */}
            {/* ========================= */}

            <div className="text-center">
              <div
                className="
                  mx-auto
                  flex
                  h-14
                  w-14
                  items-center
                  justify-center
                  rounded-2xl
                  bg-ikbs-primary/10
                  text-ikbs-primary
                "
              >
                <Building2
                  size={26}
                  aria-hidden="true"
                />
              </div>

              <h1
                className="
                  mt-5
                  text-2xl
                  font-bold
                  text-foreground
                "
              >
                Connexion
              </h1>

              <p
                className="
                  mt-2
                  text-sm
                  leading-6
                  text-ikbs-muted
                "
              >
                Connectez-vous pour accéder
                à votre espace organisation.
              </p>
            </div>

            {/* ========================= */}
            {/* FORMULAIRE */}
            {/* ========================= */}

            <form
              method="post"
              onSubmit={handleSubmit}
              className="mt-8 space-y-5"
            >
              {/* EMAIL */}

              <div>
                <label
                  htmlFor="identifier"
                  className="
                    mb-2
                    block
                    text-sm
                    font-medium
                    text-foreground
                  "
                >
                  Email ou nom d’utilisateur
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    aria-hidden="true"
                    className="
                      pointer-events-none
                      absolute
                      left-3
                      top-1/2
                      -translate-y-1/2
                      text-ikbs-muted
                    "
                  />

                  <input
                    id="identifier"
                    name="identifier"
                    type="text"
                    autoComplete="username"
                    maxLength={254}
                    placeholder="Email ou nom d’utilisateur"
                    value={identifier}
                    onChange={(event) =>
                      setIdentifier(
                        event.target.value,
                      )
                    }
                    disabled={loading}
                    required
                    className="
                      h-11
                      w-full
                      rounded-xl
                      border
                      border-ikbs-border
                      bg-background
                      pl-10
                      pr-4
                      text-sm
                      text-foreground
                      outline-none
                      transition
                      placeholder:text-ikbs-muted

                      focus:border-ikbs-primary
                      focus:ring-2
                      focus:ring-ikbs-primary/20

                      disabled:cursor-not-allowed
                      disabled:opacity-60
                    "
                  />
                </div>
              </div>

              {/* PASSWORD */}

              <div>
                <div
                    className="
                    mb-2
                    flex
                    items-center
                    justify-between
                    gap-4
                    "
                >
                    <label
                    htmlFor="password"
                    className="
                        text-sm
                        font-medium
                        text-foreground
                    "
                    >
                    Mot de passe
                    </label>

                    <Link
                    href="/mot-de-passe-oublie"
                    className="
                        text-xs
                        font-medium
                        text-ikbs-primary
                        transition
                        hover:underline
                    "
                    >
                    Mot de passe oublié ?
                    </Link>
                </div>

                <PasswordInput id="password" name="password" autoComplete="current-password"
                  placeholder="Votre mot de passe" value={password} onChange={event => setPassword(event.target.value)}
                  disabled={loading} required className="h-11 w-full rounded-xl border border-ikbs-border bg-background pl-3 text-sm text-foreground" />
                </div>

              {/* ========================= */}
              {/* ERREUR */}
              {/* ========================= */}

              {error && (
                <div
                  role="alert"
                  className="
                    rounded-xl
                    border
                    border-red-200
                    bg-red-50
                    px-4
                    py-3
                    text-sm
                    text-red-700

                    dark:border-red-900
                    dark:bg-red-950/30
                    dark:text-red-300
                  "
                >
                  {error}
                </div>
              )}

              {/* ========================= */}
              {/* SUBMIT */}
              {/* ========================= */}

              <button
                type="submit"
                disabled={loading}
                className="
                  flex
                  h-11
                  w-full
                  items-center
                  justify-center
                  rounded-xl
                  bg-ikbs-primary
                  px-4
                  text-sm
                  font-semibold
                  text-white
                  transition

                  hover:bg-ikbs-primary-dark

                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
              >
                {loading
                  ? "Connexion..."
                  : "Se connecter"}
              </button>
            </form>
          </div>

          {/* ========================= */}
          {/* FOOTER */}
          {/* ========================= */}

          <p
            className="
              mt-6
              text-center
              text-xs
              leading-5
              text-ikbs-muted
            "
          >
            L&apos;accès à l&apos;espace privé
            est réservé aux membres autorisés
            d&apos;une organisation.
          </p>
        </div>
      </div>
    </section>
  );
}
