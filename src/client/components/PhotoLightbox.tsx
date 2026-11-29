import { useEffect, useState } from "react";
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
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return createPortal(
    <div
      className="photo-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="放大照片"
      onClick={onClose}
    >
      <img src={src} alt={alt} />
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
  return (
    <>
      <button
        type="button"
        className={"photo-zoom-trigger" + (className ? ` ${className}` : "")}
        aria-label="放大照片"
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
      >
        <img id={id} src={src} alt={alt} />
      </button>
      {open ? (
        <PhotoLightbox src={src} alt={alt} onClose={() => setOpen(false)} />
      ) : null}
    </>
  );
}
