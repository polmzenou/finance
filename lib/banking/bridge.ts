/**
 * Client minimal pour l'API Bridge (ex-Bankin') — Open Banking / agrégation.
 * Doc : https://docs.bridgeapi.io
 *
 * Modèle Bridge : 1 « user » Bridge ↔ 1 utilisateur de notre app
 * (on utilise notre `User.id` comme `external_user_id` -> rien à stocker côté
 * mapping). Un user a N « items » (= connexions bancaires), chacun avec N
 * comptes. Les tokens d'accès sont par-utilisateur et valables 2h ; on les
 * ré-obtient à la demande via nos identifiants applicatifs -> AUCUN token
 * sensible n'est stocké au repos (c'est un gain de sécurité, cf. RGPD).
 *
 * Authentification : chaque requête porte les en-têtes Client-Id / Client-Secret
 * (identifiants applicatifs) + Bridge-Version. Les appels « données » ajoutent
 * en plus un Bearer token propre à l'utilisateur.
 */

const BASE_URL = "https://api.bridgeapi.io"
const BRIDGE_VERSION = "2025-01-15"

/** Approximation de la fenêtre PSD2 (jours) avant renouvellement du consentement. */
export const CONSENT_VALID_DAYS = 90

class BridgeError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: unknown
  ) {
    super(message)
    this.name = "BridgeError"
  }
}

function appHeaders(): HeadersInit {
  const clientId = process.env.BRIDGE_CLIENT_ID
  const clientSecret = process.env.BRIDGE_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    throw new Error("BRIDGE_CLIENT_ID / BRIDGE_CLIENT_SECRET manquants")
  }
  return {
    "Client-Id": clientId,
    "Client-Secret": clientSecret,
    "Bridge-Version": BRIDGE_VERSION,
    "Content-Type": "application/json",
    Accept: "application/json",
  }
}

async function request<T>(
  path: string,
  init?: RequestInit & { token?: string }
): Promise<T> {
  const headers: HeadersInit = { ...appHeaders(), ...init?.headers }
  if (init?.token) {
    ;(headers as Record<string, string>).Authorization = `Bearer ${init.token}`
  }
  const url = path.startsWith("http") ? path : `${BASE_URL}${path}`
  const res = await fetch(url, { ...init, headers, cache: "no-store" })
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    throw new BridgeError(`Bridge ${path} -> ${res.status}`, res.status, body)
  }
  return body as T
}

// --- Cache mémoire des tokens utilisateur (2h) ---
const tokenCache = new Map<string, { token: string; expiresAt: number }>()

// --- Types partiels (champs utilisés) ---

interface Paginated<T> {
  resources: T[]
  pagination?: { next_uri: string | null }
}

export interface BridgeItem {
  id: number
  status: number
  status_code_info?: string
}

export interface BridgeAccount {
  id: number
  item_id: number
  name?: string
  balance?: number
  currency_code?: string
  iban?: string
  type?: string
}

export interface BridgeTransaction {
  id: number
  account_id: number
  amount: number // négatif = dépense
  date: string
  clean_description?: string
  provider_description?: string
  currency_code?: string
  category_id?: number
  deleted?: boolean
  updated_at?: string
}

// --- Gestion des users / auth ---

/** Crée le user Bridge correspondant (idempotent : ignore "déjà existant"). */
export async function ensureUser(externalUserId: string): Promise<void> {
  try {
    await request("/v3/aggregation/users", {
      method: "POST",
      body: JSON.stringify({ external_user_id: externalUserId }),
    })
  } catch (error) {
    // 409 / "already exists" -> le user existe déjà, c'est attendu.
    if (error instanceof BridgeError && error.status === 409) return
    throw error
  }
}

/** Retourne un access token (Bearer) valide pour ce user, depuis le cache si possible. */
export async function getUserToken(externalUserId: string): Promise<string> {
  const cached = tokenCache.get(externalUserId)
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token

  const res = await request<{ access_token: string; expires_at: string }>(
    "/v3/aggregation/authorization/token",
    { method: "POST", body: JSON.stringify({ external_user_id: externalUserId }) }
  )
  tokenCache.set(externalUserId, {
    token: res.access_token,
    expiresAt: new Date(res.expires_at).getTime(),
  })
  return res.access_token
}

// --- Connexion bancaire (Connect) ---

/**
 * Crée une session Connect : renvoie l'URL de la webview où l'utilisateur
 * choisit sa banque et s'authentifie (PSD2).
 */
export async function createConnectSession(params: {
  token: string
  userEmail: string
  callbackUrl: string
  countryCode?: string
}): Promise<{ id: string; url: string }> {
  return request<{ id: string; url: string }>("/v3/aggregation/connect-sessions", {
    method: "POST",
    token: params.token,
    body: JSON.stringify({
      user_email: params.userEmail,
      callback_url: params.callbackUrl,
      country_code: params.countryCode ?? "FR",
    }),
  })
}

// --- Lecture des données ---

export async function listItems(token: string): Promise<BridgeItem[]> {
  const res = await request<Paginated<BridgeItem>>("/v3/aggregation/items", { token })
  return res.resources
}

export async function listAccounts(token: string): Promise<BridgeAccount[]> {
  const res = await request<Paginated<BridgeAccount>>("/v3/aggregation/accounts", { token })
  return res.resources
}

/**
 * Liste les transactions, en suivant la pagination (`pagination.next_uri`).
 * `since` (ISO 8601) ne ramène que les transactions modifiées depuis -> synchro
 * incrémentale qui évite de tout re-télécharger.
 */
export async function listTransactions(
  token: string,
  since?: string
): Promise<BridgeTransaction[]> {
  const all: BridgeTransaction[] = []
  let next: string | null = `/v3/aggregation/transactions${
    since ? `?since=${encodeURIComponent(since)}` : ""
  }`

  while (next) {
    const page: Paginated<BridgeTransaction> = await request<Paginated<BridgeTransaction>>(
      next,
      { token }
    )
    all.push(...page.resources)
    next = page.pagination?.next_uri ?? null
  }
  return all
}

/**
 * Traduit un `status` d'item Bridge vers notre statut applicatif.
 * Réf : https://docs.bridgeapi.io/docs/items-status
 */
export function mapItemStatus(status: number): "ACTIVE" | "PENDING" | "EXPIRED" | "ERROR" {
  if (status === 0) return "ACTIVE"
  if (status < 0) return "PENDING" // -2/-3 : rafraîchissement en cours
  // Action utilisateur requise (SCA/OTP, CGU, creds invalides) -> reconnexion.
  if ([1010, 429, 402].includes(status)) return "EXPIRED"
  return "ERROR" // 1003 (temporaire) / 1005 (permanent)
}

export { BridgeError }
