export const SESSION_COOKIE = "__Host-ikbs_session";

const RECIPE_SESSION_COOKIE = "__Host-ikbs_recipe_session";

export function sessionCookieName(env: {
  NODE_ENV?: string;
  NEXT_PUBLIC_IKBS_UNIFIED_RECIPE?: string;
  NEXT_PUBLIC_APP_URL?: string;
  IKBS_API_ORIGIN?: string;
}): typeof SESSION_COOKIE | typeof RECIPE_SESSION_COOKIE {
  return env.NODE_ENV === "development" && env.NEXT_PUBLIC_IKBS_UNIFIED_RECIPE === "1" &&
    env.NEXT_PUBLIC_APP_URL === "http://127.0.0.1:18421" && env.IKBS_API_ORIGIN === "http://127.0.0.1:18420"
    ? RECIPE_SESSION_COOKIE : SESSION_COOKIE;
}

export function sessionCookieHeader(values: readonly { value: string }[],
  name: ReturnType<typeof sessionCookieName> = SESSION_COOKIE): string | undefined {
  if (values.length !== 1) return;
  const [{ value }] = values;
  if (value.length === 43 && /^[A-Za-z0-9_-]+$/.test(value)) {
    return name + "=" + value;
  }
}
