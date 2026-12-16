import { describe, expect, it } from "vitest";
import {
  confidenceNote,
  earlyLeagueNote,
  staleNote,
  withStale,
} from "@/web/price-check/trends/confidenceNote.ts";

// WP-51: what the price panel says under a unique's price.
describe("confidenceNote", () => {
  it("dims and warns on a low-confidence price", () => {
    expect(confidenceNote(1)).toEqual({
      level: "low",
      dim: true,
      text: "1 listing on poe.ninja: an unreliable price",
    });
    expect(confidenceNote(4).dim).toBe(true);
  });

  it("names the listing count otherwise, without dimming", () => {
    expect(confidenceNote(5)).toEqual({
      level: "medium",
      dim: false,
      text: "5 listings on poe.ninja",
    });
    expect(confidenceNote(20)).toEqual({
      level: "high",
      dim: false,
      text: "20 listings on poe.ninja",
    });
  });

  it("reads poe.ninja's 10,000 cap as at least that many", () => {
    expect(confidenceNote(10000).text).toBe("10,000+ listings on poe.ninja");
    expect(confidenceNote(9999).text).toBe("9,999 listings on poe.ninja");
  });
});

// Saved prices are shown at once, however old; past STALE_HOURS the price is
// dimmed and its age named in the same line.
describe("staleNote", () => {
  const HOUR_MS = 3600_000;

  it("says nothing about prices under 6 hours old", () => {
    expect(staleNote("ninja", 5.9 * HOUR_MS)).toBeUndefined();
    expect(staleNote("ggg", 0)).toBeUndefined();
    expect(staleNote("ninja", undefined)).toBeUndefined();
  });

  it("dims an older price and names its source and age", () => {
    expect(staleNote("ninja", 9 * HOUR_MS + 5 * 60_000)).toEqual({
      level: "low",
      dim: true,
      text: "poe.ninja price from 9 h ago",
    });
    expect(staleNote("ggg", 3 * 24 * HOUR_MS)?.text).toBe(
      "Currency Exchange rate from 3 d ago",
    );
  });

  it("joins a listing count, dimming it", () => {
    const stale = staleNote("ninja", 7 * HOUR_MS);
    expect(withStale(confidenceNote(40), stale)).toEqual({
      level: "high",
      dim: true,
      text: "40 listings on poe.ninja; poe.ninja price from 7 h ago",
    });
    expect(withStale(confidenceNote(40), undefined)).toEqual(
      confidenceNote(40),
    );
    expect(withStale(undefined, stale)).toEqual(stale);
  });
});

// WP-78: in a new league poe.ninja's unique prices are early asking prices.
// Radiant Grief (plain Lace Hood) on day 2 of Conquerors of Wraeclast showed
// 0.069 div (about 8.6 ex, 4,793 listings) and sold for about 1 ex.
describe("earlyLeagueNote", () => {
  it("dims a price with under 3 days of poe.ninja data", () => {
    expect(earlyLeagueNote([null, null, null, null, null, 0, 13.8])).toEqual({
      level: "low",
      dim: true,
      text: "2 days of poe.ninja data: early asking prices, sales can be far lower",
    });
    expect(earlyLeagueNote([null, null, null, null, null, null, 0])?.text).toBe(
      "1 day of poe.ninja data: early asking prices, sales can be far lower",
    );
  });

  it("says nothing from day 3 on or without a sparkline", () => {
    expect(earlyLeagueNote([null, null, null, null, 0, 5, 9])).toBeUndefined();
    expect(earlyLeagueNote([0, 1, 2, 3, 4, 5, 6])).toBeUndefined();
    expect(earlyLeagueNote([])).toBeUndefined();
    expect(earlyLeagueNote(undefined)).toBeUndefined();
  });

  it("joins the listing count, dimming it", () => {
    expect(
      withStale(
        confidenceNote(4793),
        earlyLeagueNote([null, null, null, null, null, 0, 13.8]),
      ),
    ).toEqual({
      level: "high",
      dim: true,
      text: "4,793 listings on poe.ninja; 2 days of poe.ninja data: early asking prices, sales can be far lower",
    });
  });
});
