import {
  Form,
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
} from "react-router";
import { createApiClient, ApiResponseError } from "../lib/api-client";
import { readBackendOrigin } from "../../server/config.mjs";

export const headers = () => ({ "Cache-Control": "no-store" });

export async function loader({ request }: LoaderFunctionArgs) {
  const id = new URL(request.url).searchParams.get("id")?.trim() ?? "";
  try {
    const client = createApiClient({
      origin: readBackendOrigin(process.env.API_INTERNAL_ORIGIN),
      cookie: request.headers.get("Cookie"),
    });
    if (!id) {
      await client.adminOperations();
      return data({ id, record: null, error: null, authorized: true });
    }
    const record = (await client.adminRequestDiagnostic(id)).data;
    return data({ id, record, error: null, authorized: true });
  } catch (error) {
    const status = error instanceof ApiResponseError ? error.status : 503;
    const messages: Record<number, string> = {
      401: "Sign in to look up requests.",
      403: "Administrator access is required.",
      404: "This API instance has no recent record for that request ID.",
      422: "Enter a valid request ID.",
    };
    return data(
      {
        id,
        record: null,
        error:
          messages[status] ??
          "Request diagnostics are temporarily unavailable.",
        authorized: status === 404 || status === 422,
      },
      { status },
    );
  }
}

export default function RequestDiagnostics() {
  const { id, record, error, authorized } = useLoaderData<typeof loader>();
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-3xl space-y-5 px-6 py-8"
    >
      <Link className="underline" to="/admin/operations">
        Operations
      </Link>
      <h1 className="text-3xl font-semibold">Request diagnostics</h1>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {authorized && (
        <Form method="get" className="account-card account-form">
          <label className="field">
            Request ID
            <input name="id" defaultValue={id} maxLength={36} required />
          </label>
          <button>Look up request</button>
          <p>
            Lookups cover recent server errors and validation failures on this
            API instance.
          </p>
        </Form>
      )}
      {record && (
        <dl className="account-card space-y-2 break-words">
          <dt>Request ID</dt>
          <dd>{record.request_id}</dd>
          <dt>Method and route</dt>
          <dd>
            {record.method} {record.route ?? "Unknown route"}
          </dd>
          <dt>HTTP status</dt>
          <dd>{record.status}</dd>
          <dt>Elapsed time</dt>
          <dd>{record.elapsed_ms} ms</dd>
          <dt>Observed at</dt>
          <dd>
            <time dateTime={record.observed_at}>{record.observed_at}</time>
          </dd>
        </dl>
      )}
    </main>
  );
}
