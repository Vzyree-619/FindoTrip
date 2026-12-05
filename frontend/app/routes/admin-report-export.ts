import type { LoaderFunctionArgs } from "react-router";
import { readAdminReport } from "../lib/admin-report.server";

import { percentage } from "../lib/report-rate";
import { csvDocument } from "../lib/csv.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const { report, error, status, from, to } = await readAdminReport(request);
  const headers = new Headers({ "Cache-Control": "no-store, private" });
  if (!report) return new Response(error, { status, headers });

  const history = report.historical_utilization;
  const rows = [
    ["section", "metric", "method", "value", "unit"],
    ["period", "from_inclusive", "", report.from, "timestamp"],
    ["period", "to_exclusive", "", report.to, "timestamp"],
    ["period", "as_of", "", report.as_of, "timestamp"],
    [
      "bookings",
      "gross_at_first_confirmation",
      "",
      report.gross_confirmed_minor,
      `${report.currency} minor units`,
    ],
    ...report.payments.flatMap((p) => [
      [
        "payments",
        "collected",
        p.method,
        p.collected_minor,
        `${report.currency} minor units`,
      ],
      [
        "payments",
        "refunded",
        p.method,
        p.refunded_minor,
        `${report.currency} minor units`,
      ],
      [
        "payments",
        "net_collected",
        p.method,
        p.net_minor,
        `${report.currency} minor units`,
      ],
      [
        "payments",
        "undated_refunds_all_history",
        p.method,
        p.undated_refunds,
        "count",
      ],
    ]),
    ["bookings", "holds_created", "", report.bookings.holds_created, "count"],
    ["bookings", "submitted", "", report.bookings.submitted, "count"],
    ["bookings", "ever_confirmed", "", report.bookings.confirmed, "count"],
    ["bookings", "cancelled", "", report.bookings.cancelled, "count"],
    [
      "bookings",
      "hold_submission_rate",
      "",
      percentage(report.bookings.submitted, report.bookings.holds_created),
      "percent",
    ],
    [
      "bookings",
      "submission_confirmation_rate",
      "",
      percentage(
        report.bookings.confirmed_after_submission,
        report.bookings.submitted,
      ),
      "percent",
    ],
    [
      "bookings",
      "post_confirmation_cancellation_rate",
      "",
      percentage(
        report.bookings.cancelled_after_confirmation,
        report.bookings.confirmed,
      ),
      "percent",
    ],

    [
      "bookings",
      "confirmed_after_submission",
      "",
      report.bookings.confirmed_after_submission,
      "count",
    ],
    [
      "bookings",
      "cancelled_after_confirmation",
      "",
      report.bookings.cancelled_after_confirmation,
      "count",
    ],
    [
      "provider_response",
      "submitted",
      "",
      report.provider_response.submitted,
      "count",
    ],
    [
      "provider_response",
      "responded",
      "",
      report.provider_response.responded,
      "count",
    ],
    [
      "provider_response",
      "decision_rate",
      "",
      percentage(
        report.provider_response.responded,
        report.provider_response.submitted,
      ),
      "percent",
    ],
    [
      "provider_response",
      "mean_response",
      "",
      report.provider_response.mean_response_seconds,
      "seconds",
    ],
    [
      "utilization",
      "room_nights_capacity",
      "",
      report.utilization.room_nights_capacity,
      "room nights",
    ],
    [
      "utilization",
      "room_nights_booked",
      "",
      report.utilization.room_nights_booked,
      "room nights",
    ],
    [
      "utilization",
      "shared_seats_capacity",
      "",
      report.utilization.shared_seats_capacity,
      "seats",
    ],
    [
      "utilization",
      "shared_seats_booked",
      "",
      report.utilization.shared_seats_booked,
      "seats",
    ],
    [
      "historical_utilization",
      "coverage_since",
      "",
      report.historical_capacity_since,
      "timestamp",
    ],
    ["historical_utilization", "individual_attendance", "", "unavailable", ""],
    ...(history
      ? [
          [
            "historical_utilization",
            "from_inclusive",
            "",
            history.from,
            "timestamp",
          ],
          [
            "historical_utilization",
            "to_exclusive",
            "",
            history.to,
            "timestamp",
          ],
          [
            "historical_utilization",
            "room_nights_capacity",
            "",
            history.totals.room_nights_capacity,
            "room nights",
          ],
          [
            "historical_utilization",
            "room_nights_booked",
            "",
            history.totals.room_nights_booked,
            "room nights",
          ],
          [
            "historical_utilization",
            "shared_seats_capacity",
            "",
            history.totals.shared_seats_capacity,
            "seats",
          ],
          [
            "historical_utilization",
            "shared_seats_booked",
            "",
            history.totals.shared_seats_booked,
            "seats",
          ],
          [
            "historical_utilization",
            "room_nights_completed",
            "",
            history.outcomes.room_nights_completed,
            "room nights",
          ],
          [
            "historical_utilization",
            "room_nights_no_show",
            "",
            history.outcomes.room_nights_no_show,
            "room nights",
          ],
          [
            "historical_utilization",
            "shared_seats_completed",
            "",
            history.outcomes.shared_seats_completed,
            "seats",
          ],
          [
            "historical_utilization",
            "shared_seats_no_show",
            "",
            history.outcomes.shared_seats_no_show,
            "seats",
          ],
        ]
      : []),
    ["support", "reply_target", "", report.support.reply_target_hours, "hours"],
    ["support", "within_target", "", report.support.within_target, "count"],
    ["support", "missed_target", "", report.support.missed_target, "count"],
    [
      "support",
      "awaiting_deadline",
      "",
      report.support.awaiting_deadline,
      "count",
    ],
    ["support", "opened", "", report.support.opened, "count"],
    ...report.support_sla.flatMap((row) => {
      const version =
        row.policy_version == null ? "untracked" : String(row.policy_version);
      const opened = ["support_sla", "opened", version, row.opened, "count"];
      if (row.policy_version == null) return [opened];
      return [
        opened,
        ["support_sla", "met", version, row.met, "count"],
        ["support_sla", "late", version, row.late, "count"],
        ["support_sla", "overdue", version, row.overdue, "count"],
        ["support_sla", "awaiting", version, row.awaiting, "count"],
        [
          "support_sla",
          "resolved_without_reply",
          version,
          row.resolved_without_reply,
          "count",
        ],
      ];
    }),

    ["support", "replied", "", report.support.replied, "count"],
    [
      "support",
      "mean_first_reply",
      "",
      report.support.mean_first_reply_seconds,
      "seconds",
    ],
  ];
  headers.set("Content-Type", "text/csv; charset=utf-8");
  headers.set(
    "Content-Disposition",
    `attachment; filename="findotrip-report-${from}-to-${to}.csv"`,
  );
  return new Response(csvDocument(rows), { headers });
}
