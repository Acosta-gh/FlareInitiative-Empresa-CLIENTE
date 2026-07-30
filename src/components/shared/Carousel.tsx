"use client";

import { useState, useEffect } from "react";

type CarouselProps = {
    images: string[];
};

export default function Carousel({ images }: CarouselProps) {
    const [currentImage, setCurrentImage] = useState(0);

    useEffect(() => {
        if (images.length <= 1) return;

        const id = setInterval(() => {
            setCurrentImage((prev) =>
                prev === images.length - 1 ? 0 : prev + 1
            );
        }, 5000);

        return () => clearInterval(id);
    }, [images]);

    if (images.length === 0) return null;

    return (
        <div className="relative w-full overflow-hidden rounded-xl">
            <img
                src={images[currentImage]}
                alt=""
                className="h-85 w-full object-cover transition-opacity duration-500"
            />

            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
                {images.map((_, i) => (
                    <button
                        key={i}
                        onClick={() => setCurrentImage(i)}
                        className={`h-2.5 w-2.5 rounded-full transition-all ${
                            i === currentImage
                                ? "bg-white"
                                : "bg-white/50 hover:bg-white/80"
                        }`}
                    />
                ))}
            </div>
        </div>
    );
}