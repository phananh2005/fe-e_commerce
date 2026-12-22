import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { getBanners, type HomeBanner } from "../lib/customerApi";

/** Banners are shown at 3:1 on every screen size, so text in the image is never cut off. */
export const BANNER_RATIO = "aspect-[3/1]";

function BannerSlide({ banner, eager }: { banner: HomeBanner; eager: boolean }) {
  const image = (
    <img
      src={banner.imageUrl}
      alt={banner.title}
      loading={eager ? "eager" : "lazy"}
      className={`w-full object-cover ${BANNER_RATIO}`}
    />
  );
  if (!banner.linkUrl) return image;
  return banner.linkUrl.startsWith("/") ? (
    <Link to={banner.linkUrl} className="block">{image}</Link>
  ) : (
    <a href={banner.linkUrl} target="_blank" rel="noopener noreferrer" className="block">{image}</a>
  );
}

export function PromotionCarousel({ autoplayMs = 5000 }: { autoplayMs?: number }) {
  const [banners, setBanners] = useState<HomeBanner[] | null>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const total = banners?.length ?? 0;

  useEffect(() => {
    let active = true;
    void getBanners().then((b) => { if (active) setBanners(b); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (paused || total <= 1) return;
    const t = window.setInterval(() => setIndex((i) => (i + 1) % total), autoplayMs);
    return () => window.clearInterval(t);
  }, [paused, total, autoplayMs]);

  if (!banners) {
    return (
      <div aria-hidden className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
        <div className={`animate-pulse rounded-2xl bg-slate-200 ${BANNER_RATIO}`} />
      </div>
    );
  }
  if (total === 0) return null;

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
      <div className="relative overflow-hidden rounded-2xl bg-slate-200">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {banners.map((banner, i) => (
            <div
              key={banner.uuid}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${total}`}
              // Off-screen slides must not be reachable with Tab.
              inert={i !== index}
              className="min-w-full"
            >
              <BannerSlide banner={banner} eager={i === 0} />
            </div>
          ))}
        </div>

        {total > 1 && (
          <>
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
            <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-2 sm:bottom-3">
              {banners.map((b, i) => (
                <button
                  key={b.uuid}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Đến slide ${i + 1}`}
                  aria-current={i === index}
                  className={`h-2 rounded-full shadow transition-all ${i === index ? "w-8 bg-white" : "w-4 bg-white/60"}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export default PromotionCarousel;
