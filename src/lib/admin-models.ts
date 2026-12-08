export const adultNullableFields = [
  "district",
  "unittype",
  "unitnumber",
  "genderaccepted",
  "chartedorganization",
  "firstname",
  "middlename",
  "lastname",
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

export type AdultNullableField = (typeof adultNullableFields)[number]

export type AdultRow = {
  memberid: string
  excludeFromMailingLists: boolean
  positionIds: number[]
} & Record<AdultNullableField, string | null>

export function createEmptyAdult(): AdultRow {
  return {
    memberid: "",
    excludeFromMailingLists: false,
    district: null,
    unittype: null,
    unitnumber: null,
    genderaccepted: null,
    chartedorganization: null,
    firstname: null,
    middlename: null,
    lastname: null,
    isyptcurrent2: null,
    yptexpirationdatec: null,
    y01coursecode: null,
    y01completiondatec: null,
    y01expirationdatec: null,
    streetaddress: null,
    city: null,
    statecode: null,
    zip: null,
    emailaddress: null,
    phonenumber: null,
    registrationdatec: null,
    cregistrationexpirydate: null,
    stronlinecourses: null,
    positionIds: []
  }
}

export function toNullableText(value: string): string | null {
  const trimmed = value.trim()
  return trimmed.length === 0 ? null : trimmed
}
