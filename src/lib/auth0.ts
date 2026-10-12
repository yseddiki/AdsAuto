import { Auth0Client } from "@auth0/nextjs-auth0/server";
import { AUTH0_CONFIGURED } from "./config";

/**
 * Client Auth0 (null tant que les variables AUTH0_* ne sont pas renseignées).
 * Routes gérées par le middleware : /auth/login, /auth/logout, /auth/callback.
 */
export const auth0 = AUTH0_CONFIGURED
  ? new Auth0Client({
      signInReturnToPath: "/espace",
      authorizationParameters: { scope: "openid profile email" },
    })
  : null;
