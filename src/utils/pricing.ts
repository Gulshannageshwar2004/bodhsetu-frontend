export interface YearlyPricing {
  basePrice: number;
  activePrice: number;
  discountPercent: number;
  savings: number;
  isOfferActive: boolean;
  offerLabel: string;
  validUntilLabel: string;
  endDateIso: string;
}

const BASE_YEARLY_PRICE = 499;
const OFFER_YEARLY_PRICE = 299;
const OFFER_DISCOUNT_PERCENT = 40;
const OFFER_LABEL = "New Year Offer";
const OFFER_VALID_UNTIL_LABEL = "22 Jan";

// Explicit IST (+05:30) timestamps — identical on Vercel (UTC) and Indian browsers
const OFFER_START_MS = Date.parse("2026-12-19T00:00:00+05:30");
const OFFER_END_MS = Date.parse("2027-01-22T23:59:59+05:30");

export function getYearlyPricing(nowMs: number = Date.now()): YearlyPricing {
  const isOfferActive = nowMs >= OFFER_START_MS && nowMs <= OFFER_END_MS;
  const activePrice = isOfferActive ? OFFER_YEARLY_PRICE : BASE_YEARLY_PRICE;

  return {
    basePrice: BASE_YEARLY_PRICE,
    activePrice,
    discountPercent: isOfferActive ? OFFER_DISCOUNT_PERCENT : 0,
    savings: BASE_YEARLY_PRICE - activePrice,
    isOfferActive,
    offerLabel: OFFER_LABEL,
    validUntilLabel: OFFER_VALID_UNTIL_LABEL,
    endDateIso: "2027-01-22T23:59:59+05:30",
  };
}