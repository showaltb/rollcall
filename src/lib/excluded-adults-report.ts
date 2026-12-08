export type ExcludedAdultReportRow = {
  memberid: string
  name: string
  email: string
}

export function createExcludedAdultReportRows(
  adults: {
    memberid: string
    firstname: string | null
    lastname: string | null
    emailaddress: string | null
  }[]
): ExcludedAdultReportRow[] {
  return adults
    .map((adult) => ({
      memberid: adult.memberid,
      name:
        [adult.firstname, adult.lastname].filter(Boolean).join(" ") ||
        adult.memberid,
      email: adult.emailaddress?.trim() ?? ""
    }))
    .sort((a, b) => {
      const nameComparison = a.name.localeCompare(b.name)
      return nameComparison !== 0
        ? nameComparison
        : a.memberid.localeCompare(b.memberid)
    })
}
