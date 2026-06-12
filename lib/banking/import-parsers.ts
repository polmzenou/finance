import { createHash } from "node:crypto"

/**
 * Parseurs d'extraits bancaires CSV / OFX, sans dépendance externe.
 *
 * Objectif : transformer un fichier exporté depuis la banque (Crédit Mutuel,
 * Société Générale, Crédit Agricole, Revolut…) en transactions normalisées,
 * avec une clé de dédoublonnage stable (`externalId`) pour que ré-importer le
 * même fichier ne crée pas de doublons.
 *
 * Conventions de signe : montant négatif = dépense, positif = revenu.
 */

export interface NormalizedTx {
  date: Date
  /** Montant signé (négatif = dépense). */
  amount: number
  description: string
  /** Clé de dédoublonnage déterministe (OFX FITID, ou hash pour le CSV). */
  externalId: string
}

export class ImportError extends Error {}

// --------------------------------------------------------------------------
// Utilitaires
// --------------------------------------------------------------------------

/** Normalise une chaîne pour comparaison d'en-têtes (minuscule, sans accents). */
function normalizeHeader(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
}

/** Parse un nombre français/anglais : "1 234,56" / "-42.50" / "1,234.56". */
function parseAmount(raw: string): number | null {
  if (!raw) return null
  let s = raw.replace(/[\s €$£]/g, "").trim()
  if (!s) return null
  // Si virgule ET point : le dernier séparateur est le décimal.
  if (s.includes(",") && s.includes(".")) {
    if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
      s = s.replace(/\./g, "").replace(",", ".") // format FR : 1.234,56
    } else {
      s = s.replace(/,/g, "") // format EN : 1,234.56
    }
  } else if (s.includes(",")) {
    s = s.replace(",", ".") // virgule décimale FR
  }
  const n = Number.parseFloat(s)
  return Number.isFinite(n) ? n : null
}

/** Parse une date : dd/mm/yyyy, dd-mm-yyyy, dd.mm.yyyy, yyyy-mm-dd, dd/mm/yy. */
function parseDate(raw: string): Date | null {
  const s = raw.trim()
  let m = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/) // ISO yyyy-mm-dd
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
    return Number.isNaN(d.getTime()) ? null : d
  }
  m = s.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/) // dd/mm/yyyy, dd.mm.yyyy
  if (m) {
    let year = Number(m[3])
    if (year < 100) year += 2000
    const d = new Date(year, Number(m[2]) - 1, Number(m[1]))
    return Number.isNaN(d.getTime()) ? null : d
  }
  return null
}

function hashId(prefix: string, ...parts: (string | number)[]): string {
  const digest = createHash("sha256").update(parts.join("|")).digest("hex").slice(0, 32)
  return `${prefix}:${digest}`
}

// --------------------------------------------------------------------------
// OFX
// --------------------------------------------------------------------------

/** Extrait la valeur d'une balise OFX (SGML ou XML) au sein d'un bloc. */
function ofxTag(block: string, tag: string): string | undefined {
  // <TAG>valeur (jusqu'à fin de ligne ou prochaine balise) — gère SGML et XML.
  const m = block.match(new RegExp(`<${tag}>([^<\\r\\n]*)`, "i"))
  return m?.[1]?.trim() || undefined
}

function parseOfxDate(raw: string): Date | null {
  // Format OFX : YYYYMMDD[HHMMSS][.xxx][tz]
  const m = raw.match(/^(\d{4})(\d{2})(\d{2})/)
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) ? null : d
}

function parseOfx(content: string): NormalizedTx[] {
  const blocks = content.match(/<STMTTRN>[\s\S]*?<\/STMTTRN>/gi)
  if (!blocks || blocks.length === 0) {
    throw new ImportError("Fichier OFX invalide : aucune transaction trouvée")
  }

  const out: NormalizedTx[] = []
  for (const block of blocks) {
    const amount = parseAmount(ofxTag(block, "TRNAMT") ?? "")
    const date = parseOfxDate(ofxTag(block, "DTPOSTED") ?? "")
    if (amount === null || !date) continue

    const name = ofxTag(block, "NAME") ?? ""
    const memo = ofxTag(block, "MEMO") ?? ""
    const description = [name, memo].filter(Boolean).join(" — ") || "Transaction"

    const fitid = ofxTag(block, "FITID")
    const externalId = fitid
      ? `ofx:${fitid}`
      : hashId("ofx", date.toISOString(), amount, description)

    out.push({ date, amount, description, externalId })
  }
  return out
}

// --------------------------------------------------------------------------
// CSV
// --------------------------------------------------------------------------

/** Découpe une ligne CSV en respectant les guillemets. */
/**
 * Tokenise un CSV complet en enregistrements (lignes logiques), en respectant
 * les guillemets — y compris quand un champ guillemeté contient des sauts de
 * ligne (libellés multi-lignes des relevés Crédit Mutuel/CIC) ou le délimiteur.
 */
