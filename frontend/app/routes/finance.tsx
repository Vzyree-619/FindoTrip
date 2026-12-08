import { AdminNavigation } from "../lib/admin-navigation";
import {
  Form,
  Link,
  data,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import { useFeedbackFocus } from "../lib/feedback-focus";
import {
  csrfCookie,
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "../lib/identity.server";

type S = components["schemas"];
export const headers = () => ({ "Cache-Control": "no-store" });
export const meta = () => [{ title: "Payments and finance · FindoTrip" }];

const issues: Record<string, string> = {
  GATEWAY_UNAVAILABLE:
    "Card checkout is unavailable. If you already opened checkout, check its status before trying again.",
  PAYMENT_ALREADY_SELECTED:
    "A payment method is already selected for this booking.",
  BOOKING_NOT_PAYABLE:
    "Payment opens when the provider confirms the booking and closes when service starts.",
  INSUFFICIENT_PAYABLE: "The available provider balance is too low.",
  REFUND_UNAVAILABLE:
    "Check the remaining refundable amount and settlement status.",
  PAYMENT_REQUIRES_REVIEW:
    "The previous checkout attempt needs administrator review.",
};
function errorMessage(status: number, body: unknown) {
  const code =
    (body as { error?: { code?: string } } | null)?.error?.code ?? "";
  return (
    issues[code] ??
    (
      {
        401: "Sign in to view payments and finance.",
        403: "Your account cannot perform this finance action.",
        404: "This record could not be found.",
        409: "The finance record changed. Refresh before retrying.",
        422: "Check the amount, reference, and required fields.",
      } as Record<number, string>
    )[status] ??
    "Finance is temporarily unavailable."
  );
}

export async function loader({ request, params }: LoaderFunctionArgs) {
  const base = {
    id: params.id ?? null,
    csrf: csrfCookie(request),
    key: crypto.randomUUID(),
    payment: null as S["PaymentView"] | null,
    statement: null as S["Statement"] | null,
    error: null as string | null,
    signIn: false,
  };
  try {
    const path = params.id
      ? `/api/v1/bookings/${encodeURIComponent(params.id)}/payment`
      : "/api/v1/finance";
    const { response, body } = await identityRequest(request, path);
    if (!response.ok)
      return data(
        {
          ...base,
          error: errorMessage(response.status, body),
          signIn: response.status === 401,
        },
        { status: response.status },
      );
    return data(
      params.id
        ? { ...base, payment: (body as S["PaymentResponse"]).data }
        : { ...base, statement: (body as S["StatementResponse"]).data },
    );
  } catch {
    return data({ ...base, error: errorMessage(503, null) }, { status: 503 });
  }
}

function minor(value: string | null) {
  const match = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(value?.trim() ?? "");
  return match
    ? (
        BigInt(match[1]) * 100n +
        BigInt((match[2] ?? "").padEnd(2, "0"))
      ).toString()
    : "";
}

export async function action({ request, params }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data({ error: "Security check failed." }, { status: 403 });
  try {
    const f = await readIdentityForm(request, 8192);
    const intent = f.get("intent");
    const idempotency_key = f.get("key");
    const amount_minor = minor(f.get("amount"));
    const reason = f.get("reason");
    let path = "/api/v1/finance";
    let input: unknown;
    if (params.id && intent === "confirm_offline_refund") {
      input = {
        idempotency_key,
        command: {
          action: intent,
          refund_id: f.get("refund_id"),
          evidence: f.get("evidence"),
        },
      };
    } else if (params.id) {
      if (intent !== "stripe" && intent !== "offline" && intent !== "refunds")
        return data({ error: "Unknown payment action." }, { status: 422 });
      path = `/api/v1/bookings/${encodeURIComponent(params.id)}/payment/${intent}`;
      input =
        intent === "stripe"
          ? undefined
          : intent === "offline"
            ? { reference: f.get("reference") }
            : { idempotency_key, amount_minor, reason };
    } else {
      const payout_id = f.get("payout_id");
      const booking_id = f.get("booking_id");
      const command =
        intent === "request_payout"
          ? { action: intent, amount_minor }
          : intent === "record_payout"
            ? { action: intent, payout_id, evidence: f.get("evidence") }
            : intent === "approve_payout" || intent === "fail_payout"
              ? { action: intent, payout_id, reason }
              : intent === "resolve"
                ? { action: intent, booking_id, resolution: reason }
                : intent === "dispute"
                  ? { action: intent, booking_id, reason }
                  : intent === "adjust"
                    ? {
                        action: intent,
                        provider_id: f.get("provider_id"),
                        amount_minor,
                        increase: f.get("direction") === "increase",
                        reason,
                      }
                    : null;
      if (!command)
        return data({ error: "Unknown finance action." }, { status: 422 });
      input = { idempotency_key, command };
    }
    const { response, body } = await identityRequest(
      request,
      path,
      "POST",
      input,
      false,
      f.get("csrf") ?? "",
    );
    if (!response.ok)
      return data(
        { error: errorMessage(response.status, body) },
        { status: response.status },
      );
    if (intent === "stripe") {
      const checkout = (body as S["PaymentResponse"]).data.payment
        ?.checkout_url;
      if (checkout) {
        const url = new URL(checkout);
        if (
          url.protocol === "https:" &&
          url.host === "checkout.stripe.com" &&
          !url.username &&
          !url.password
        )
          return redirect(url.href, 303);
      }
    }
    return redirect(
      params.id
        ? `/bookings/${encodeURIComponent(params.id)}/payment`
        : "/finance",
      303,
    );
  } catch {
    return data({ error: errorMessage(503, null) }, { status: 503 });
  }
}

function money(value: string) {
  const n = BigInt(value),
    absolute = n < 0n ? -n : n;
  return `PKR ${n < 0n ? "−" : ""}${absolute / 100n}.${String(absolute % 100n).padStart(2, "0")}`;
}
function label(value: string) {
  return value.replaceAll("_", " ");
}

export default function FinancePage() {
  const { id, csrf, key, payment, statement, error, signIn } =
    useLoaderData<typeof loader>();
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
      className="mx-auto max-w-4xl space-y-5 px-6 py-10"
    >
      {statement?.admin && <AdminNavigation />}
      <nav className="flex flex-wrap gap-4">
        <Link className="underline" to={id ? `/bookings/${id}` : "/bookings"}>
          {id ? "Booking" : "Bookings"}
        </Link>
        <Link className="underline" to="/finance">
          Provider finance
        </Link>
      </nav>
      <h1 className="text-3xl font-semibold">
        {id
          ? "Payment and refunds"
          : statement?.admin
            ? "Platform finance"
            : "Provider finance"}
      </h1>
      {(error || result?.error) && (
        <p ref={feedback} tabIndex={-1} role="alert" className="notice">
          {error || result?.error}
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
      {statement && (
        <>
          <section className="account-card">
            <p>Available {money(statement.available_minor)}</p>
            <p>Reserved for payouts {money(statement.reserved_minor)}</p>
          </section>
          {statement.can_request_payout && (
            <Form method="post" className="account-card account-form">
              {hidden("request_payout")}
              {amount}
              <button disabled={busy}>Request payout</button>
            </Form>
          )}
          {statement.payouts.length > 0 && (
            <section className="account-card space-y-3">
              <h2 className="text-xl font-semibold">Payouts</h2>
              {statement.payouts.map((p) => (
                <article key={p.id} className="space-y-2 border-t pt-3">
                  <p>
                    {money(p.amount_minor)} · {label(p.state)}
                    {statement.admin ? ` · Provider ${p.provider_id}` : ""}
                  </p>
                  {p.evidence && <p>Evidence {p.evidence}</p>}
                  {statement.admin &&
                    ["requested", "approved"].includes(p.state) && (
                      <>
                        <Form method="post" className="account-form">
                          {hidden(
                            p.state === "requested"
                              ? "approve_payout"
                              : "record_payout",
                          )}
                          <input type="hidden" name="payout_id" value={p.id} />
                          {p.state === "requested" ? (
                            reason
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
                        <Form method="post" className="account-form">
                          {hidden("fail_payout")}
                          <input type="hidden" name="payout_id" value={p.id} />
                          {reason}
                          <button disabled={busy}>Release failed payout</button>
                        </Form>
                      </>
                    )}
                </article>
              ))}
            </section>
          )}
          {statement.admin && (
            <Form method="post" className="account-card account-form">
              {hidden("adjust")}
              <label className="field">
                Provider ID
                <input name="provider_id" required />
              </label>
              <label className="field">
                Adjustment
                <select name="direction">
                  <option value="increase">Increase payable</option>
                  <option value="decrease">Decrease payable</option>
                </select>
              </label>
              {amount}
              {reason}
              <button disabled={busy}>Record adjustment</button>
            </Form>
          )}
          {(statement.can_request_payout || statement.admin) && (
            <Form method="post" className="account-card account-form">
              {hidden(statement.admin ? "resolve" : "dispute")}
              <label className="field">
                Booking ID
                <input name="booking_id" required />
              </label>
              {reason}
              <button disabled={busy}>
                {statement.admin
                  ? "Resolve commission dispute"
                  : "Dispute commission"}
              </button>
            </Form>
          )}
          {statement.disputes.length > 0 && (
            <section className="account-card">
              <h2 className="text-xl font-semibold">Commission disputes</h2>
              <ul>
                {statement.disputes.map((d) => (
                  <li key={d.booking_id}>
                    <Link
                      className="underline"
                      to={`/bookings/${d.booking_id}/payment`}
                    >
                      {d.booking_id}
                    </Link>{" "}
                    · {d.reason} · {d.resolution ?? "Awaiting review"}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="account-card">
            <h2 className="text-xl font-semibold">Recent ledger entries</h2>
            {statement.transfers.length ? (
              <ul className="divide-y">
                {statement.transfers.map((t) => (
                  <li key={t.id} className="py-2">
                    {money(t.amount_minor)} · Debit {label(t.debit)} · Credit{" "}
                    {label(t.credit)}
                    {statement.admin ? ` · Provider ${t.provider_id}` : ""}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No entries yet.</p>
            )}
          </section>
        </>
      )}
    </main>
  );
}
