import { describe, expect, test } from "bun:test";
import {
  calculateCombinedOdds,
  calculatePotentialProfit,
  calculatePotentialReturn,
  splitCommunityPurchase,
} from "../src/lib/communityCodeMath";

describe("community code calculations", () => {
  test("multiplies selection odds and rounds to four decimal places", () => {
    expect(calculateCombinedOdds([{ odds: 1.5 }, { odds: 2 }, { odds: 2.83333 }])).toBe(8.5);
  });

  test("calculates the mockup return for a ₦2,000 stake at 8.50 odds", () => {
    expect(calculatePotentialReturn(2000, 8.5)).toBe(17000);
    expect(calculatePotentialProfit(2000, 8.5)).toBe(15000);
  });

  test("allocates a ₦50 unlock as 80% to the publisher and 20% to SPORTY CODES", () => {
    expect(splitCommunityPurchase(50)).toEqual({ platformCommission: 10, publisherEarnings: 40 });
  });

  test("rejects invalid selection odds and non-positive stake values", () => {
    expect(calculateCombinedOdds([{ odds: 0 }, { odds: 2 }])).toBe(0);
    expect(calculatePotentialReturn(0, 2)).toBe(0);
  });
});