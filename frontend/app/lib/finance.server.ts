import {
  data,
  redirect,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import { bookingLink, bookingArea } from "./booking-links";
import { serverClient, actionClient, apiFailure } from "./client.server";
import { csrfCookie, publicOrigin, readIdentityForm } from "./identity.server";

type S = components["schemas"];
const issues: Record<string, string> = {
  DUPLICATE_PAYOUT_EVIDENCE:
    "This settlement reference has already been recorded.",
  DUPLICATE_REFUND_EVIDENCE: "This refund reference has already been recorded.",
  DISPUTE_UNAVAILABLE:
    "Check the captured card payment and whether the dispute is already open or resolved.",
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
function errorMessage(status: number, code: string) {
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
  const query = new URL(request.url).searchParams;
  const section = query.get("section") ?? "ledger";
  const mine = query.get("mine") === "true";
  const state = query.get("state") ?? "";
  const before = query.get("before") ?? "";
  const base = {
    id: params.id ?? null,
    csrf: csrfCookie(request),
    key: crypto.randomUUID(),
    payment: null as S["PaymentView"] | null,
    page: null as S["FinancePage"] | null,
    error: null as string | null,
    signIn: false,
    mine,
    section,
    state,
    before,
  };
  const failure = (status: number, code: string) =>
    data(
      {
        ...base,
        error:
          status === 422
            ? "Check the finance section and filters."
            : errorMessage(status, code),
        signIn: status === 401,
      },
      { status },
    );
  const client = serverClient(request);
  try {
    if (params.id) base.payment = (await client.payment(params.id)).data;
    else {
      if (
        (section !== "ledger" &&
          section !== "payouts" &&
          section !== "disputes") ||
        ["section", "state", "mine", "before"].some(
          (k) => query.getAll(k).length > 1,
        ) ||
        (query.has("mine") && !mine && query.get("mine") !== "false") ||
        (query.has("before") && !before)
      )
        return failure(422, "");
      base.page = (
        await client.financePage(section, { state, mine, before })
      ).data;
    }
    return data(base);
  } catch (error) {
    const { status, code } = apiFailure(error);
    return failure(status, code);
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

function command(f: URLSearchParams): S["FinanceCommand"] | null {
  const action = f.get("intent");
  const amount_minor = minor(f.get("amount"));
  const payout_id = f.get("payout_id") ?? "";
  const booking_id = f.get("booking_id") ?? "";
  const reason = f.get("reason") ?? "";
  switch (action) {
    case "request_payout":
      return { action, amount_minor };
    case "record_payout":
      return { action, payout_id, evidence: f.get("evidence") ?? "" };
    case "approve_payout":
    case "fail_payout":
      return { action, payout_id, reason };
    case "resolve":
      return { action, booking_id, resolution: reason };
    case "dispute":
      return { action, booking_id, reason };
    case "adjust": {
      const direction = f.get("direction");
      if (direction !== "increase" && direction !== "decrease") return null;
      return {
        action,
        provider_id: f.get("provider_id") ?? "",
        amount_minor,
        increase: direction === "increase",
        reason,
      };
    }
    default:
      return null;
  }
}

export async function action({ request, params }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data({ error: "Security check failed." }, { status: 403 });
  let f: URLSearchParams;
  try {
    f = await readIdentityForm(request, 8192);
  } catch {
    return data({ error: "Form too large or invalid." }, { status: 413 });
  }
  const url = new URL(request.url);
  const client = actionClient(request, f.get("csrf"));
  const idempotency_key = f.get("key") ?? "";
  const invalid = () => data({ error: errorMessage(422, "") }, { status: 422 });
  try {
    if (!params.id) {
      const change = command(f);
      if (!change) return invalid();
      await client.financeAction({ idempotency_key, command: change });
      // Return to the same section, without a potentially outdated cursor.
      const q = new URLSearchParams();
      for (const key of ["mine", "section", "state"]) {
        const value = url.searchParams.get(key);
        if (value) q.set(key, value);
      }
      return redirect("/finance" + (q.size ? "?" + q : ""), 303);
    }
    const id = params.id;
    switch (f.get("intent")) {
      case "confirm_offline_refund":
        await client.financeAction({
          idempotency_key,
          command: {
            action: "confirm_offline_refund",
            refund_id: f.get("refund_id") ?? "",
            evidence: f.get("evidence") ?? "",
          },
        });
        break;
      case "stripe": {
        const checkout = (await client.startCardCheckout(id)).data.payment
          ?.checkout_url;
        if (checkout) {
          const destination = new URL(checkout);
          if (
            destination.protocol === "https:" &&
            destination.host === "checkout.stripe.com" &&
            !destination.username &&
            !destination.password
          )
            return redirect(destination.href, 303);
        }
        break;
      }
      case "offline":
        await client.submitOfflinePayment(id, {
          reference: f.get("reference") ?? "",
        });
        break;
      case "refunds":
        await client.requestRefund(id, {
          idempotency_key,
          amount_minor: minor(f.get("amount")),
          reason: f.get("reason") ?? "",
        });
        break;
      default:
        return invalid();
    }
    return redirect(bookingLink(id, bookingArea(url.search), "payment"), 303);
  } catch (error) {
    const { status, code } = apiFailure(error);
    return data({ error: errorMessage(status, code) }, { status });
  }
}
