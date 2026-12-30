import { bookingLink, bookingArea } from "../lib/booking-links";
import {
  Form,
  Link,
  useLoaderData,
  useActionData,
  useNavigation,
  useLocation,
  type MetaFunction,
} from "react-router";
import { loader, action } from "../lib/finance.server";
import { price } from "../lib/listing";
import { localTime } from "../lib/local-time";
import { useFeedbackFocus } from "../lib/feedback-focus";
import { Arrow } from "../components/brand";
import { useViewer } from "../root";
import styles from "../styles/finance.css?url";
export { action, loader };
export const links = () => [{ rel: "stylesheet", href: styles }];
export const headers = () => ({ "Cache-Control": "no-store" });
export const meta: MetaFunction<typeof loader> = ({ data }) => [
  {
    title:
      (data?.id
        ? "Payment and refunds"
        : data?.page?.statement.admin
          ? "Platform finance"
          : "Provider finance") + " · FindoTrip",
  },
];

const money = (value: string) => "PKR " + price(value);

function link(mine: boolean, section: string, state?: string, before?: string) {
  return (
    "/finance?" +
    new URLSearchParams({
      section,
      ...(mine ? { mine: "true" } : {}),
      ...(state ? { state } : {}),
      ...(before ? { before } : {}),
    })
  );
}

function label(value: string) {
  return value.replaceAll("_", " ");
}

