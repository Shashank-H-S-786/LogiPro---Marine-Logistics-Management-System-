import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in React Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Port coordinates mapping
const portCoordinates: Record<string, { lat: number; lng: number }> = {
  "Port of Kandla": { lat: 23.033863, lng: 70.216019 },
  "Port of Chennai": { lat: 13.0827, lng: 80.2707 },
  "Port of Kochi": { lat: 9.9312, lng: 76.2673 },
  "Port of Mumbai": { lat: 19.076, lng: 72.8777 },
  "Port of Kolkata": { lat: 22.5726, lng: 88.3639 },
  "Port of Visakhapatnam": { lat: 17.6868, lng: 83.2185 },
  "Port of Paradip": { lat: 20.3149, lng: 86.6114 },
  "Port of Tuticorin": { lat: 8.7642, lng: 78.1348 },
  "Port of Mangalore": { lat: 12.9141, lng: 74.8560 },
  "Port of Haldia": { lat: 22.0583, lng: 88.0583 },
};

// Custom icons for origin and destination
const originIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const destinationIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

interface DeliveryMapProps {
  originPort: string;
  destinationPort: string;
  shipName?: string;
  containerNo?: string;
  status?: string;
}

const DeliveryMap: React.FC<DeliveryMapProps> = ({
  originPort,
  destinationPort,
  shipName,
  containerNo,
  status
}) => {
  const mapRef = useRef<L.Map | null>(null);

  // Get coordinates for both ports
  const originCoords = portCoordinates[originPort];
  const destCoords = portCoordinates[destinationPort];

  // If either port is not found, show error message
  if (!originCoords || !destCoords) {
    return (
      <div className="bg-gray-50 rounded-lg p-8 text-center">
        <div className="text-gray-500">
          <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-1.447-.894L15 4m0 13V4m0 0L9 7" />
          </svg>
          <p className="text-sm">Map unavailable</p>
          <p className="text-xs text-gray-400 mt-1">
            Port coordinates not found for {!originCoords ? originPort : destinationPort}
          </p>
        </div>
      </div>
    );
  }

  // Calculate center point and bounds
  const centerLat = (originCoords.lat + destCoords.lat) / 2;
  const centerLng = (originCoords.lng + destCoords.lng) / 2;
  
  // Route line coordinates
  const routeCoordinates: [number, number][] = [
    [originCoords.lat, originCoords.lng],
    [destCoords.lat, destCoords.lng]
  ];

  // Fit bounds to show both ports
  useEffect(() => {
    if (mapRef.current) {
      const bounds = L.latLngBounds([
        [originCoords.lat, originCoords.lng],
        [destCoords.lat, destCoords.lng]
      ]);
      mapRef.current.fitBounds(bounds, { padding: [20, 20] });
    }
  }, [originCoords, destCoords]);

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
        <h4 className="text-sm font-medium text-gray-900">Shipping Route</h4>
        <p className="text-xs text-gray-500 mt-1">
          {originPort} → {destinationPort}
        </p>
      </div>
      
      <div className="relative">
        <MapContainer
          ref={mapRef}
          center={[centerLat, centerLng]}
          zoom={6}
          style={{ height: '400px', width: '100%' }}
          className="z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {/* Origin Port Marker */}
          <Marker 
            position={[originCoords.lat, originCoords.lng]} 
            icon={originIcon}
          >
            <Popup>
              <div className="text-sm">
                <div className="font-semibold text-green-700">Origin Port</div>
                <div className="mt-1">{originPort}</div>
                {shipName && (
                  <div className="text-xs text-gray-600 mt-1">
                    Ship: {shipName}
                  </div>
                )}
              </div>
            </Popup>
          </Marker>

          {/* Destination Port Marker */}
          <Marker 
            position={[destCoords.lat, destCoords.lng]} 
            icon={destinationIcon}
          >
            <Popup>
              <div className="text-sm">
                <div className="font-semibold text-red-700">Destination Port</div>
                <div className="mt-1">{destinationPort}</div>
                {containerNo && (
                  <div className="text-xs text-gray-600 mt-1">
                    Container: {containerNo}
                  </div>
                )}
              </div>
            </Popup>
          </Marker>

          {/* Route Line */}
          <Polyline
            positions={routeCoordinates}
            color="#3b82f6"
            weight={3}
            opacity={0.7}
            dashArray="10, 10"
          />
        </MapContainer>

        {/* Status overlay */}
        {status && (
          <div className="absolute top-4 right-4 z-10">
            <div className={`px-3 py-1 rounded-full text-xs font-medium shadow-lg ${
              status === "Delivered"
                ? "bg-green-100 text-green-800 border border-green-200"
                : status === "In Transit"
                  ? "bg-blue-100 text-blue-800 border border-blue-200"
                  : status === "Docked"
                    ? "bg-yellow-100 text-yellow-800 border border-yellow-200"
                    : "bg-gray-100 text-gray-800 border border-gray-200"
            }`}>
              {status}
            </div>
          </div>
        )}
      </div>

      {/* Map Legend */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center justify-between text-xs text-gray-600">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span>Origin</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span>Destination</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-4 h-0.5 bg-blue-500" style={{ borderTop: '2px dashed #3b82f6' }}></div>
              <span>Route</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeliveryMap;