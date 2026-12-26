/** What happened to a batch of OSC messages handed to the UDP sender. */
export interface OscSendReport {
  /** Messages handed to the sender, including dry-run ones. */
  attempted: number;
  failures: { address: string; error: string }[];
}

/** Operator-facing result line. A failed send must never read as sent. */
export interface OscSendStatus {
  kind: "planned" | "sent" | "blocked" | "failed";
  text: string;
}

export function mergeOscSendReports(
  reports: readonly OscSendReport[],
): OscSendReport {
  return {
    attempted: reports.reduce((n, r) => n + r.attempted, 0),
    failures: reports.flatMap((r) => r.failures),
  };
}

/** Failure line when any message failed, otherwise the given success line. */
export function describeOscSend(
  report: OscSendReport,
  target: { host: string; port: number; dryRun: boolean },
  copy: { action: string; planned: string; sent: string },
): OscSendStatus {
  const first = report.failures[0];
  if (first) {
    const count =
      report.attempted === 1
        ? first.address
        : `${report.failures.length} of ${report.attempted} messages`;
    return {
      kind: "failed",
      text: `${copy.action} failed: ${count} not sent to ${target.host}:${target.port}. ${first.error}`,
    };
  }
  return target.dryRun
    ? { kind: "planned", text: copy.planned }
    : { kind: "sent", text: copy.sent };
}
