import { describe, it, expect } from "vitest"
import { parseBankFile, ImportError } from "@/lib/banking/import-parsers"

describe("parseBankFile — CSV débit/crédit (style Crédit Mutuel)", () => {
  const csv = [
    "Date;Libellé;Débit;Crédit",
    "15/01/2026;PAIEMENT CB CARREFOUR;42,50;",
    "16/01/2026;VIREMENT SALAIRE;;1 850,00",
    "17/01/2026;PRLV EDF;75,30;",
  ].join("\n")

  it("sépare dépenses (débit) et revenus (crédit) avec le bon signe", () => {
    const txs = parseBankFile("releve.csv", csv)
    expect(txs).toHaveLength(3)
    expect(txs[0]).toMatchObject({ amount: -42.5, description: "PAIEMENT CB CARREFOUR" })
    expect(txs[1]).toMatchObject({ amount: 1850, description: "VIREMENT SALAIRE" })
    expect(txs[0]!.date.getFullYear()).toBe(2026)
  })

  it("produit un externalId stable (ré-import idempotent)", () => {
    const a = parseBankFile("releve.csv", csv)
    const b = parseBankFile("releve.csv", csv)
    expect(a[0]!.externalId).toBe(b[0]!.externalId)
    expect(a[0]!.externalId).not.toBe(a[1]!.externalId)
  })
})

describe("parseBankFile — CSV avec préambule (style relevé téléchargé)", () => {
  const csv = [
    "Téléchargement du 12/06/2026",
    "",
    "M.    MEHR PAUL",
    "Compte de Dépôt carte n° 56534863476",
    "Solde au 12/06/2026 701,61 €",
    "",
    "Liste des opérations du compte entre le 01/06/2025 et le 11/06/2026",
    "",
    "Date;Libellé;Débit euros;Crédit euros",
    "11/06/2026;PAIEMENT;21,6;",
    "10/06/2026;PAIEMENT;6,61;",
    "05/06/2026;VIREMENT;;200,00",
  ].join("\n")

  it("ignore le préambule et lit les colonnes Débit/Crédit accentuées", () => {
    const txs = parseBankFile("releve.csv", csv)
    expect(txs).toHaveLength(3)
    expect(txs[0]).toMatchObject({ amount: -21.6, description: "PAIEMENT" })
    expect(txs[2]).toMatchObject({ amount: 200, description: "VIREMENT" })
  })
})

describe("parseBankFile — CSV avec libellés guillemetés multi-lignes (Crédit Mutuel/CIC)", () => {
  // Le libellé est entre guillemets et contient un saut de ligne interne.
  const csv =
    "Date;Libellé;Débit euros;Crédit euros\n" +
    '11/06/2026;"PAIEMENT PAR CARTE\nCARREFOUR MARKET";21,6;\n' +
    '05/06/2026;"VIREMENT RECU\nDE EMPLOYEUR";;1850,00\n'

  it("ne casse pas sur les guillemets/sauts de ligne et aplatit le libellé", () => {
    const txs = parseBankFile("releve.csv", csv)
    expect(txs).toHaveLength(2)
    expect(txs[0]).toMatchObject({ amount: -21.6 })
    expect(txs[0]!.description).toBe("PAIEMENT PAR CARTE CARREFOUR MARKET")
    expect(txs[1]).toMatchObject({ amount: 1850 })
  })
})

describe("parseBankFile — CSV montant unique signé", () => {
  const csv = [
    "Date,Description,Montant",
    "2026-02-01,Spotify,-9.99",
    "2026-02-03,Remboursement,12.40",
  ].join("\n")

  it("détecte la virgule/point et le signe", () => {
    const txs = parseBankFile("revolut.csv", csv)
    expect(txs).toHaveLength(2)
    expect(txs[0]).toMatchObject({ amount: -9.99, description: "Spotify" })
    expect(txs[1]).toMatchObject({ amount: 12.4 })
  })
})

describe("parseBankFile — OFX", () => {
  const ofx = `OFXHEADER:100
<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20260115120000<TRNAMT>-42.50<FITID>TX0001<NAME>CARREFOUR<MEMO>CB</STMTTRN>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20260116<TRNAMT>1850.00<FITID>TX0002<NAME>SALAIRE</STMTTRN>
</BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`

  it("extrait les STMTTRN et utilise le FITID comme externalId", () => {
    const txs = parseBankFile("releve.ofx", ofx)
    expect(txs).toHaveLength(2)
    expect(txs[0]).toMatchObject({ amount: -42.5, externalId: "ofx:TX0001" })
    expect(txs[0]!.description).toContain("CARREFOUR")
    expect(txs[1]).toMatchObject({ amount: 1850, externalId: "ofx:TX0002" })
  })
})

describe("parseBankFile — erreurs", () => {
  it("rejette un format inconnu", () => {
    expect(() => parseBankFile("photo.png", "x")).toThrow(ImportError)
  })
  it("rejette un CSV sans colonnes reconnues", () => {
    expect(() => parseBankFile("x.csv", "a;b;c\n1;2;3")).toThrow(ImportError)
  })
})
