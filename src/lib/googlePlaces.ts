let placesLoader: Promise<void> | null = null;

declare global {
  interface Window {
    google?: any;
  }
}

export function loadGooglePlaces(): Promise<void> {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  if (!apiKey) return Promise.reject(new Error('Google Places is not configured. Use the GPS button or written address.'));
  if (window.google?.maps?.places) return Promise.resolve();
  if (placesLoader) return placesLoader;

  placesLoader = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-kora-google-places]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Google Business search could not load.')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.dataset.koraGooglePlaces = 'true';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places&language=en&region=RW`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Google Business search could not load.'));
    document.head.appendChild(script);
  });
  return placesLoader;
}
