declare global {
  interface Window {
    __FORCE_WEBGL_FAILURE__?: boolean;
  }
}

/**
 * Checks whether WebGL context creation succeeds in the current browser environment.
 * Respects `?webgl=0` and `window.__FORCE_WEBGL_FAILURE__` for deterministic classroom/QA fallback testing.
 */
export function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    if (window.__FORCE_WEBGL_FAILURE__ === true) {
      return false;
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('webgl') === '0' || params.get('mode') === '2d') {
      return false;
    }
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}
