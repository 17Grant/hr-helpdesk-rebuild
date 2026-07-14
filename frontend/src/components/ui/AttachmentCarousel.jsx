import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function AttachmentCarousel({
  images = [
    { src: 'https://placehold.co/800x450/151F32/94A3B8?text=Screenshot+1', alt: 'Attachment 1' },
    { src: 'https://placehold.co/800x450/151F32/94A3B8?text=Screenshot+2', alt: 'Attachment 2' },
    { src: 'https://placehold.co/800x450/151F32/94A3B8?text=Screenshot+3', alt: 'Attachment 3' },
  ],
}) {
  const [index, setIndex] = useState(0);
  const hasMultiple = images.length > 1;

  const goPrev = () => setIndex((i) => (i === 0 ? images.length - 1 : i - 1));
  const goNext = () => setIndex((i) => (i === images.length - 1 ? 0 : i + 1));

  return (
    <div className="relative w-full overflow-hidden rounded-card bg-surface shadow-card">
      <img
        src={images[index].src}
        alt={images[index].alt}
        className="aspect-video w-full object-cover"
      />

      {hasMultiple && (
        <>
          <button
            onClick={goPrev}
            aria-label="Previous attachment"
            className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center
              rounded-full bg-black/40 text-white backdrop-blur-sm
              transition-colors hover:bg-black/60
              focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={goNext}
            aria-label="Next attachment"
            className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center
              rounded-full bg-black/40 text-white backdrop-blur-sm
              transition-colors hover:bg-black/60
              focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <ChevronRight size={18} />
          </button>

          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {images.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? 'w-4 bg-primary' : 'w-1.5 bg-white/40'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
