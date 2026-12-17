"use client";

export interface TestSeriesItem {
  id: number;
  title: string;
  slug: string;
  thumbnail?: string;
  description: string;
  price: string;
  discount_price: string | null;
  effective_price: string;
  total_tests: number;
  validity_days: number;
  is_active: boolean;
  created_at: string;
}

interface TestSeriesCardProps {
  series: TestSeriesItem;
  isPurchased: boolean;
  isBuying: boolean;
  onBuy: (seriesId: number) => void;
}

export default function TestSeriesCard({
  series,
  isPurchased,
  isBuying,
  onBuy,
}: TestSeriesCardProps) {
  const hasDiscount =
    series.discount_price !== null &&
    parseFloat(series.discount_price) < parseFloat(series.price);

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#171717] bg-[#fff3e4] shadow-[4px_4px_0px_#171717] transition-transform duration-200 hover:-translate-y-1">
      <div>
        {series.thumbnail ? (
          <div className="h-44 w-full overflow-hidden border-b-2 border-[#171717] bg-[#ffe3c3]">
            <img
              src={series.thumbnail}
              alt={series.title}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="flex h-32 w-full items-center justify-center border-b-2 border-[#171717] bg-gradient-to-br from-[#ffe3c3] to-[#f7c894]">
            <span className="rounded-md border border-[#171717]/30 bg-[#fff3e4] px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider text-[#b45309]">
              SIMS CBT Series
            </span>
          </div>
        )}

        <div className="p-6 pb-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-md bg-[#171717] px-2.5 py-1 font-mono text-xs font-semibold text-[#ffe3c3]">
              {series.total_tests} CBT Tests
            </span>
            <span className="rounded-md border border-[#171717]/30 bg-[#ffe3c3] px-2.5 py-1 font-mono text-xs font-medium text-[#171717]">
              {series.validity_days} Days Validity
            </span>
          </div>

          <h2 className="mb-2 text-xl font-extrabold tracking-tight text-[#171717]">
            {series.title}
          </h2>

          <p className="mb-6 text-sm leading-relaxed text-[#171717]/80">
            {series.description ||
              "Full-length NIMCET pattern Computer Based Tests with detailed performance analysis."}
          </p>
        </div>
      </div>

      <div className="border-t border-[#171717]/15 p-6 pt-4">
        <div className="mb-4 flex items-baseline gap-2.5">
          <span className="text-2xl font-black text-[#b45309]">
            ₹{series.effective_price}
          </span>
          {hasDiscount && (
            <span className="text-sm font-medium text-[#171717]/50 line-through">
              ₹{series.price}
            </span>
          )}
        </div>

        {isPurchased ? (
          <button
            type="button"
            disabled
            className="w-full cursor-default rounded-xl border-2 border-[#171717] bg-[#171717]/10 px-4 py-2.5 text-sm font-bold text-[#171717]"
          >
            Already Purchased
          </button>
        ) : (
          <button
            type="button"
            disabled={isBuying}
            onClick={() => onBuy(series.id)}
            className="w-full cursor-pointer rounded-xl border-2 border-[#171717] bg-[#171717] px-4 py-2.5 text-sm font-bold text-[#ffe3c3] transition-colors hover:bg-[#b45309] hover:border-[#b45309] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isBuying ? "Creating Order..." : "Enroll Now"}
          </button>
        )}
      </div>
    </article>
  );
}
