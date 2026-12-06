import noiseLight from './assets/noise-light.png';
import noiseDark from './assets/noise-dark.png';
import './noise-blobs.css';
const clamp01 = (value) => Math.min(Math.max(Number(value) || 0, 0), 1);
const toCssUrl = (src) => {
  if (!src) return 'none';
  if (typeof src === 'string') {
    return /^url\(/i.test(src) ? src : `url("${src}")`;
  }
  if (typeof src === 'object' && src.src) {
    return `url("${src.src}")`;
  }
  return 'none';
};
export default function NoiseBlobs({
  opacity = 1,
  energy = 0,
  scale = 1,
  blur = 0,
  color1 = 'var(--md-sys-color-primary-container, #373737)',
  color2 = 'var(--md-sys-color-tertiary-container, #ffffff)',
  saturation = 1.5,
  noise = true,
  noiseOpacity = 0.3,
  noiseVariant = 'auto',
  noiseLightSrc = noiseLight,
  noiseDarkSrc = noiseDark,
  className = '',
  style,
  ...rest
}) {
  const normalizedEnergy = clamp01(energy);
  const blurRadius = Math.max(Number(blur) || 0, 0);
  const cssVars = {
    '--nb-opacity': opacity,
    '--nb-duration-1': `${10 - normalizedEnergy * 3.5}s`,
    '--nb-duration-2': `${15 - normalizedEnergy * 4.5}s`,
    '--nb-blob-scale': (1 + normalizedEnergy * 0.1) * scale,
    '--nb-blob-opacity': 0.5 + normalizedEnergy * 0.15,
    '--nb-color-1': color1,
    '--nb-color-2': color2,
    '--nb-blob-blur': `${blurRadius}px`,
    '--nb-saturation': saturation,
    '--nb-noise-opacity': noiseOpacity,
    '--nb-noise-light': toCssUrl(noiseLightSrc),
    '--nb-noise-dark': toCssUrl(noiseDarkSrc),
    ...style,
  };
  return (
    <div
      className={`noise-blobs ${className}`.trim()}
      style={cssVars}
      data-noise-theme={noiseVariant}
      aria-hidden="true"
      {...rest}
    >
      {noise && <div className="noise-blobs__noise" />}
    </div>
  );
}
