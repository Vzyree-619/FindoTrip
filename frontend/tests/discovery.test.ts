import { test } from "node:test";
import assert from "node:assert/strict";
import { canonicalLocation, catalogQuery } from "../app/lib/discovery.ts";

test("category filters use a single allowlist for hydrated search and subsequent page links", () => {
  const filters = new URLSearchParams(
    "city=Hunza&city=Second&provider_id=AbC&email=private&limit=2000&utm_source=social&sort=&q=+trip+",
  );
  assert.deepEqual(catalogQuery(filters), {
    city: "Hunza",
    provider_id: "AbC",
    q: "trip",
  });
});

test("canonical URLs retain resource IDs and basic pagination while excluding tracking and filters", () => {
  for (const [path, search, expected, filtered] of [
    ["/", "?utm_campaign=favorites", "/", false],
    ["/CaTalog/", "?utm_source=test&page=2", "/catalog?page=2", false],
    ["/catalog", "?page=2&city=Hunza", "/catalog", true],
    ["/catalog", "?page=2&page=3", "/catalog", true],
    ["/Hosts/AZbc", "?q=stay", "/hosts/AZbc", true],
    ["/listings/xYZ/REVIEWS/", "?source=fb", "/listings/xYZ/reviews", false],
    ["/Weather", "?point=123", "/weather", true],
    ["/availability/ABC", "?resource_id=t", "/availability/ABC", true],
    ["/careers", "?page=3", "/careers?page=3", false],
    ["/date-search", "?quantity=2", "/date-search", true],
  ] as const)
    assert.deepEqual(canonicalLocation(path, search), {
      path: expected,
      filtered,
    });
});
