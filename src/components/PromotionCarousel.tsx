import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Gift, Sparkles, Truck, type LucideIcon } from "lucide-react";

interface Slide {
  id: string;
  gradient: string;
  icon: LucideIcon;
  title: string;
  subtitle: string;
}

const SLIDES: Slide[] = [
  {
    id: "promo-1",
    gradient: "from-[var(--color-primary)] via-emerald-500 to-teal-400",
    icon: Sparkles,
    title: "Khuyến mãi đặc biệt",
    subtitle: "Ưu đãi hấp dẫn cho đơn hàng đầu tiên",
  },
  {
    id: "promo-2",
    gradient: "from-[var(--color-accent)] via-orange-500 to-rose-500",
    icon: Gift,
    title: "Sản phẩm mới mỗi ngày",
    subtitle: "Cập nhật liên tục từ các thương hiệu yêu thích",
  },
  {
    id: "promo-3",
    gradient: "from-blue-600 via-indigo-500 to-purple-500",
    icon: Truck,
    title: "Giao hàng nhanh",
    subtitle: "Theo dõi đơn hàng mọi lúc trong mục Đơn hàng",
  },
];

export function PromotionCarousel({ autoplayMs = 5000 }: { autoplayMs?: number }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const total = SLIDES.length;

  useEffect(() => {
    if (paused || total <= 1) return;
    const t = window.setInterval(() => setIndex((i) => (i + 1) % total), autoplayMs);
    return () => window.clearInterval(t);
  }, [paused, total, autoplayMs]);

  const go = (delta: number) => setIndex((i) => (i + delta + total) % total);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Khuyến mãi"
      className="mx-auto max-w-6xl px-4 pt-4 sm:px-6"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="relative overflow-hidden rounded-2xl">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {SLIDES.map(({ id, gradient, icon: Icon, title, subtitle }, i) => (
            <div
              key={id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${total}`}
              aria-hidden={i !== index}
              className={`flex min-h-[180px] min-w-full items-center bg-gradient-to-r px-8 py-10 sm:min-h-[220px] sm:px-16 ${gradient}`}
            >
              <div className="flex flex-col items-center gap-4 text-center text-white sm:flex-row sm:text-left">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 sm:h-20 sm:w-20">
                  <Icon className="h-7 w-7 sm:h-10 sm:w-10" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
                  <p className="mt-2 text-sm opacity-90 sm:text-base">{subtitle}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Slide trước"
          className="absolute left-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/80 p-2 shadow-md transition hover:bg-white sm:block"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Slide tiếp"
          className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/80 p-2 shadow-md transition hover:bg-white sm:block"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Đến slide ${i + 1}`}
              aria-current={i === index}
              className={`h-2 rounded-full transition-all ${i === index ? "w-8 bg-white" : "w-4 bg-white/50"}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default PromotionCarousel;
