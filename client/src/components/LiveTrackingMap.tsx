import { useEffect, useRef } from 'react';
import L from 'leaflet';

interface Props {
  restaurantLat: number;
  restaurantLng: number;
  restaurantName: string;
  deliveryLat: number;
  deliveryLng: number;
  deliveryAddress: string;
  riderLat: number | null;
  riderLng: number | null;
  riderName?: string | null;
  heightClass?: string;
}

function makePinIcon(emoji: string, bg: string, label: string) {
  return L.divIcon({
    className: 'crave-map-pin',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
        <div style="background:${bg};color:#fff;width:36px;height:36px;border-radius:9999px;display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 6px 16px rgba(0,0,0,0.28);border:2.5px solid #fff;">
          ${emoji}
        </div>
        <div style="margin-top:3px;background:#1C1C1C;color:#fff;font-size:10px;font-weight:700;padding:2px 7px;border-radius:9999px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.2);">
          ${label}
        </div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export function LiveTrackingMap({
  restaurantLat,
  restaurantLng,
  restaurantName,
  deliveryLat,
  deliveryLng,
  deliveryAddress,
  riderLat,
  riderLng,
  riderName,
  heightClass = 'h-[380px]',
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const riderMarkerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: false,
    });
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const restPos: L.LatLngExpression = [restaurantLat, restaurantLng];
    const dropPos: L.LatLngExpression = [deliveryLat, deliveryLng];

    L.marker(restPos, {
      icon: makePinIcon('🍽️', '#E23744', restaurantName.slice(0, 18)),
    })
      .addTo(map)
      .bindPopup(`<b>${restaurantName}</b><br/>Pickup Point`);

    L.marker(dropPos, {
      icon: makePinIcon('🏠', '#111827', 'Drop-off'),
    })
      .addTo(map)
      .bindPopup(`<b>Delivery Address</b><br/>${deliveryAddress}`);

    L.polyline([restPos, dropPos], {
      color: '#E23744',
      weight: 4,
      opacity: 0.75,
      dashArray: '8, 8',
    }).addTo(map);

    const bounds = L.latLngBounds([restPos, dropPos]);
    if (riderLat !== null && riderLng !== null) {
      bounds.extend([riderLat, riderLng]);
    }
    map.fitBounds(bounds, { padding: [55, 55], maxZoom: 15 });

    return () => {
      map.remove();
      mapRef.current = null;
      riderMarkerRef.current = null;
    };
  }, [restaurantLat, restaurantLng, restaurantName, deliveryLat, deliveryLng, deliveryAddress]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (riderLat !== null && riderLng !== null) {
      const pos: L.LatLngExpression = [riderLat, riderLng];
      if (!riderMarkerRef.current) {
        riderMarkerRef.current = L.marker(pos, {
          icon: makePinIcon('🛵', '#0EA5E9', riderName ? riderName.split(' ')[0] : 'Rider'),
          zIndexOffset: 500,
        }).addTo(map);
      } else {
        riderMarkerRef.current.setLatLng(pos);
      }
    }
  }, [riderLat, riderLng, riderName]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-gray-200 shadow-sm z-0`}
    />
  );
}
