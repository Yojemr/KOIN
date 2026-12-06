import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
export function AnchoredPopover({
  open,
  anchorRef,
  className,
  children,
  minWidth = 0,
  placement = 'auto',
  boundarySelector,
  onOutsidePointer,
}) {
  const popoverRef = useRef(null);
  const [position, setPosition] = useState({ visibility: 'hidden' });
  useLayoutEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const anchor = anchorRef.current;
      const popover = popoverRef.current;
      if (!anchor || !popover) return;
      const rect = anchor.getBoundingClientRect();
      const margin = 12;
      const boundary = boundarySelector ? anchor.closest(boundarySelector) : null;
      const boundaryRect = boundary?.getBoundingClientRect();
      const inset = boundaryRect ? 10 : 0;
      const minLeft = Math.max(margin, (boundaryRect?.left ?? margin) + inset);
      const maxRight = Math.min(window.innerWidth - margin, (boundaryRect?.right ?? window.innerWidth - margin) - inset);
      const minTop = Math.max(margin, (boundaryRect?.top ?? margin) + inset);
      const maxBottom = Math.min(window.innerHeight - margin, (boundaryRect?.bottom ?? window.innerHeight - margin) - inset);
      const availableWidth = Math.max(180, maxRight - minLeft);
      const width = Math.min(Math.max(rect.width, minWidth), availableWidth);
      const maxHeight = Math.max(120, maxBottom - minTop);
      const height = Math.min(popover.scrollHeight, maxHeight);
      const below = maxBottom - rect.bottom;
      const above = rect.top - minTop;
      const placeAbove = placement === 'above' || (placement === 'auto' && below < Math.min(height, 300) && above > below);
      const top = placement === 'overlay'
        ? Math.max(minTop, Math.min(rect.top, maxBottom - height))
        : placeAbove
          ? Math.max(minTop, rect.top - height - 8)
          : Math.min(maxBottom - height, rect.bottom + 8);
      const left = Math.max(minLeft, Math.min(rect.left, maxRight - width));
      setPosition({ left, top, width, maxHeight, visibility: 'visible' });
    };
    const handlePointer = (event) => {
      if (anchorRef.current?.contains(event.target) || popoverRef.current?.contains(event.target)) return;
      onOutsidePointer?.();
    };
    place();
    document.addEventListener('pointerdown', handlePointer, true);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    if (popoverRef.current) observer?.observe(popoverRef.current);
    return () => {
      document.removeEventListener('pointerdown', handlePointer, true);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      observer?.disconnect();
    };
  }, [open, anchorRef, minWidth, placement, boundarySelector, onOutsidePointer]);
  if (!open || typeof document === 'undefined') return null;
  return createPortal(
    <div ref={popoverRef} className={className} style={position}>
      {children}
    </div>,
    document.body,
  );
}
