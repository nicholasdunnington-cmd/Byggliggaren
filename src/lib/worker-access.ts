export function hasActiveWorkerAccess(
  session: { employeeId?: string; checkInId?: string },
  employeeId: string,
  latest: { id: string; type: string } | null,
) {
  return session.employeeId === employeeId && Boolean(session.checkInId) &&
    latest?.id === session.checkInId && latest.type === "in";
}