function parseCsvRecords(content: string, delimiter: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cur = ""
  let inQuotes = false

  const pushField = () => {
    row.push(cur.trim())
    cur = ""
  }
  const pushRow = () => {
    pushField()
    rows.push(row)
    row = []
  }

  for (let i = 0; i < content.length; i++) {
    const c = content[i]
    if (inQuotes) {
      if (c === '"') {
        if (content[i + 1] === '"') {
          cur += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        cur += c
      }
    } else if (c === '"') {
      inQuotes = true
    } else if (c === delimiter) {
      pushField()
    } else if (c === "\n") {
      pushRow()
    } else if (c !== "\r") {
      cur += c
    }
  }
  if (cur.length > 0 || row.length > 0) pushRow()
  return rows
}

/**
 * Détecte le délimiteur sur un échantillon de lignes (et non la seule première,
 * qui chez certaines banques est un en-tête de compte sans séparateur). On
 * retient le délimiteur produisant le plus de colonnes sur une ligne.
 */
function detectDelimiter(lines: string[]): string {
  const candidates = [";", "\t", ","]
  let best = ";"
  let bestCols = 1
  for (const d of candidates) {
    for (const line of lines) {
      const cols = line.split(d).length
      if (cols > bestCols) {
        bestCols = cols
        best = d
      }
    }
  }
  return best
}

/** Trouve l'index des colonnes utiles à partir de la ligne d'en-tête. */
function mapColumns(headers: string[]) {
  const find = (re: RegExp) => headers.findIndex((h) => re.test(normalizeHeader(h)))
  return {
    date: find(/date/),
    label: find(/libell|description|motif|nature|detail|label|wording|name/),
    amount: find(/montant|amount|valeur/),
    debit: find(/debit/),
    credit: find(/credit/),
  }
}

function parseCsv(content: string): NormalizedTx[] {
  // Le délimiteur se détecte sur les premières lignes brutes (l'en-tête, lui,
  // ne contient pas de saut de ligne interne).
  const sampleLines = content.split(/\r?\n/).filter((l) => l.trim().length > 0).slice(0, 15)
  if (sampleLines.length === 0) throw new ImportError("Fichier CSV vide")
  const delimiter = detectDelimiter(sampleLines)

  // Parse complet en enregistrements (gère guillemets + libellés multi-lignes),
  // puis on ignore les lignes entièrement vides (préambule).
  const records = parseCsvRecords(content, delimiter).filter((r) =>
    r.some((f) => f.length > 0)
  )

  // On cherche l'en-tête : 1er enregistrement avec une colonne date ET montant/débit/crédit.
  let headerIdx = -1
  let cols!: ReturnType<typeof mapColumns>
  for (let i = 0; i < Math.min(records.length, 15); i++) {
    const candidate = mapColumns(records[i] ?? [])
    if (candidate.date >= 0 && (candidate.amount >= 0 || candidate.debit >= 0 || candidate.credit >= 0)) {
      headerIdx = i
      cols = candidate
      break
    }
  }
  if (headerIdx < 0) {
    throw new ImportError(
      "Colonnes introuvables : le CSV doit contenir une colonne date et une colonne montant (ou débit/crédit)."
    )
  }

  const out: NormalizedTx[] = []
  for (let i = headerIdx + 1; i < records.length; i++) {
    const fields = records[i] ?? []
    const date = cols.date >= 0 ? parseDate(fields[cols.date] ?? "") : null
    if (!date) continue

    let amount: number | null = null
    if (cols.amount >= 0) {
      amount = parseAmount(fields[cols.amount] ?? "")
    } else {
      const debit = cols.debit >= 0 ? parseAmount(fields[cols.debit] ?? "") : null
      const credit = cols.credit >= 0 ? parseAmount(fields[cols.credit] ?? "") : null
      if (credit) amount = Math.abs(credit)
      else if (debit) amount = -Math.abs(debit)
    }
    if (amount === null || amount === 0) continue

    // Libellé : on aplatit les éventuels sauts de ligne internes.
    const rawLabel = cols.label >= 0 ? fields[cols.label] ?? "" : ""
    const description = rawLabel.replace(/\s+/g, " ").trim() || "Transaction"
    // Pas d'id stable en CSV -> hash déterministe (ré-import idempotent).
    const externalId = hashId("csv", date.toISOString(), amount, description)

    out.push({ date, amount, description, externalId })
  }

  if (out.length === 0) {
    const sample = (records[headerIdx + 1] ?? []).join(" | ")
    const delimLabel = delimiter === "\t" ? "TAB" : delimiter
    throw new ImportError(
      `Aucune transaction exploitable. [diag] délimiteur="${delimLabel}", ` +
        `colonnes={date:${cols.date},libellé:${cols.label},montant:${cols.amount},` +
        `débit:${cols.debit},crédit:${cols.credit}}, ` +
        `1re ligne="${sample.slice(0, 160)}"`
    )
  }
  return out
}

// --------------------------------------------------------------------------
// Dispatch
// --------------------------------------------------------------------------

/** Choisit le parseur selon l'extension/le contenu et renvoie des tx normalisées. */
export function parseBankFile(filename: string, content: string): NormalizedTx[] {
  const lower = filename.toLowerCase()
  if (lower.endsWith(".ofx") || lower.endsWith(".qfx") || content.includes("<STMTTRN>")) {
    return parseOfx(content)
  }
  if (lower.endsWith(".csv") || lower.endsWith(".txt")) {
    return parseCsv(content)
  }
  throw new ImportError("Format non supporté : utilisez un fichier .csv ou .ofx")
}
