import { useEffect, useRef, useState } from 'react';
import { LocateFixed, MapPin } from 'lucide-react';
import './tunisia-location-picker.css';

type Point = { lat: number; lng: number };
type Props = { value: Point | null; onChange: (point: Point) => void; lang: 'ar' | 'fr' | 'en' };

declare global { interface Window { L?: any } }
let leafletPromise: Promise<any> | null = null;

function loadLeaflet(): Promise<any> {
  if (window.L) return Promise.resolve(window.L);
  if (!leafletPromise) leafletPromise = new Promise((resolve, reject) => {
    if (!document.querySelector('link[data-tuncar-leaflet]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      link.dataset.tuncarLeaflet = 'true';
      document.head.appendChild(link);
    }
    const existing = document.querySelector<HTMLScriptElement>('script[data-tuncar-leaflet]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.L));
      existing.addEventListener('error', reject);
      if (window.L) resolve(window.L);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.dataset.tuncarLeaflet = 'true';
    script.onload = () => window.L ? resolve(window.L) : reject(new Error('Leaflet did not initialize'));
    script.onerror = () => reject(new Error('Could not load the map library'));
    document.body.appendChild(script);
  });
  return leafletPromise;
}

const labels = {
  ar: { title: 'حدد موقع التوصيل على الخريطة', hint: 'حرّك العلامة إلى باب منزلك أو اضغط على موقعك في الخريطة', locate: 'تحديد موقعي', locating: 'جارٍ تحديد الموقع…', permission: 'اسمح بالوصول إلى الموقع أو اختر النقطة يدوياً', selected: 'إحداثيات نقطة التوصيل', loading: 'جارٍ تحميل خريطة تونس…', error: 'تعذر تحميل الخريطة. تحقق من اتصال الإنترنت.' },
  fr: { title: 'Choisissez le point de livraison', hint: 'Déplacez le repère ou cliquez sur la carte pour préciser votre adresse', locate: 'Me localiser', locating: 'Localisation…', permission: 'Autorisez la localisation ou choisissez le point manuellement', selected: 'Coordonnées du point de livraison', loading: 'Chargement de la carte de Tunisie…', error: 'Carte indisponible. Vérifiez votre connexion.' },
  en: { title: 'Pin your delivery location', hint: 'Drag the marker or click the map to set the exact delivery point', locate: 'Use my location', locating: 'Locating…', permission: 'Allow location access or choose a point manually', selected: 'Delivery point coordinates', loading: 'Loading Tunisia map…', error: 'Map unavailable. Check your internet connection.' }
};

export default function TunisiaLocationPicker({ value, onChange, lang }: Props) {
  const mapElement = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const onChangeRef = useRef(onChange);
  const [loading, setLoading] = useState(true);
  const [mapError, setMapError] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState(false);
  const t = labels[lang] || labels.en;

  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  useEffect(() => {
    let active = true;
    loadLeaflet().then(L => {
      if (!active || !mapElement.current || mapRef.current) return;
      const initial = value || { lat: 33.8869, lng: 9.5375 };
      const map = L.map(mapElement.current, { scrollWheelZoom: true, maxBounds: [[30.0, 7.2], [37.8, 11.9]], maxBoundsViscosity: 0.75 }).setView([initial.lat, initial.lng], value ? 14 : 6);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>' }).addTo(map);
      const marker = L.marker([initial.lat, initial.lng], { draggable: true }).addTo(map);
      const publish = (latlng: any) => onChangeRef.current({ lat: Number(latlng.lat.toFixed(6)), lng: Number(latlng.lng.toFixed(6)) });
      map.on('click', (event: any) => { marker.setLatLng(event.latlng); publish(event.latlng); });
      marker.on('dragend', () => publish(marker.getLatLng()));
      mapRef.current = map;
      markerRef.current = marker;
      setLoading(false);
    }).catch(() => { if (active) { setLoading(false); setMapError(true); } });
    return () => { active = false; if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; markerRef.current = null; } };
  }, []);

  useEffect(() => {
    if (!value || !mapRef.current || !markerRef.current) return;
    const point = [value.lat, value.lng];
    markerRef.current.setLatLng(point);
    mapRef.current.setView(point, Math.max(mapRef.current.getZoom(), 14));
  }, [value?.lat, value?.lng]);

  const locate = () => {
    if (!navigator.geolocation) { setGeoError(true); return; }
    setLocating(true); setGeoError(false);
    navigator.geolocation.getCurrentPosition(position => {
      const point = { lat: position.coords.latitude, lng: position.coords.longitude };
      onChangeRef.current(point);
      if (mapRef.current) mapRef.current.setView([point.lat, point.lng], 16);
      setLocating(false);
    }, () => { setLocating(false); setGeoError(true); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  };

  return <section className="tn-location-picker" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
    <div className="tn-location-heading"><div><h3><MapPin size={18}/>{t.title}</h3><p>{t.hint}</p></div><button type="button" onClick={locate} disabled={locating}><LocateFixed size={16}/>{locating ? t.locating : t.locate}</button></div>
    <div className="tn-location-map-wrap"><div ref={mapElement} className="tn-location-map"/>{loading && <div className="tn-map-overlay">{t.loading}</div>}{mapError && <div className="tn-map-overlay tn-map-error">{t.error}</div>}</div>
    {geoError && <p className="tn-location-warning">{t.permission}</p>}
    {value && <div className="tn-location-coordinates"><MapPin size={14}/><span>{t.selected}: {value.lat.toFixed(6)}, {value.lng.toFixed(6)}</span></div>}
  </section>;
}
