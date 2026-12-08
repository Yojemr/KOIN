import { cloneElement, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
const PANEL_SELECTOR = [
  '.inspector-drawer', '.preview-modal-card', '.filter-mini-modal',
  '.appearance-mini-modal', '.settings-modal-card', '.modal-card',
  '.balance-detail-screen', '.feedback-detail-screen', '.feedback-composer',
].join(', ');
const FOCUSABLE_SELECTOR = [
  'button:not([disabled])', 'input:not([disabled])', 'select:not([disabled])',
  'textarea:not([disabled])', 'a[href]', '[tabindex]:not([tabindex="-1"])',
].join(', ');
const modalStack = [];
let escapeListenerAttached = false;
let scrollLockCount = 0;
let originalBodyOverflow = '';
let originalBodyPaddingRight = '';
function lockBodyScroll() {
  if (scrollLockCount === 0) {
    originalBodyOverflow = document.body.style.overflow;
    originalBodyPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
    document.body.style.overflow = 'hidden';
  }
  scrollLockCount += 1;
}
function unlockBodyScroll() {
  scrollLockCount = Math.max(0, scrollLockCount - 1);
  if (scrollLockCount === 0) {
    document.body.style.overflow = originalBodyOverflow;
    document.body.style.paddingRight = originalBodyPaddingRight;
  }
}
function closeTopModal(event) {
  if (event.key !== 'Escape') return;
  const top = modalStack.at(-1);
  if (!top || top.isBlocked()) return;
  event.preventDefault();
  event.stopPropagation();
  top.close();
}
function registerModal(entry) {
  modalStack.push(entry);
  if (!escapeListenerAttached) {
    document.addEventListener('keydown', closeTopModal, true);
    escapeListenerAttached = true;
  }
  return () => {
    const index = modalStack.indexOf(entry);
    if (index >= 0) modalStack.splice(index, 1);
    if (modalStack.length === 0 && escapeListenerAttached) {
      document.removeEventListener('keydown', closeTopModal, true);
      escapeListenerAttached = false;
    }
  };
}
function getTrigger(preferredElement) {
  if (typeof document === 'undefined') return { element: null };
  const element = preferredElement?.isConnected ? preferredElement : document.activeElement;
  return { element: element && element !== document.body ? element : null };
}
function restoreInlineStyle(element, originalStyle) {
  if (originalStyle === null) element.removeAttribute('style');
  else element.setAttribute('style', originalStyle);
}
function placePanelNearTrigger(panel, triggerElement, isFullscreen, anchorOnMobile = false, centerOnDesktop = false) {
  const isAppearancePanel = panel.classList.contains('appearance-mini-modal');
  const isMobile = window.matchMedia('(max-width: 680px)').matches;
  if (
    isFullscreen
    || centerOnDesktop
    || (!anchorOnMobile && isMobile)
  ) return;
  const triggerRect = triggerElement?.isConnected
    ? triggerElement.getBoundingClientRect()
    : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
  const width = panel.offsetWidth;
  const height = panel.offsetHeight;
  const margin = 8;
  const opensDownOverOrigin = panel.classList.contains('category-inspector')
    || panel.classList.contains('budget-inspector');
  const maxLeft = Math.max(margin, window.innerWidth - width - margin);
  const maxTop = Math.max(margin, window.innerHeight - height - margin);
  const left = Math.max(margin, Math.min(triggerRect.left + triggerRect.width / 2 - width / 2, maxLeft));
  const gap = 12;
  const aboveTop = triggerRect.top - height - gap;
  const belowTop = triggerRect.bottom + gap;
  const top = opensDownOverOrigin && !isMobile
    ? Math.max(margin, Math.min(triggerRect.top, maxTop))
    : isAppearancePanel && !isMobile
      ? Math.max(margin, Math.min(aboveTop >= margin ? aboveTop : belowTop, maxTop))
    : Math.max(margin, Math.min(triggerRect.top + triggerRect.height / 2 - height / 2, maxTop));
  panel.style.position = 'fixed';
  panel.style.left = `${left}px`;
  panel.style.top = `${top}px`;
  panel.style.transform = 'none';
}
function trapFocus(panel, event) {
  if (event.key !== 'Tab') return;
  const focusable = [...panel.querySelectorAll(FOCUSABLE_SELECTOR)];
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}
export function ModalPortal({ children, onClose, closeDisabled = false, originElement = null }) {
  const rootRef = useRef(null);
  const closeRef = useRef(onClose);
  const blockedRef = useRef(closeDisabled);
  const [trigger] = useState(() => getTrigger(originElement));
  closeRef.current = onClose;
  blockedRef.current = closeDisabled;
  useLayoutEffect(() => {
    const root = rootRef.current;
    const panel = root && (root.matches(PANEL_SELECTOR) ? root : root.querySelector(PANEL_SELECTOR));
    if (!root || !panel) return undefined;
    const triggerElement = trigger.element;
    const panelInlineStyle = panel.getAttribute('style');
    const rootInlineStyle = root.getAttribute('style');
    const isFullscreen = panel.classList.contains('balance-detail-screen')
      || panel.classList.contains('feedback-detail-screen')
      || Number.parseFloat(getComputedStyle(panel).getPropertyValue('--modal-width')) >= 9999;
    const anchorOnMobile = panel.classList.contains('confirmation-dialog--logout')
      || panel.classList.contains('filter-mini-modal');
    const shouldCenterOnDesktop = () => (panel.classList.contains('settings-modal-card')
      || panel.classList.contains('feedback-composer'))
      && !window.matchMedia('(max-width: 680px)').matches;
    root.style.zIndex = String(10000 + modalStack.length * 2);
    lockBodyScroll();
    placePanelNearTrigger(panel, triggerElement, isFullscreen, anchorOnMobile, shouldCenterOnDesktop());
    const entry = {
      isBlocked: () => blockedRef.current,
      close: () => closeModal(),
    };
    const unregister = registerModal(entry);
    function closeModal() {
      if (!closeRef.current || blockedRef.current) return;
      triggerElement?.focus?.({ preventScroll: true });
      closeRef.current();
    }
    const handleBackdrop = (event) => {
      if (panel.contains(event.target) || !closeRef.current || blockedRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      closeModal();
    };
    const handleCloseButton = (event) => {
      const button = event.target.closest?.('[data-modal-close]');
      if (!button || !root.contains(button) || !closeRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      closeModal();
    };
    const handleKeydown = (event) => trapFocus(panel, event);
    const handleResize = () => {
      restoreInlineStyle(panel, panelInlineStyle);
      root.style.zIndex = String(10000 + Math.max(0, modalStack.indexOf(entry)) * 2);
      placePanelNearTrigger(panel, triggerElement, isFullscreen, anchorOnMobile, shouldCenterOnDesktop());
    };
    root.addEventListener('click', handleBackdrop, true);
    root.addEventListener('click', handleCloseButton, true);
    panel.addEventListener('keydown', handleKeydown);
    window.addEventListener('resize', handleResize, { passive: true });
    const firstFocusable = panel.querySelector('[autofocus]') || panel.querySelector(FOCUSABLE_SELECTOR);
    firstFocusable?.focus?.({ preventScroll: true });
    return () => {
      unregister();
      unlockBodyScroll();
      root.removeEventListener('click', handleBackdrop, true);
      root.removeEventListener('click', handleCloseButton, true);
      panel.removeEventListener('keydown', handleKeydown);
      window.removeEventListener('resize', handleResize);
      restoreInlineStyle(panel, panelInlineStyle);
      restoreInlineStyle(root, rootInlineStyle);
    };
  }, [trigger]);
  if (typeof document === 'undefined') return children;
  const target = document.getElementById('koin-modal-root') || document.body;
  const portalChild = cloneElement(children, {
    ref: rootRef,
    onClickCapture: (event) => children.props.onClickCapture?.(event),
  });
  return createPortal(portalChild, target);
}
