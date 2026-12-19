"use client";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type PanInfo,
  type Variants,
} from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { MdArrowBack, MdArrowForward } from "react-icons/md";

interface HeroSlide {
  id: string;
  code: string;
  tag: string;
  shortTitle: string;
  headlineLead: string;
  headlineAccent: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
  imageAlt: string;
  bgGradient: string;
  solidLeftFade: string;
  mobileScrim: string;
  theme: "dark" | "light";
}

const HERO_SLIDES: readonly HeroSlide[] = [
  {
    id: "h-1",
    code: "01",
    tag: "Men's Heritage",
    shortTitle: "Midnight Batakari",
    headlineLead: "Hand-loomed heritage,",
    headlineAccent: "tailored for presence.",
    description:
      "Heavy strip-woven northern cotton in deep indigo and warm ochre, finished with hand-stitched neckline embroidery.",
    ctaLabel: "Shop Men's Edit",
    ctaHref: "#men",
    image: "/imgs/h-1.jpg",
    imageAlt: "Man wearing navy and ochre handwoven smock",
    bgGradient:
      "linear-gradient(118deg, #070510 0%, #090713 52%, #110F1B 100%)",
    solidLeftFade: "#080611",
    mobileScrim:
      "linear-gradient(to top, rgba(7,5,16,0.92) 0%, rgba(7,5,16,0.62) 55%, rgba(7,5,16,0.22) 100%)",
    theme: "dark",
  },
  {
    id: "h-2",
    code: "02",
    tag: "Royal Weave",
    shortTitle: "Cobalt & Gold",
    headlineLead: "Ceremonial stripes in",
    headlineAccent: "vibrant cobalt blue.",
    description:
      "Statement flared fugu paired with a matching hand-loomed kufi cap crafted for celebrations and cultural gatherings.",
    ctaLabel: "Explore Royal Weave",
    ctaHref: "#men",
    image: "/imgs/h-2.jpg",
    imageAlt: "Man wearing cobalt blue and gold striped smock with matching cap",
    bgGradient:
      "linear-gradient(118deg, #DA9B2A 0%, #E6AC3C 52%, #E2A42B 100%)",
    solidLeftFade: "#E2A534",
    mobileScrim:
      "linear-gradient(to top, rgba(218,155,42,0.95) 0%, rgba(218,155,42,0.66) 55%, rgba(218,155,42,0.18) 100%)",
    theme: "light",
  },
  {
    id: "h-3",
    code: "03",
    tag: "Curated Sets",
    shortTitle: "Artisan Capsule",
    headlineLead: "Complete ensembles,",
    headlineAccent: "gifted with intention.",
    description:
      "Coordinated indigo-stripe tunic, structured kufi cap, and handcrafted beadwork folded and ready out of the box.",
    ctaLabel: "Shop Capsule Sets",
    ctaHref: "#sets",
    image: "/imgs/h-3.jpg",
    imageAlt: "Folded blue and white striped smock with matching cap and beads",
    bgGradient:
      "linear-gradient(118deg, #70333B 0%, #7A3740 52%, #62262E 100%)",
    solidLeftFade: "#74353D",
    mobileScrim:
      "linear-gradient(to top, rgba(112,51,59,0.93) 0%, rgba(112,51,59,0.62) 55%, rgba(112,51,59,0.2) 100%)",
    theme: "dark",
  },
  {
    id: "h-4",
    code: "04",
    tag: "Family Edit",
    shortTitle: "Generations Woven",
    headlineLead: "Coordinated weaves for",
    headlineAccent: "every generation.",
    description:
      "Matching handwoven smocks and tailored silhouettes thoughtfully proportioned for women, men, and children.",
    ctaLabel: "Shop Family Edit",
    ctaHref: "#children",
    image: "/imgs/h-4.jpg",
    imageAlt: "Family of four dressed in matching indigo and cream woven smocks",
    bgGradient:
      "linear-gradient(118deg, #C4B7A6 0%, #C8BAAB 52%, #B5A089 100%)",
    solidLeftFade: "#C6B8A8",
    mobileScrim:
      "linear-gradient(to top, rgba(196,183,166,0.95) 0%, rgba(196,183,166,0.68) 55%, rgba(196,183,166,0.18) 100%)",
    theme: "light",
  },
  {
    id: "h-5",
    code: "05",
    tag: "Duo Edition",
    shortTitle: "Paired Harmony",
    headlineLead: "Shared loom patterns,",
    headlineAccent: "distinct silhouettes.",
    description:
      "Complementary strip-woven dresses and classic fugu tunics cut side-by-side from the very same artisan loom batch.",
    ctaLabel: "Explore Duo Edit",
    ctaHref: "#woman",
    image: "/imgs/h-5.jpg",
    imageAlt: "Couple wearing coordinated indigo, cream, and ochre woven outfits",
    bgGradient:
      "linear-gradient(118deg, #123026 0%, #1B3C31 52%, #15342B 100%)",
    solidLeftFade: "#18372C",
    mobileScrim:
      "linear-gradient(to top, rgba(18,48,38,0.93) 0%, rgba(18,48,38,0.62) 55%, rgba(18,48,38,0.2) 100%)",
    theme: "dark",
  },
  {
    id: "h-6",
    code: "06",
    tag: "Master Craft",
    shortTitle: "Hand Embroidery",
    headlineLead: "Every geometric stitch",
    headlineAccent: "worked by hand.",
    description:
      "Heavy raw cotton strips joined seam-by-seam and crowned with traditional northern diamond chest embroidery.",
    ctaLabel: "Discover The Craft",
    ctaHref: "#craft",
    image: "/imgs/h-6.jpg",
    imageAlt: "Macro detail of hand-embroidered diamond chest panel on woven smock",
    bgGradient:
      "linear-gradient(118deg, #823A21 0%, #98492B 52%, #8C3E21 100%)",
    solidLeftFade: "#8E4326",
    mobileScrim:
      "linear-gradient(to top, rgba(130,58,33,0.94) 0%, rgba(130,58,33,0.66) 55%, rgba(130,58,33,0.24) 100%)",
    theme: "dark",
  },
  {
    id: "h-7",
    code: "07",
    tag: "Women's Atelier",
    shortTitle: "Indigo Dress",
    headlineLead: "Sculpted waistlines meet",
    headlineAccent: "authentic strip weave.",
    description:
      "Contemporary cap-sleeve tailoring crafted in breathable hand-spun indigo and natural ecru cotton.",
    ctaLabel: "Shop Women's Edit",
    ctaHref: "#woman",
    image: "/imgs/h-7.jpg",
    imageAlt: "Woman wearing tailored indigo and ecru striped woven dress",
    bgGradient:
      "linear-gradient(118deg, #2F213B 0%, #3A2C46 52%, #362741 100%)",
    solidLeftFade: "#362842",
    mobileScrim:
      "linear-gradient(to top, rgba(47,33,59,0.93) 0%, rgba(47,33,59,0.62) 55%, rgba(47,33,59,0.2) 100%)",
    theme: "dark",
  },
] as const;

