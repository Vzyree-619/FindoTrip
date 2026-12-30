import assert from "node:assert/strict";
import { test } from "node:test";
import { bookingArea, bookingLink } from "../app/lib/booking-links.ts";
import {
  workspaceArea,
  destinationActive,
  workspaceSections,
} from "../app/lib/workspace-navigation.ts";

const traveler = { id: "a", name: "Test", admin: false, provider: false };
test("booking navigation preserves a known workspace without granting roles", () => {
  for (const role of ["admin", "provider"] as const) {
    for (const page of ["", "payment", "voucher"] as const) {
      const url = new URL(
        bookingLink("demo", role, page),
        "https://example.test",
      );
      assert.equal(bookingArea(url.search), role);
      assert.equal(
        workspaceArea(url.pathname, url.search, { ...traveler, [role]: true }),
        role === "admin" ? "Administration" : "Provider",
      );
      assert.equal(
        workspaceArea(url.pathname, url.search, traveler),
        "Traveler",
      );
    }
  }
  assert.equal(
    bookingLink("a/b", bookingArea("?view=https://example.test")),
    "/bookings/a%2Fb",
  );
  assert.equal(
    workspaceArea("/bookings", "?provider=true", traveler),
    "Traveler",
  );
  assert.equal(workspaceArea("/admin/overview", "", traveler), "Traveler");
});
test("primary dashboard links have a single current page and unique destinations", () => {
  for (const area of ["Traveler", "Provider", "Administration"] as const) {
    const urls = workspaceSections(area).flatMap(([, items]) =>
      items.map(([path]) => path),
    );
    assert.equal(new Set(urls).size, urls.length);
    for (const target of urls.filter((path) => !path.includes("#"))) {
      const path = target.split("?")[0];
      assert.deepEqual(
        urls.filter((to) => destinationActive(path, to)),
        [target],
      );
    }
  }
  assert(destinationActive("/admin/accounts/one", "/admin/accounts"));
  assert(destinationActive("/inventory/one", "/manage"));
  assert(!destinationActive("/admin/bookings/calendar", "/admin/bookings"));
});
test("dual-role finance never opens a provider request form under platform navigation", () => {
  const dualRole = { ...traveler, provider: true, admin: true };
  assert.equal(workspaceArea("/finance", "", dualRole), "Administration");
  assert.equal(
    workspaceArea("/finance", "?section=payouts&mine=true", dualRole),
    "Provider",
  );
  assert.equal(workspaceArea("/finance", "?mine=true", traveler), "Traveler");
  assert.equal(
    workspaceArea("/finance", "?mine=false", { ...traveler, provider: true }),
    "Provider",
  );
});
