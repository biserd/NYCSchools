import assert from "node:assert/strict";
import test from "node:test";
import { MAP_BOROUGH_OPTIONS, compatibleMapDistrict, mapBoroughForDistrict, matchesMapBorough, parseMapBorough } from "../shared/map-borough";

test("valid borough links restore the canonical selector value", () => {
  assert.deepEqual(MAP_BOROUGH_OPTIONS.map(option => option.value), ["all", "bronx", "brooklyn", "manhattan", "queens", "staten-island"]);
  for (const option of MAP_BOROUGH_OPTIONS) {
    assert.equal(parseMapBorough(option.value), option.value);
  }
  assert.equal(parseMapBorough("  Staten Island  "), "staten-island");
  assert.equal(parseMapBorough("The Bronx"), "bronx");
  assert.equal(parseMapBorough(null), "all");
  assert.equal(parseMapBorough("Long Island"), "all");
});

test("the map filters mixed borough names and codes without a ZIP code", () => {
  const rows = [
    { id: "public", borough: "Q", dbn: "24Q001" },
    { id: "public without borough", borough: null, dbn: "30Q002" },
    { id: "private", borough: "Queens" },
    { id: "early-childhood", borough: "q" },
    { id: "2-k", borough: "QUEENS" },
    { id: "different borough", borough: "Brooklyn" },
    { id: "unknown", borough: null },
  ];
  assert.deepEqual(rows.filter(row => matchesMapBorough("queens", row.borough, row.dbn)).map(row => row.id),
    ["public", "public without borough", "private", "early-childhood", "2-k"]);
  assert.ok(rows.every(row => matchesMapBorough("all", row.borough, row.dbn)));
  assert.equal(matchesMapBorough("queens", "Brooklyn", "30Q002"), false, "the reported borough takes precedence over a DBN");
  assert.equal(matchesMapBorough("queens", null, "provider-30Q002"), false);
  assert.equal(matchesMapBorough("staten-island", "R"), true);
});

test("changing borough keeps only compatible districts, including Brooklyn's District 32", () => {
  assert.equal(mapBoroughForDistrict("32"), "brooklyn");
  assert.equal(mapBoroughForDistrict("31"), "staten-island");
  assert.equal(mapBoroughForDistrict("24"), "queens");
  assert.equal(mapBoroughForDistrict("24junk"), undefined);
  assert.equal(compatibleMapDistrict("queens", "24"), "24");
  assert.equal(compatibleMapDistrict("brooklyn", "32"), "32");
  assert.equal(compatibleMapDistrict("queens", "2"), "all");
  assert.equal(compatibleMapDistrict("all", "2"), "2", "district-only URLs still work");
  assert.equal(compatibleMapDistrict("queens", null), "all");
});
