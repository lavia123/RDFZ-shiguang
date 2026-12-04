import { useEffect, useState } from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
} from "react";
import { createPortal } from "react-dom";

export function PhotoLightbox({
  src,
  alt,
  onClose,
}: {
  src: string;
  alt: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  return createPortal(
    <div
      className="photo-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="放大照片，点击复原"
      onClick={onClose}
    >
      <img src={src} alt={alt} draggable={false} />
    </div>,
    document.body,
  );
}

export function ZoomablePhoto({
  src,
  alt,
  id,
  className,
}: {
  src: string;
  alt: string;
  id?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  function openLightbox(event: ReactMouseEvent | ReactKeyboardEvent) {
    event.stopPropagation();
    event.preventDefault();
    setOpen(true);
  }
  return (
    <>
      <img
        id={id}
        className={"photo-zoomable" + (className ? ` ${className}` : "")}
        src={src}
        alt={alt}
        title="点击查看大图"
        role="button"
        tabIndex={0}
        draggable={false}
        onClick={openLightbox}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") openLightbox(event);
        }}
      />
      {open ? (
        <PhotoLightbox src={src} alt={alt} onClose={() => setOpen(false)} />
      ) : null}
    </>
  );
}
