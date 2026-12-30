import { test } from "node:test";
import assert from "node:assert/strict";
import {
  workspacePageLink,
  workspacePages,
} from "../app/lib/workspace-pages.ts";
import { createApiClient } from "../../packages/api-client/src/index.ts";
import { isWorkspace } from "../../packages/api-client/src/validation/workspace.ts";

test("each traveler list moves independently and drops unrelated query parameters", () => {
  const pages = workspacePages(
    "?favorites=saved.1&eligible=trip.2&written=grade.3&export_failed=1&email=private",
  );
  assert.deepEqual(pages, {
    favorites: "saved.1",
    eligible: "trip.2",
    written: "grade.3",
  });
  assert.equal(
    workspacePageLink(pages, "eligible", "trip.4"),
    "/workspace?favorites=saved.1&eligible=trip.4&written=grade.3#reviews",
  );
  assert.equal(
    workspacePageLink(pages, "favorites"),
    "/workspace?eligible=trip.2&written=grade.3#favorites",
  );
  assert.equal(
    workspacePageLink({ written: "grade.3" }, "written"),
    "/workspace#written",
  );
  for (const invalid of [
    "?written=",
    "?written=a&written=b",
    "?favorites=" + "x".repeat(101),
    "?eligible=%2Faccount",
  ])
    assert.throws(() => workspacePages(invalid), RangeError);
});

const instant = "2026-12-02T11:00:00+05:00";
const visit = {
  booking_id: "trip",
  title: "Orchard",
  reminder: false,
  service_end: instant,
};
const review = {
  id: "r",
  booking_id: "trip",
  booking_title: "Orchard",
  listing_id: "l",
  can_edit: true,
  state: "visible",
  photo_ids: [],
  report_reasons: [],
  reports: 0,
  quality: 4,
  communication: 5,
  value_score: 3,
  created_at: instant,
  author: "Test",
  body: "Lovely terrace.",
};
const workspace = {
  trips: [],
  favorites: [],
  eligible: [visit],
  written: [review],
  invitations: [],
  received: [],
  flagged: [],
  deletion_requested: false,
  admin: false,
  next_eligible: "more",
  next_written: null,
  next_favorites: null,
};
const envelope = (data: unknown) => ({ data, request_id: "example" });

test("workspace validates edit permissions, trip dates, page sizes and continuations", () => {
  assert(isWorkspace(envelope(workspace), 1));
  for (const change of [
    { written: [{ ...review, can_edit: "yes" }] },
    { written: [{ ...review, state: "hidden" }] },
    { written: [{ ...review, booking_id: null }] },
    { written: [{ ...review, booking_title: null }] },
    { eligible: [{ ...visit, service_end: "invalid" }] },
    { eligible: [visit, visit] },
    { eligible: [] },
    { next_eligible: "" },
    { next_written: 123 },
    { next_favorites: "more" },
  ])
    assert(!isWorkspace(envelope({ ...workspace, ...change }), 1));
});

test("workspace transport preserves the unpaged call and explicitly encodes traveler list positions", async () => {
  const urls: string[] = [];
  const api = createApiClient({
    origin: "https://example.test",
    fetch: async (url) => {
      urls.push(String(url));
      return Response.json(envelope({ ...workspace, next_eligible: null }));
    },
  });
  await api.workspace();
  await api.workspace(true, {
    size: 1,
    favorites: "s.1",
    eligible: "e.2",
    written: "w.3",
  });
  assert.deepEqual(urls, [
    "https://example.test/api/v1/me/workspace",
    "https://example.test/api/v1/me/workspace?traveler_only=true&page_size=1&favorites_after=s.1&eligible_after=e.2&written_after=w.3",
  ]);
});
