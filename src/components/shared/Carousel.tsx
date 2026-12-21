"use client";

import { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type CarouselProps = {
    images: string[];
};

export default function Carousel({ images }: CarouselProps) {
    const [currentImage, setCurrentImage] = useState(0);
    const touchStartX = useRef<number | null>(null);
    const count = images.length;

    const index = count === 0 ? 0 : currentImage % count;

    const goTo = (next: number) => {
        if (count === 0) return;
        setCurrentImage(((next % count) + count) % count);
    };

    useEffect(() => {
        if (count <= 1) return;

        const id = setInterval(() => {
            setCurrentImage((prev) => (prev === count - 1 ? 0 : prev + 1));
        }, 5000);

        return () => clearInterval(id);
    }, [count]);

    const handleTouchStart = (e: React.TouchEvent) => {
        touchStartX.current = e.touches[0].clientX;
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        if (touchStartX.current === null) return;
        const delta = e.changedTouches[0].clientX - touchStartX.current;
        if (Math.abs(delta) > 50) {
            goTo(delta < 0 ? index + 1 : index - 1);
        }
        touchStartX.current = null;
    };

    if (count === 0) return null;

    return (
        <div
            className="relative w-full overflow-hidden select-none touch-pan-y"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
        >
            <img
                src={images[index]}
                alt=""
                draggable={false}
                className="h-85 w-full object-cover transition-opacity duration-500"
            />

            {count > 1 && (
                <>
                    <button
                        type="button"
                        onClick={() => goTo(index - 1)}
                        aria-label="Previous image"
                        className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60 focus:outline-none focus:ring-2 focus:ring-white"
                    >
                        <ChevronLeft className="h-6 w-6" />
                    </button>

                    <button
                        type="button"
                        onClick={() => goTo(index + 1)}
                        aria-label="Next image"
                        className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60 focus:outline-none focus:ring-2 focus:ring-white"
                    >
                        <ChevronRight className="h-6 w-6" />
                    </button>
                </>
            )}

            <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-2">
                {images.map((_, i) => (
                    <button
                        key={i}
                        type="button"
                        onClick={() => goTo(i)}
                        aria-label={`Go to image ${i + 1}`}
                        className={`h-2.5 w-2.5 rounded-full transition-all ${
                            i === index
                                ? "bg-white"
                                : "bg-white/50 hover:bg-white/80"
                        }`}
                    />
                ))}
            </div>
        </div>
    );
}