export default function FinancePage() {
  const {
    id,
    csrf,
    key,
    payment,
    page,
    section,
    state,
    before,
    mine,
    error,
    signIn,
  } = useLoaderData<typeof loader>();
  const statement = page?.statement;
  const viewer = useViewer();
  const area = bookingArea(useLocation().search);
  const result = useActionData<typeof action>();
  const feedback = useFeedbackFocus<HTMLParagraphElement>(result);
  const busy = useNavigation().state !== "idle";
  const hidden = (intent: string) => (
    <>
      <input type="hidden" name="intent" value={intent} />
      <input type="hidden" name="csrf" value={csrf} />
      <input type="hidden" name="key" value={key} />
    </>
  );
  const amount = (
    <label className="field">
      Amount in PKR
      <input name="amount" inputMode="decimal" required placeholder="100.00" />
    </label>
  );
  const reason = (
    <label className="field">
      Reason
      <input name="reason" maxLength={400} required />
    </label>
  );
  return (
    <main
      id="main"
      tabIndex={-1}
      className={
        id ? "mx-auto max-w-3xl space-y-5 px-6 py-10" : "finance-page space-y-5"
      }
    >
      {id && (
        <Link className="back-link" to={bookingLink(id, area)}>
          Back to booking
        </Link>
      )}
      <div className="page-heading">
        <div>
          <h1>
            {id
              ? "Payment and refunds"
              : statement?.admin
                ? "Platform finance"
                : "Provider finance"}
          </h1>
          {page && (
            <p>
              {page.statement.admin ? "All providers" : "Your provider account"}{" "}
              · As of <time dateTime={page.as_of}>{localTime(page.as_of)}</time>
            </p>
          )}
        </div>
        {page && (
          <div className="wrap-actions">
            {viewer?.admin && viewer.provider && (
              <Link className="text-link" to={link(!mine, "ledger")}>
                {mine ? "View platform" : "View my account"} <Arrow />
              </Link>
            )}
            {page.statement.admin && (
              <Link className="action secondary" to="/admin/reports">
                Platform reports <Arrow />
              </Link>
            )}
          </div>
        )}
      </div>
      {(error || result?.error) && (
        <p ref={feedback} tabIndex={-1} role="alert" className="notice">
          {error || result?.error}{" "}
          {error && !id && !signIn && (
            <Link className="underline" to={link(mine, "ledger")}>
              Back to ledger
            </Link>
          )}
        </p>
      )}
      {signIn && (
        <Link className="underline" to="/login">
          Sign in
        </Link>
      )}
      {payment && (
        <>
          {payment.payment ? (
            <section className="account-card space-y-2">
              <h2 className="text-xl font-semibold">Payment record</h2>
              <p>
                {money(payment.payment.gross_minor)} ·{" "}
                {payment.payment.method === "stripe"
                  ? "Stripe sandbox"
                  : "Offline"}{" "}
                · {label(payment.payment.state)}
              </p>
              {payment.payment.offline_reference && (
                <p>Reference {payment.payment.offline_reference}</p>
              )}
              {(payment.payment.state === "pending" ||
                payment.payment.state === "failed") && (
                <p>
                  <Link className="underline" reloadDocument to="">
                    Refresh verified status
                  </Link>
                </p>
              )}
            </section>
          ) : (
            <p>No payment recorded. Payment opens after confirmation.</p>
          )}
          {payment.may_pay &&
            payment.card_available &&
            (!payment.payment ||
              (payment.payment.method === "stripe" &&
                ["pending", "failed"].includes(payment.payment.state))) && (
              <Form
                method="post"
                className="account-card account-form"
                reloadDocument
              >
                {hidden("stripe")}
                <p>Test checkout uses Stripe’s hosted page.</p>
                <button disabled={busy}>
                  {payment.payment
                    ? "Resume Stripe test checkout"
                    : "Open Stripe test checkout"}
                </button>
              </Form>
            )}
          {payment.may_pay && !payment.payment && (
            <Form method="post" className="account-card account-form">
              {hidden("offline")}
              <label className="field">
                Offline payment reference
                <input name="reference" maxLength={200} required />
              </label>
              <p>
                Enter a receipt reference. Your provider confirms receipt
                separately.
              </p>
              <button disabled={busy}>Submit offline reference</button>
            </Form>
          )}
          {payment.refunds.length > 0 && (
            <section className="account-card">
              <h2 className="text-xl font-semibold">Refunds</h2>
              <ul>
                {payment.refunds.map((r) => (
                  <li key={r.id}>
                    {money(r.amount_minor)} · {label(r.state)}
                    {r.offline_evidence && (
                      <p>Reference {r.offline_evidence}</p>
                    )}
                    {payment.admin &&
                      payment.payment?.method === "offline" &&
                      r.state === "review" && (
                        <Form method="post" className="account-form">
                          {hidden("confirm_offline_refund")}
                          <input type="hidden" name="refund_id" value={r.id} />
                          <label className="field">
                            External refund reference
                            <input name="evidence" required maxLength={200} />
                          </label>
                          <button disabled={busy}>Record offline refund</button>
                        </Form>
                      )}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {payment.admin &&
            payment.payment &&
            ["captured", "offline_confirmed"].includes(
              payment.payment.state,
            ) && (
              <Form method="post" className="account-card account-form">
                {hidden("refunds")}
                {amount}
                {reason}
                <button disabled={busy}>Request refund</button>
              </Form>
            )}
        </>
      )}
      {page && statement && (
        <>
          <section
            className="account-card ledger-balances"
            aria-label="Account balances"
          >
            <div>
              <h2>
                {statement.admin
                  ? "Net provider payable"
                  : "Available for payout"}
              </h2>
              <strong>{money(statement.available_minor)}</strong>
            </div>
            <div>
              <h2>Reserved for payouts</h2>
              <strong>{money(statement.reserved_minor)}</strong>
            </div>
            <div>
              <h2>Commission posted</h2>
              <strong>{money(page.commission_minor)}</strong>
            </div>
            <p>
              All-time ledger balances in PKR. Offline payments go directly to
              providers and do not add to these balances.
            </p>
          </section>
          <div className="finance-links">
            <nav aria-label="Finance activity">
              <Link
                aria-current={section === "ledger" ? "page" : undefined}
                to={link(mine, "ledger")}
              >
                Ledger
              </Link>
              <Link
                aria-current={section === "payouts" ? "page" : undefined}
                to={link(mine, "payouts")}
              >
                Payouts
              </Link>
              <Link
                aria-current={section === "disputes" ? "page" : undefined}
                to={link(mine, "disputes")}
              >
                Disputes
              </Link>
            </nav>
            <div className="wrap-actions">
              <Link className="text-link" to={link(mine, "payouts", "pending")}>
                {page.pending_payouts} pending{" "}
                {page.pending_payouts === 1 ? "payout" : "payouts"} <Arrow />
              </Link>
              <Link className="text-link" to={link(mine, "disputes", "open")}>
                {page.open_disputes} open{" "}
                {page.open_disputes === 1 ? "dispute" : "disputes"} <Arrow />
              </Link>
            </div>
          </div>
          {section === "ledger" && statement.admin && (
            <details className="account-card finance-command">
              <summary>Record a provider adjustment</summary>
              <Form method="post" className="account-form">
                {hidden("adjust")}
                <label className="field">
                  Provider ID
                  <input name="provider_id" required />
                </label>
                <label className="field">
                  Adjustment
                  <select name="direction" required defaultValue="">
                    <option value="" disabled>
                      Choose a direction
                    </option>
                    <option value="increase">Increase payable</option>
                    <option value="decrease">Decrease payable</option>
                  </select>
                </label>
                {amount}
                {reason}
                <button disabled={busy}>Record adjustment</button>
              </Form>
            </details>
          )}
          {section === "payouts" && statement.can_request_payout && (
            <section className="account-card finance-command">
              <h2>Request a payout</h2>
              {BigInt(statement.available_minor) > 0n ? (
                <Form className="account-form" method="post">
                  {hidden("request_payout")}
                  {amount}
                  <button disabled={busy}>Request payout</button>
                </Form>
              ) : (
                <p>
                  You can request a payout once a positive payable balance is
                  posted.
                </p>
              )}
            </section>
          )}
          {section === "disputes" && !statement.admin && (
            <details className="account-card finance-command">
              <summary>Dispute a commission</summary>
              <p>Use the booking ID of a captured card payment.</p>
              <Form className="account-form" method="post">
                {hidden("dispute")}
                <label className="field">
                  Booking ID
                  <input name="booking_id" required />
                </label>
                {reason}
                <button disabled={busy}>Dispute commission</button>
              </Form>
            </details>
          )}
          <section className="account-card finance-entries">
            <div className="section-heading">
              <h2>
                {section === "ledger"
                  ? "Recent ledger entries"
                  : section === "payouts"
                    ? "Payouts"
                    : "Commission disputes"}
              </h2>
              {section !== "ledger" && (
                <Form
                  method="get"
                  className="entry-filter"
                  key={section + state}
                >
                  {mine && <input type="hidden" name="mine" value="true" />}
                  <input type="hidden" name="section" value={section} />
                  <label className="field">
                    <span className="sr-only">Status</span>
                    <select name="state" defaultValue={state}>
                      <option value="">All statuses</option>
                      {(section === "payouts"
                        ? ["pending", "requested", "approved", "paid", "failed"]
                        : ["open", "resolved"]
                      ).map((value) => (
                        <option key={value} value={value}>
                          {value === "pending"
                            ? "Requested or approved"
                            : value.charAt(0).toUpperCase() + value.slice(1)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button className="secondary" disabled={busy}>
                    Filter
                  </button>
                </Form>
              )}
            </div>
            {section === "ledger" && statement.transfers.length > 0 && (
              <ol className="ledger-list">
                {statement.transfers.map((t) => (
                  <li key={t.id}>
                    <div>
                      <time dateTime={t.created_at}>
                        {localTime(t.created_at)}
                      </time>
                      {statement.admin && (
                        <small>
                          Provider <bdi>{t.provider_id}</bdi>
                        </small>
                      )}
                    </div>
                    <div className="money-path">
                      <span>
                        <span className="sr-only">Debit </span>
                        {label(t.debit)}
                      </span>
                      <Arrow />
                      <span>
                        <span className="sr-only">Credit </span>
                        {label(t.credit)}
                      </span>
                    </div>
                    <strong>{money(t.amount_minor)}</strong>
                  </li>
                ))}
              </ol>
            )}
            {statement.transfers.length > 0 && (
              <p className="ledger-key">
                The arrow runs from the debited account to the credited account.
              </p>
            )}
            {statement.payouts.map((p) => (
              <article className="statement-row" key={p.id}>
                <div>
                  <h3>
                    {money(p.amount_minor)}{" "}
                    <span className="state-label" data-state={p.state}>
                      {label(p.state)}
                    </span>
                  </h3>
                  <p>
                    Requested{" "}
                    <time dateTime={p.created_at}>
                      {localTime(p.created_at)}
                    </time>
                  </p>
                  <p>
                    Payout <bdi>{p.id}</bdi>
                  </p>
                  {statement.admin && (
                    <p>
                      Provider <bdi>{p.provider_id}</bdi>
                    </p>
                  )}
                  {p.evidence && <p>Evidence {p.evidence}</p>}
                </div>
                {statement.admin &&
                  (p.state === "requested" || p.state === "approved") && (
                    <div className="statement-decisions">
                      <details>
                        <summary>
                          {p.state === "requested"
                            ? "Review request"
                            : "Record settlement"}
                        </summary>
                        <Form method="post" className="account-form">
                          {hidden(
                            p.state === "requested"
                              ? "approve_payout"
                              : "record_payout",
                          )}
                          <input type="hidden" name="payout_id" value={p.id} />
                          {p.state === "requested" ? (
                            <label className="field">
                              Approval reason
                              <input name="reason" maxLength={200} required />
                            </label>
                          ) : (
                            <label className="field">
                              External settlement reference
                              <input name="evidence" required maxLength={200} />
                            </label>
                          )}
                          <button disabled={busy}>
                            {p.state === "requested"
                              ? "Approve payout"
                              : "Record external settlement"}
                          </button>
                        </Form>
                      </details>
                      <details>
                        <summary>Release a failed payout</summary>
                        <Form method="post" className="account-form">
                          {hidden("fail_payout")}
                          <input type="hidden" name="payout_id" value={p.id} />
                          <label className="field">
                            Failure reason
                            <input name="reason" maxLength={200} required />
                          </label>
                          <button className="danger" disabled={busy}>
                            Release failed payout
                          </button>
                        </Form>
                      </details>
                    </div>
                  )}
              </article>
            ))}
            {statement.disputes.map((d) => (
              <article className="statement-row" key={d.booking_id}>
                <div>
                  <h3>
                    <Link
                      className="text-link"
                      to={bookingLink(
                        d.booking_id,
                        statement.admin ? "admin" : "provider",
                        "payment",
                      )}
                    >
                      Booking payment <Arrow />
                    </Link>
                  </h3>
                  <p>
                    Booking <bdi>{d.booking_id}</bdi>
                  </p>
                  {statement.admin && (
                    <p>
                      Provider <bdi>{d.provider_id}</bdi>
                    </p>
                  )}
                  <p>{d.reason}</p>
                  <p>
                    {d.resolution ? (
                      <>Resolution · {d.resolution}</>
                    ) : (
                      "Awaiting review"
                    )}
                  </p>
                </div>
                {statement.admin && !d.resolution && (
                  <Form method="post" className="account-form">
                    {hidden("resolve")}
                    <input
                      type="hidden"
                      name="booking_id"
                      value={d.booking_id}
                    />
                    <label className="field">
                      Resolution
                      <textarea name="reason" maxLength={400} required />
                    </label>
                    <button disabled={busy}>Resolve commission dispute</button>
                  </Form>
                )}
              </article>
            ))}
            {statement.payouts.length +
              statement.transfers.length +
              statement.disputes.length ===
              0 && (
              <p className="ledger-key">
                {before
                  ? "No more records in this view."
                  : state
                    ? "No records match this status."
                    : section === "ledger"
                      ? "No entries yet."
                      : section === "payouts"
                        ? "No payouts requested yet."
                        : "No commission disputes recorded."}
              </p>
            )}
            {(before || page.next_before) && (
              <nav className="pagination" aria-label="Finance pages">
                {before && (
                  <Link to={link(mine, section, state)}>First page</Link>
                )}
                {page.next_before && (
                  <Link
                    rel="next"
                    to={link(mine, section, state, page.next_before)}
                  >
                    More {section === "ledger" ? "entries" : section} <Arrow />
                  </Link>
                )}
              </nav>
            )}
          </section>
        </>
      )}
    </main>
  );
}
