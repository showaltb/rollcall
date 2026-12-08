type JoinReference = {
  joinTable: string
  referenceCount: number
}

export function assertNoJoinReferences(
  entityLabel: string,
  references: JoinReference[]
) {
  const blockingReference = references.find(
    (reference) => reference.referenceCount > 0
  )

  if (!blockingReference) {
    return
  }

  throw new Error(
    `Cannot delete ${entityLabel} because it is referenced by ${blockingReference.joinTable}.`
  )
}
