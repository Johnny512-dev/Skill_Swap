import { Star } from 'lucide-react';

export default function StarRating({
  rating = 0,
  size = 16,
  interactive = false,
  onChange = null,
  showValue = false
}) {
  const rounded = Math.round(Number(rating) || 0);

  return (
    <div className="inline-flex items-center gap-1">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = interactive ? star <= Number(rating) : star <= rounded;
          if (interactive) {
            return (
              <button
                key={star}
                type="button"
                onClick={() => onChange?.(star)}
                className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none"
                aria-label={`Rate ${star} out of 5 stars`}
              >
                <Star
                  size={size}
                  className={
                    filled
                      ? 'fill-[#F59E0B] text-[#F59E0B]'
                      : 'fill-transparent text-slate-300 hover:text-[#F59E0B]'
                  }
                />
              </button>
            );
          }
          return (
            <Star
              key={star}
              size={size}
              className={filled ? 'fill-[#F59E0B] text-[#F59E0B]' : 'fill-transparent text-slate-300'}
            />
          );
        })}
      </div>
      {showValue && (
        <span className="ml-1 text-xs font-semibold text-[#111827]">
          {Number(rating) > 0 ? Number(rating).toFixed(1) : 'New'}
        </span>
      )}
    </div>
  );
}
