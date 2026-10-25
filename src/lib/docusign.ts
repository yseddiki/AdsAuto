import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { SignJWT, importPKCS8 } from "jose";
import { DATE_ANCHOR, SIGN_ANCHOR } from "./contract-pdf";

/**
 * DocuSign eSignature (API REST v2.1), authentification JWT (« service integration »).
 * DOCUSIGN_ENV=demo (bac à sable, par défaut) ou production.
 * Première utilisation : l'utilisateur DocuSign doit donner son consentement une fois (voir INFRA.md).
 */

const OAUTH_HOST = process.env.DOCUSIGN_ENV === "production" ? "account.docusign.com" : "account-d.docusign.com";

let cached: { token: string; baseUri: string; exp: number } | null = null;

function privateKeyPem() {
  const raw = process.env.DOCUSIGN_PRIVATE_KEY ?? "";
  const pem = raw.includes("BEGIN") ? raw.replace(/\\n/g, "\n") : Buffer.from(raw, "base64").toString("utf8");
  return pem;
}

/** DocuSign fournit une clé « RSA PRIVATE KEY » (PKCS#1) : on la convertit en PKCS#8 pour jose. */
async function signingKey() {
  const pem = privateKeyPem();
  if (pem.includes("BEGIN PRIVATE KEY")) return importPKCS8(pem, "RS256");
  const { createPrivateKey } = await import("node:crypto");
  const pkcs8 = createPrivateKey(pem).export({ type: "pkcs8", format: "pem" }).toString();
  return importPKCS8(pkcs8, "RS256");
}

async function auth() {
  if (cached && cached.exp > Date.now() + 60_000) return cached;
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({ scope: "signature impersonation" })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(process.env.DOCUSIGN_INTEGRATION_KEY!)
    .setSubject(process.env.DOCUSIGN_USER_ID!)
    .setAudience(OAUTH_HOST)
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(await signingKey());

  const res = await fetch(`https://${OAUTH_HOST}/oauth/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  const json = (await res.json()) as { access_token?: string; expires_in?: number; error?: string };
  if (!res.ok || !json.access_token) {
    throw new Error(json.error === "consent_required" ? `DocuSign : consentement requis. Ouvrez ${consentUrl()}` : `DocuSign auth : ${json.error ?? res.status}`);
  }

  const info = (await (await fetch(`https://${OAUTH_HOST}/oauth/userinfo`, { headers: { authorization: `Bearer ${json.access_token}` } })).json()) as {
    accounts: { account_id: string; base_uri: string; is_default: boolean }[];
  };
  const account = info.accounts.find((a) => a.account_id === process.env.DOCUSIGN_ACCOUNT_ID) ?? info.accounts.find((a) => a.is_default);
  if (!account) throw new Error("DocuSign : compte introuvable");
  cached = { token: json.access_token, baseUri: account.base_uri, exp: Date.now() + (json.expires_in ?? 3600) * 1000 };
  return cached;
}

export function consentUrl() {
  const redirect = process.env.DOCUSIGN_CONSENT_REDIRECT ?? "https://www.docusign.com";
  return `https://${OAUTH_HOST}/oauth/auth?response_type=code&scope=signature%20impersonation&client_id=${process.env.DOCUSIGN_INTEGRATION_KEY}&redirect_uri=${encodeURIComponent(redirect)}`;
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const a = await auth();
  const res = await fetch(`${a.baseUri}/restapi/v2.1/accounts/${process.env.DOCUSIGN_ACCOUNT_ID}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${a.token}`, "content-type": "application/json", ...(init.headers ?? {}) },
  });
  if (!res.ok) throw new Error(`DocuSign ${init.method ?? "GET"} ${path} : ${res.status} ${await res.text()}`);
  return (res.headers.get("content-type") ?? "").includes("json") ? ((await res.json()) as T) : ((await res.arrayBuffer()) as T);
}

/** Crée l'enveloppe (signature intégrée au site : clientUserId) et renvoie son identifiant. */
export async function createEnvelope(o: { pdf: Uint8Array; fileName: string; subject: string; signerName: string; signerEmail: string; clientUserId: string; webhookUrl?: string }) {
  const body = {
    emailSubject: o.subject,
    status: "sent",
    documents: [{ documentBase64: Buffer.from(o.pdf).toString("base64"), name: o.fileName, fileExtension: "pdf", documentId: "1" }],
    recipients: {
      signers: [
        {
          email: o.signerEmail,
          name: o.signerName,
          recipientId: "1",
          routingOrder: "1",
          clientUserId: o.clientUserId,
          tabs: {
            signHereTabs: [{ anchorString: SIGN_ANCHOR, anchorUnits: "pixels", anchorXOffset: "40", anchorYOffset: "-6" }],
            dateSignedTabs: [{ anchorString: DATE_ANCHOR, anchorUnits: "pixels", anchorXOffset: "0", anchorYOffset: "-2" }],
          },
        },
      ],
    },
    ...(o.webhookUrl
      ? {
          eventNotification: {
            url: o.webhookUrl,
            requireAcknowledgment: "true",
            includeHMAC: process.env.DOCUSIGN_HMAC_SECRET ? "true" : "false",
            envelopeEvents: [{ envelopeEventStatusCode: "completed" }, { envelopeEventStatusCode: "declined" }, { envelopeEventStatusCode: "voided" }],
            eventData: { version: "restv2.1", format: "json" },
          },
        }
      : {}),
  };
  const res = await api<{ envelopeId: string }>("/envelopes", { method: "POST", body: JSON.stringify(body) });
  return res.envelopeId;
}

/** URL de signature (valable quelques minutes), à ouvrir juste après l'avoir demandée. */
export async function signingUrl(o: { envelopeId: string; signerName: string; signerEmail: string; clientUserId: string; returnUrl: string }) {
  const res = await api<{ url: string }>(`/envelopes/${o.envelopeId}/views/recipient`, {
    method: "POST",
    body: JSON.stringify({ returnUrl: o.returnUrl, authenticationMethod: "none", email: o.signerEmail, userName: o.signerName, clientUserId: o.clientUserId }),
  });
  return res.url;
}

export async function envelopeStatus(envelopeId: string) {
  const res = await api<{ status: string; completedDateTime?: string }>(`/envelopes/${envelopeId}`);
  return res;
}

export async function signedDocument(envelopeId: string) {
  const buf = await api<ArrayBuffer>(`/envelopes/${envelopeId}/documents/combined`, { headers: { accept: "application/pdf" } });
  return new Uint8Array(buf);
}

/** Vérifie la signature HMAC d'un message DocuSign Connect (en-têtes X-DocuSign-Signature-*). */
export function verifyConnectHmac(rawBody: string, headers: Headers) {
  const secret = process.env.DOCUSIGN_HMAC_SECRET;
  if (!secret) return true; // pas de secret configuré : le statut est de toute façon relu via l'API
  const expected = Buffer.from(createHmac("sha256", secret).update(rawBody, "utf8").digest("base64"));
  for (let i = 1; i <= 5; i++) {
    const h = headers.get(`x-docusign-signature-${i}`);
    if (!h) continue;
    const given = Buffer.from(h);
    if (given.length === expected.length && timingSafeEqual(given, expected)) return true;
  }
  return false;
}
