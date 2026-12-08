const PRESS_GROW_MS = 450;
const MINIMUM_PRESS_MS = 225;
const INITIAL_ORIGIN_SCALE = 0.2;
const PADDING = 10;
const SOFT_EDGE_MINIMUM_SIZE = 75;
const SOFT_EDGE_CONTAINER_RATIO = 0.35;
const TOUCH_DELAY_MS = 150;
const EASING_STANDARD = 'cubic-bezier(0.2, 0, 0, 1)';
const RIPPLE_TARGET_SELECTOR = [
  '.nav-button',
  '.floating-pill',
  '.dock-item',
  '.options-popover__item',
  '.floating-corner-btn',
  '.btn',
  '.icon-action',
  '.circle-btn',
  '.tool-square-btn',
  '.fab-circle-btn',
  '.quick-bar__add',
  '.filter-pill-btn',
  '.movement-clean-row',
  '.appearance-nav-pill',
  '.settings-nav__item',
  '.auth-back',
  '.auth-mode-toggle',
  '.landing-header-actions button',
  '.landing-cta-row button',
  '.chip',
  '.pill-tab',
  '.tab-btn',
  '.square-tile',
  '.category-card',
  '.budget-card',
  '.feedback-back',
  '.feedback-icon-btn',
  '.feedback-pill-btn',
  '.feedback-like-btn',
  '.feedback-delete-btn',
  '.feedback-compose-card',
].join(', ');
const State = {
  INACTIVE: 0,
  TOUCH_DELAY: 1,
  HOLDING: 2,
  WAITING_FOR_CLICK: 3,
};
const controllers = new WeakMap();
function isReducedMotion() {
  return typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function isForcedColors() {
  return typeof window !== 'undefined'
    && window.matchMedia('(forced-colors: active)').matches;
}
function isDisabled(el) {
  return (
    el.hasAttribute('disabled') ||
    el.getAttribute('aria-disabled') === 'true' ||
    el.classList.contains('is-disabled')
  );
}
function getOrCreateLayer(host) {
  let layer = host.querySelector(':scope > .koin-ripple-layer');
  if (!layer) {
    if (!host.classList.contains('koin-ripple-host')) {
      const computedPos = getComputedStyle(host).position;
      if (computedPos === 'static') {
        host.classList.add('koin-ripple-host');
      } else {
        host.classList.add('koin-ripple-clip');
      }
    }
    layer = document.createElement('span');
    layer.className = 'koin-ripple-layer';
    layer.setAttribute('aria-hidden', 'true');
    const wave = document.createElement('span');
    wave.className = 'koin-ripple-wave';
    layer.appendChild(wave);
    host.appendChild(layer);
  }
  return layer;
}
function getController(host) {
  let ctrl = controllers.get(host);
  if (ctrl) return ctrl;
  ctrl = {
    state: State.INACTIVE,
    rippleStartEvent: null,
    growAnimation: null,
    initialSize: 0,
    rippleSize: '0px',
    rippleScale: '1',
    hovered: false,
    pressed: false,
    checkBoundsAfterContextMenu: false,
  };
  controllers.set(host, ctrl);
  return ctrl;
}
function determineRippleSize(host, ctrl) {
  const { height, width } = host.getBoundingClientRect();
  const maxDim = Math.max(height, width, 1);
  const softEdgeSize = Math.max(SOFT_EDGE_CONTAINER_RATIO * maxDim, SOFT_EDGE_MINIMUM_SIZE);
  const initialSize = Math.max(Math.floor(maxDim * INITIAL_ORIGIN_SCALE), 1);
  const hypotenuse = Math.sqrt(width ** 2 + height ** 2);
  const maxRadius = hypotenuse + PADDING;
  ctrl.initialSize = initialSize;
  ctrl.rippleScale = `${(maxRadius + softEdgeSize) / initialSize}`;
  ctrl.rippleSize = `${initialSize}px`;
}
function getTranslationCoordinates(host, ctrl, pointerEvent) {
  const { height, width, left, top } = host.getBoundingClientRect();
  const endPoint = {
    x: (width - ctrl.initialSize) / 2,
    y: (height - ctrl.initialSize) / 2,
  };
  let startPoint;
  if (pointerEvent && typeof pointerEvent.clientX === 'number') {
    startPoint = {
      x: pointerEvent.clientX - left,
      y: pointerEvent.clientY - top,
    };
  } else {
    startPoint = { x: width / 2, y: height / 2 };
  }
  startPoint = {
    x: startPoint.x - ctrl.initialSize / 2,
    y: startPoint.y - ctrl.initialSize / 2,
  };
  return { startPoint, endPoint };
}
function startPressAnimation(host, ctrl, pointerEvent) {
  const layer = getOrCreateLayer(host);
  const wave = layer.firstElementChild;
  if (!wave) return;
  ctrl.pressed = true;
  layer.classList.add('is-pressed');
  ctrl.growAnimation?.cancel();
  determineRippleSize(host, ctrl);
  const { startPoint, endPoint } = getTranslationCoordinates(host, ctrl, pointerEvent);
  const translateStart = `${startPoint.x}px, ${startPoint.y}px`;
  const translateEnd = `${endPoint.x}px, ${endPoint.y}px`;
  if (isReducedMotion() || typeof wave.animate !== 'function') {
    wave.style.width = `${host.getBoundingClientRect().width * 1.5}px`;
    wave.style.height = `${host.getBoundingClientRect().height * 1.5}px`;
    return;
  }
  ctrl.growAnimation = wave.animate(
    {
      top: ['0px', '0px'],
      left: ['0px', '0px'],
      height: [ctrl.rippleSize, ctrl.rippleSize],
      width: [ctrl.rippleSize, ctrl.rippleSize],
      transform: [
        `translate(${translateStart}) scale(1)`,
        `translate(${translateEnd}) scale(${ctrl.rippleScale})`,
      ],
    },
    {
      duration: PRESS_GROW_MS,
      easing: EASING_STANDARD,
      fill: 'forwards',
    },
  );
}
async function endPressAnimation(host, ctrl) {
  ctrl.rippleStartEvent = null;
  ctrl.state = State.INACTIVE;
  const layer = host.querySelector(':scope > .koin-ripple-layer');
  const animation = ctrl.growAnimation;
  let playTime = Infinity;
  if (typeof animation?.currentTime === 'number') {
    playTime = animation.currentTime;
  } else if (animation?.currentTime && typeof animation.currentTime.to === 'function') {
    playTime = animation.currentTime.to('ms').value;
  }
  if (playTime < MINIMUM_PRESS_MS) {
    await new Promise((resolve) => setTimeout(resolve, MINIMUM_PRESS_MS - playTime));
  }
  if (ctrl.growAnimation !== animation) return;
  ctrl.pressed = false;
  layer?.classList.remove('is-pressed');
}
function shouldReact(host, ctrl, event) {
  if (isDisabled(host) || !event.isPrimary) return false;
  if (ctrl.rippleStartEvent && ctrl.rippleStartEvent.pointerId !== event.pointerId) return false;
  if (event.type === 'pointerenter' || event.type === 'pointerleave') {
    return event.pointerType !== 'touch';
  }
  const isPrimaryButton = event.buttons === 1;
  return event.pointerType === 'touch' || isPrimaryButton;
}
function inBounds(host, event) {
  const { top, left, bottom, right } = host.getBoundingClientRect();
  return event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom;
}
function resolveTarget(event) {
  if (!(event.target instanceof Element)) return null;
  const host = event.target.closest(RIPPLE_TARGET_SELECTOR);
  if (!host || isDisabled(host)) return null;
  return host;
}
let initialized = false;
export function initGlobalRipples() {
  if (initialized || typeof document === 'undefined' || isForcedColors()) return;
  initialized = true;
  let hoveredHost = null;
  const setHovered = (host, active) => {
    const ctrl = getController(host);
    ctrl.hovered = active;
    const layer = active ? getOrCreateLayer(host) : host.querySelector(':scope > .koin-ripple-layer');
    layer?.classList.toggle('is-hovered', active);
  };
  document.addEventListener(
    'pointerover',
    (event) => {
      if (event.pointerType === 'touch') return;
      const host = resolveTarget(event);
      if (hoveredHost && hoveredHost !== host) {
        setHovered(hoveredHost, false);
        hoveredHost = null;
      }
      if (host && host !== hoveredHost) {
        hoveredHost = host;
        setHovered(host, true);
      }
    },
    true,
  );
  document.addEventListener(
    'pointerout',
    (event) => {
      if (!hoveredHost) return;
      if (event.relatedTarget instanceof Node && hoveredHost.contains(event.relatedTarget)) return;
      if (event.target instanceof Element && hoveredHost.contains(event.target)) {
        setHovered(hoveredHost, false);
        hoveredHost = null;
      }
    },
    true,
  );
  document.addEventListener(
    'pointerdown',
    async (event) => {
      const host = resolveTarget(event);
      if (!host) return;
      const ctrl = getController(host);
      if (!shouldReact(host, ctrl, event)) return;
      ctrl.rippleStartEvent = event;
      if (event.pointerType !== 'touch') {
        ctrl.state = State.WAITING_FOR_CLICK;
        startPressAnimation(host, ctrl, event);
        return;
      }
      if (ctrl.checkBoundsAfterContextMenu && !inBounds(host, event)) return;
      ctrl.checkBoundsAfterContextMenu = false;
      ctrl.state = State.TOUCH_DELAY;
      await new Promise((resolve) => setTimeout(resolve, TOUCH_DELAY_MS));
      if (ctrl.state !== State.TOUCH_DELAY) return;
      ctrl.state = State.HOLDING;
      startPressAnimation(host, ctrl, event);
    },
    true,
  );
  document.addEventListener(
    'pointerup',
    (event) => {
      const host = resolveTarget(event);
      if (!host) return;
      const ctrl = getController(host);
      if (!event.isPrimary) return;
      if (ctrl.state === State.HOLDING) {
        ctrl.state = State.WAITING_FOR_CLICK;
        return;
      }
      if (ctrl.state === State.TOUCH_DELAY) {
        ctrl.state = State.WAITING_FOR_CLICK;
        startPressAnimation(host, ctrl, ctrl.rippleStartEvent);
      }
    },
    true,
  );
  document.addEventListener(
    'click',
    (event) => {
      const host = resolveTarget(event);
      if (!host) return;
      const ctrl = getController(host);
      if (ctrl.state === State.WAITING_FOR_CLICK) {
        endPressAnimation(host, ctrl);
        return;
      }
      if (ctrl.state === State.INACTIVE) {
        startPressAnimation(host, ctrl, null);
        endPressAnimation(host, ctrl);
      }
    },
    true,
  );
  document.addEventListener(
    'pointercancel',
    (event) => {
      const host = resolveTarget(event);
      if (!host) return;
      const ctrl = getController(host);
      if (ctrl.state !== State.INACTIVE) {
        endPressAnimation(host, ctrl);
      }
    },
    true,
  );
  document.addEventListener(
    'contextmenu',
    (event) => {
      const host = resolveTarget(event);
      if (!host) return;
      const ctrl = getController(host);
      ctrl.checkBoundsAfterContextMenu = true;
      endPressAnimation(host, ctrl);
    },
    true,
  );
}