const AUTOPLAY_INTERVAL_MS = 5500;
const SWIPE_CONFIDENCE_THRESHOLD = 7500;

const slideVariants: Variants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? "100%" : "-100%",
  }),
  center: {
    x: "0%",
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? "-100%" : "100%",
  }),
};

function swipePower(offset: number, velocity: number) {
  return Math.abs(offset) * velocity;
}

export function HeroSection() {
  const [[page, direction], setPage] = useState<[number, number]>([0, 1]);
  const [isPaused, setIsPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const totalSlides = HERO_SLIDES.length;
  const activeIndex = ((page % totalSlides) + totalSlides) % totalSlides;
  const nextIndex = (activeIndex + 1) % totalSlides;

  const currentSlide = HERO_SLIDES[activeIndex];
  const nextSlide = HERO_SLIDES[nextIndex];
  const isLight = currentSlide.theme === "light";

  const paginate = useCallback((newDirection: number) => {
    setPage(([prevPage]) => [prevPage + newDirection, newDirection]);
  }, []);

  const goToSlide = useCallback(
    (targetIndex: number) => {
      if (targetIndex === activeIndex) return;
      const newDirection = targetIndex > activeIndex ? 1 : -1;
      setPage(([prevPage]) => [
        prevPage + (targetIndex - activeIndex),
        newDirection,
      ]);
    },
    [activeIndex],
  );

  // Pause progress autoplay invisibly when browser tab is backgrounded
  useEffect(() => {
    const handleVisibility = () => {
      setIsTabHidden(document.visibilityState === "hidden");
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    { offset, velocity }: PanInfo,
  ) => {
    const swipe = swipePower(offset.x, velocity.x);
    if (swipe < -SWIPE_CONFIDENCE_THRESHOLD || offset.x < -75) {
      paginate(1);
    } else if (swipe > SWIPE_CONFIDENCE_THRESHOLD || offset.x > 75) {
      paginate(-1);
    }
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured D smocks collections"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") paginate(1);
        if (e.key === "ArrowLeft") paginate(-1);
      }}
      className="w-full pt-1 pb-8 sm:pt-2 sm:pb-10"
    >
      {/* Relative rounded card viewport — well below viewport height & inset from screen edges */}
      <div className="relative h-[360px] w-full overflow-hidden rounded-[24px] shadow-[0_22px_50px_-20px_rgba(15,23,42,0.22)] ring-1 ring-black/[0.05] select-none sm:h-[385px] sm:rounded-[28px] md:h-[405px] lg:h-[430px]">
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={page}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={
              prefersReducedMotion
                ? { duration: 0.2 }
                : {
                    x: {
                      type: "tween",
                      duration: 0.68,
                      ease: [0.32, 0.72, 0, 1],
                    },
                  }
            }
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.12}
            onDragEnd={handleDragEnd}
            style={{ background: currentSlide.bgGradient }}
            className="absolute inset-0 flex h-full w-full cursor-grab active:cursor-grabbing"
          >
            {/* Right-anchored Photography — seamless left fade preserves full uncropped heads & garments */}
            <motion.div
              initial={prefersReducedMotion ? false : { scale: 1.045 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-y-0 right-0 flex h-full w-full justify-end sm:w-[78%] md:w-[72%] lg:w-[66%]"
            >
              <Image
                src={currentSlide.image}
                alt={currentSlide.imageAlt}
                width={2720}
                height={1530}
                loading="eager"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 78vw, 920px"
                className="h-full w-full object-cover object-[76%_18%] sm:w-auto sm:max-w-none sm:object-contain sm:object-right"
                style={{
                  WebkitMaskImage:
                    "linear-gradient(to right, transparent 0%, black 24%)",
                  maskImage:
                    "linear-gradient(to right, transparent 0%, black 24%)",
                }}
              />
            </motion.div>

            {/* Desktop left studio color blend & mobile readability scrim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 sm:hidden"
              style={{ background: currentSlide.mobileScrim }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 hidden w-[52%] sm:block"
              style={{
                background: `linear-gradient(to right, ${currentSlide.solidLeftFade} 0%, ${currentSlide.solidLeftFade}E6 56%, transparent 100%)`,
              }}
            />

            {/* Editorial Left Content Column */}
            <div className="relative z-10 flex h-full w-full flex-col justify-between p-6 sm:max-w-[54%] sm:p-8 md:max-w-[52%] md:p-10 lg:max-w-[540px] lg:px-12 lg:py-9">
              

              {/* Center Display Headline, Copy & CTA */}
              <div className="my-auto flex flex-col items-start gap-3 py-2 sm:gap-3.5">
                <motion.h1
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, y: 16 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.52,
                    delay: 0.16,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`font-serif text-[30px] leading-[1.05] tracking-[-0.01em] sm:text-[36px] md:text-[40px] lg:text-[46px] ${
                    isLight ? "text-[#141821]" : "text-white"
                  }`}
                >
                  {currentSlide.headlineLead}{" "}
                  <span className="italic">{currentSlide.headlineAccent}</span>
                </motion.h1>

                <motion.p
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, y: 12 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.48, delay: 0.22 }}
                  className={`line-clamp-2 max-w-[42ch] text-[12.5px] leading-relaxed font-normal sm:text-[13.5px] ${
                    isLight ? "text-[#141821]/78" : "text-white/80"
                  }`}
                >
                  {currentSlide.description}
                </motion.p>

                <motion.div
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, y: 12 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.48, delay: 0.28 }}
                  onPointerDownCapture={(e) => e.stopPropagation()}
                  className="pt-1"
                >
                  <Link
                    href={currentSlide.ctaHref}
                    className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-[13px] font-semibold text-primary-foreground shadow-sm transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] sm:h-11 sm:px-6 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
                  >
                    {currentSlide.ctaLabel}
                  </Link>
                </motion.div>
              </div>

              {/* Bottom Left: Fixed-geometry GPU-only Progress Segments */}
              <div
                role="tablist"
                aria-label="Hero slides"
                onPointerDownCapture={(e) => e.stopPropagation()}
                className="flex items-center gap-1.5"
              >
                {HERO_SLIDES.map((slide, idx) => {
                  const isCurrent = idx === activeIndex;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      aria-label={`Slide ${idx + 1}: ${slide.shortTitle}`}
                      onClick={() => goToSlide(idx)}
                      className="group relative flex h-5 w-6 cursor-pointer items-center focus-visible:outline-none sm:w-7"
                    >
                      <span
                        className={`relative h-[3px] w-full overflow-hidden rounded-full transition-opacity duration-150 ${
                          isLight
                            ? "bg-[#141821]/20 [@media(hover:hover)_and_(pointer:fine)]:group-hover:bg-[#141821]/35"
                            : "bg-white/25 [@media(hover:hover)_and_(pointer:fine)]:group-hover:bg-white/45"
                        }`}
                      >
                        {isCurrent && (
                          <span
                            key={page}
                            onAnimationEnd={() => paginate(1)}
                            style={
                              prefersReducedMotion
                                ? undefined
                                : {
                                    animation: `hero-progress ${AUTOPLAY_INTERVAL_MS}ms linear forwards`,
                                    animationPlayState:
                                      isPaused || isTabHidden
                                        ? "paused"
                                        : "running",
                                  }
                            }
                            className={`absolute inset-0 origin-left rounded-full ${
                              isLight ? "bg-[#141821]" : "bg-white"
                            }`}
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Bottom-Right Controls: Previous + "Next Item" Preview Button */}
        <div className="absolute right-4 bottom-4 z-20 flex items-center gap-2 sm:right-7 sm:bottom-6">
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => paginate(-1)}
            aria-label="Previous item"
            className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md ring-1 ring-white/20 transition-colors hover:bg-black/55 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none sm:size-11"
          >
            <MdArrowBack className="size-[18px]" />
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => paginate(1)}
            aria-label={`Show next item: ${nextSlide.shortTitle}`}
            className="group inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-full bg-black/40 py-1 pr-1.5 pl-2.5 text-left text-white backdrop-blur-md ring-1 ring-white/20 transition-colors hover:bg-black/60 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none sm:h-12 sm:gap-3 sm:py-1.5 sm:pr-2 sm:pl-2"
          >
            {/* Next slide mini thumbnail preview */}
            <span className="relative hidden size-8 shrink-0 overflow-hidden rounded-full ring-1 ring-white/25 sm:block">
              <Image
                src={nextSlide.image}
                alt=""
                width={160}
                height={90}
                loading="eager"
                className="h-full w-full object-cover object-[76%_20%]"
              />
            </span>

            <span className="flex flex-col leading-tight">
              <span className="font-mono text-[9.5px] font-medium tracking-[0.16em] text-white/70 uppercase">
                Next &bull; {nextSlide.code}
              </span>
              <span className="max-w-[108px] truncate text-[12px] font-semibold text-white sm:max-w-[128px]">
                {nextSlide.shortTitle}
              </span>
            </span>

            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition-transform duration-200 group-hover:translate-x-0.5 sm:size-8">
              <MdArrowForward className="size-4" />
            </span>
          </motion.button>
        </div>

        {/* Hidden preload of next full-size slide image for zero-flash swiping */}
        <div
          aria-hidden="true"
          className="pointer-events-none invisible absolute size-0 overflow-hidden"
        >
          <Image
            src={nextSlide.image}
            alt=""
            width={2720}
            height={1530}
            loading="eager"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 78vw, 920px"
          />
        </div>
      </div>
    </section>
  );
}
