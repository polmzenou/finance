import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto"

/**
 * Chiffrement symétrique AES-256-GCM des secrets bancaires (tokens d'accès /
 * de rafraîchissement) avant stockage en base.
 *
 * - La clé provient de `BANK_TOKEN_ENCRYPTION_KEY` (32 octets en base64).
 *   Générer : `openssl rand -base64 32`.
 * - GCM fournit confidentialité ET intégrité (tag d'authentification) : un
 *   token altéré en base échouera au déchiffrement plutôt que d'être accepté.
 * - Format stocké : `iv:authTag:ciphertext`, chaque partie en base64.
 *
 * ⚠️ Ne jamais logguer les valeurs déchiffrées. Ne jamais committer la clé.
 */

const ALGORITHM = "aes-256-gcm"
const IV_LENGTH = 12 // 96 bits : taille recommandée pour GCM

function getKey(): Buffer {
  const raw = process.env.BANK_TOKEN_ENCRYPTION_KEY
  if (!raw) {
    throw new Error("BANK_TOKEN_ENCRYPTION_KEY est manquante dans l'environnement")
  }
  const key = Buffer.from(raw, "base64")
  if (key.length !== 32) {
    throw new Error("BANK_TOKEN_ENCRYPTION_KEY doit faire 32 octets (base64 de 32 octets)")
  }
  return key
}

/** Chiffre une chaîne en clair. Retourne `iv:authTag:ciphertext` (base64). */
export function encrypt(plaintext: string): string {
  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(ALGORITHM, getKey(), iv)
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()])
  const authTag = cipher.getAuthTag()
  return [iv.toString("base64"), authTag.toString("base64"), encrypted.toString("base64")].join(":")
}

/** Déchiffre une valeur produite par {@link encrypt}. */
export function decrypt(payload: string): string {
  const [ivB64, tagB64, dataB64] = payload.split(":")
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error("Format de token chiffré invalide")
  }
  const decipher = createDecipheriv(ALGORITHM, getKey(), Buffer.from(ivB64, "base64"))
  decipher.setAuthTag(Buffer.from(tagB64, "base64"))
  return Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64")),
    decipher.final(),
  ]).toString("utf8")
}
