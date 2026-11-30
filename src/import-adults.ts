import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { createPrismaClient } from "./prisma-client.js"

const CSV_COLUMNS = [
  "district",
  "unittype",
  "unitnumber",
  "genderaccepted",
  "chartedorganization",
  "firstname",
  "middlename",
  "lastname",
  "memberid",
  "positionname",
  "isyptcurrent2",
  "yptexpirationdatec",
  "y01coursecode",
  "y01completiondatec",
  "y01expirationdatec",
  "streetaddress",
  "city",
  "statecode",
  "zip",
  "emailaddress",
  "phonenumber",
  "registrationdatec",
  "cregistrationexpirydate",
  "stronlinecourses"
] as const

type CsvColumn = (typeof CSV_COLUMNS)[number]
type AdultColumn = Exclude<CsvColumn, "positionname">

type AdultData = Record<AdultColumn, string>

type MemberImportData = {
  adultData: AdultData
  positions: Set<string>
}

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let current = ""
  let inQuotes = false

  for (let i = 0; i < csvText.length; i += 1) {
    const char = csvText[i] ?? ""
    const next = csvText[i + 1] ?? ""

    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (char === "," && !inQuotes) {
      row.push(current)
      current = ""
      continue
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") {
        i += 1
      }
      row.push(current)
      if (row.some((value) => value.trim().length > 0)) {
        rows.push(row)
      }
      row = []
      current = ""
      continue
    }

    current += char
  }

  if (current.length > 0 || row.length > 0) {
    row.push(current)
    if (row.some((value) => value.trim().length > 0)) {
      rows.push(row)
    }
  }

  return rows
}

function normalizeHeaderName(value: string): string {
  return value
    .replace(/^\uFEFF/, "")
    .trim()
    .replace(/^\.+/, "")
    .trim()
    .toLowerCase()
}

function getRowValue(
  row: string[],
  columnIndex: Map<string, number>,
  column: CsvColumn
): string {
  const index = columnIndex.get(column)
  return typeof index === "number" ? (row[index] ?? "").trim() : ""
}

function parseAdultData(
  row: string[],
  columnIndex: Map<string, number>
): AdultData {
  return {
    district: getRowValue(row, columnIndex, "district"),
    unittype: getRowValue(row, columnIndex, "unittype"),
    unitnumber: getRowValue(row, columnIndex, "unitnumber"),
    genderaccepted: getRowValue(row, columnIndex, "genderaccepted"),
    chartedorganization: getRowValue(row, columnIndex, "chartedorganization"),
    firstname: getRowValue(row, columnIndex, "firstname"),
    middlename: getRowValue(row, columnIndex, "middlename"),
    lastname: getRowValue(row, columnIndex, "lastname"),
    memberid: getRowValue(row, columnIndex, "memberid"),
    isyptcurrent2: getRowValue(row, columnIndex, "isyptcurrent2"),
    yptexpirationdatec: getRowValue(row, columnIndex, "yptexpirationdatec"),
    y01coursecode: getRowValue(row, columnIndex, "y01coursecode"),
    y01completiondatec: getRowValue(row, columnIndex, "y01completiondatec"),
    y01expirationdatec: getRowValue(row, columnIndex, "y01expirationdatec"),
    streetaddress: getRowValue(row, columnIndex, "streetaddress"),
    city: getRowValue(row, columnIndex, "city"),
    statecode: getRowValue(row, columnIndex, "statecode"),
    zip: getRowValue(row, columnIndex, "zip"),
    emailaddress: getRowValue(row, columnIndex, "emailaddress"),
    phonenumber: getRowValue(row, columnIndex, "phonenumber"),
    registrationdatec: getRowValue(row, columnIndex, "registrationdatec"),
    cregistrationexpirydate: getRowValue(
      row,
      columnIndex,
      "cregistrationexpirydate"
    ),
    stronlinecourses: getRowValue(row, columnIndex, "stronlinecourses")
  }
}

async function main(): Promise<void> {
  const filename = process.argv[2]
  if (!filename) {
    throw new Error("Usage: tsx src/import-adults.ts <csv-filename>")
  }

  const csvPath = resolve(process.cwd(), filename)
  const rows = parseCsvRows(readFileSync(csvPath, "utf8"))

  const headerIndex = rows.findIndex((row) => {
    const names = row.map(normalizeHeaderName)
    return names.includes("district") && names.includes("memberid")
  })

  if (headerIndex === -1) {
    throw new Error("Could not find the CSV header.")
  }

  const headers = (rows[headerIndex] ?? []).map(normalizeHeaderName)
  const columnIndex = new Map(headers.map((name, index) => [name, index]))

  const missing = CSV_COLUMNS.filter((name) => !columnIndex.has(name))
  if (missing.length > 0) {
    throw new Error(`CSV is missing required columns: ${missing.join(", ")}`)
  }

  const memberData = new Map<string, MemberImportData>()

  for (const row of rows.slice(headerIndex + 1)) {
    if (row.every((value) => value.trim().length === 0)) {
      continue
    }

    const adultData = parseAdultData(row, columnIndex)
    const memberId = adultData.memberid
    if (!memberId) {
      continue
    }

    const positions = getRowValue(row, columnIndex, "positionname")
      .split(",")
      .map((position) => position.trim())
      .filter((position) => position.length > 0)

    const existing = memberData.get(memberId)
    if (existing) {
      existing.adultData = adultData
      for (const position of positions) {
        existing.positions.add(position)
      }
      continue
    }

    memberData.set(memberId, {
      adultData,
      positions: new Set(positions)
    })
  }

  const prisma = createPrismaClient()
  let inserted = 0
  const newPositions = new Set<string>()

  try {
    await prisma.$transaction(
      async (tx) => {
        for (const [memberId, data] of memberData) {
          const { memberid: _, ...adultUpdateData } = data.adultData
          await tx.adult.upsert({
            where: { memberid: memberId },
            create: data.adultData,
            update: adultUpdateData
          })

          await tx.adultPosition.deleteMany({
            where: { memberid: memberId }
          })

          const positionIds: number[] = []
          for (const positionName of data.positions) {
            const existingPosition = await tx.position.findUnique({
              where: { name: positionName },
              select: { id: true }
            })

            if (existingPosition) {
              positionIds.push(existingPosition.id)
              continue
            }

            const createdPosition = await tx.position.create({
              data: { name: positionName },
              select: { id: true }
            })
            newPositions.add(positionName)
            positionIds.push(createdPosition.id)
          }

          if (positionIds.length === 0) {
            continue
          }

          await tx.adultPosition.createMany({
            data: positionIds.map((positionId) => ({
              memberid: memberId,
              position_id: positionId
            }))
          })
          inserted += positionIds.length
        }
      },
      { timeout: 120_000 }
    )

    const [adultCount, positionCount, adultPositionCount] = await Promise.all([
      prisma.adult.count(),
      prisma.position.count(),
      prisma.adultPosition.count()
    ])

    console.log(
      `Processed ${memberData.size} member(s) and ${inserted} position link(s); adults=${adultCount}, positions=${positionCount}, adult_positions=${adultPositionCount}.`
    )

    if (newPositions.size > 0) {
      console.log("New positions added:")
      for (const position of [...newPositions].sort((a, b) =>
        a.localeCompare(b)
      )) {
        console.log(`- ${position}`)
      }
    } else {
      console.log("New positions added: none")
    }
  } finally {
    await prisma.$disconnect()
  }
}

await main()
