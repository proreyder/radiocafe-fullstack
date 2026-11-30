import { useEffect, useRef, useState } from "react";

const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
let placesPromise;

function loadPlaces() {
  if (!placesPromise) {
    placesPromise = new Promise((resolve, reject) => {
      const callback = `radioCafeMapsReady${Date.now()}`;
      const script = document.createElement("script");
      const params = new URLSearchParams({
        key: mapsKey,
        loading: "async",
        callback,
        language: "es",
        region: "PE",
      });
      const timeout = window.setTimeout(() => fail(), 15000);
      function fail() {
        window.clearTimeout(timeout);
        delete window[callback];
        script.remove();
        placesPromise = undefined;
        reject(new Error("No se pudo cargar Google Maps"));
      }
      window[callback] = async () => {
        try {
          const places = await window.google.maps.importLibrary("places");
          window.clearTimeout(timeout);
          delete window[callback];
          resolve(places);
        } catch {
          fail();
        }
      };
      script.onerror = fail;
      script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
      script.async = true;
      document.head.appendChild(script);
    });
  }
  return placesPromise;
}

export default function DeliveryAddress({ address, setAddress, disabled }) {
  const container = useRef(null);
  const mapContainer = useRef(null);
  const [unavailable, setUnavailable] = useState(false);
  const [mapUnavailable, setMapUnavailable] = useState(false);

  useEffect(() => {
    if (!mapsKey || disabled) return;
    const controller = new AbortController();
    let widget;
    let select;
    let marker;

    loadPlaces().then(async ({ PlaceAutocompleteElement }) => {
      if (controller.signal.aborted || !container.current) return;
      widget = new PlaceAutocompleteElement({ includedRegionCodes: ["pe"] });
      widget.placeholder = "Busca una calle o dirección";
      widget.setAttribute("aria-label", "Buscar dirección de entrega");
      let map;
      try {
        const [{ Map }, { AdvancedMarkerElement }] = await Promise.all([
          window.google.maps.importLibrary("maps"),
          window.google.maps.importLibrary("marker"),
        ]);
        if (controller.signal.aborted) return;
        map = new Map(mapContainer.current, {
          center: { lat: -12.0464, lng: -77.0428 },
          zoom: 11,
          mapId: "DEMO_MAP_ID",
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });
        marker = new AdvancedMarkerElement({ map, title: "Dirección de entrega" });
      } catch {
        if (!controller.signal.aborted) setMapUnavailable(true);
      }
      select = async ({ placePrediction }) => {
        try {
          const place = placePrediction.toPlace();
          await place.fetchFields({ fields: ["formattedAddress", "location"] });
          if (controller.signal.aborted) return;
          if (place.formattedAddress) setAddress(place.formattedAddress);
          if (map && marker && place.location) {
            marker.position = place.location;
            map.panTo(place.location);
            map.setZoom(16);
          }
        } catch {
          if (!controller.signal.aborted) setUnavailable(true);
        }
      };
      widget.addEventListener("gmp-select", select);
      widget.addEventListener("gmp-error", () => setUnavailable(true));
      container.current.replaceChildren(widget);
    }).catch(() => {
      if (!controller.signal.aborted) setUnavailable(true);
    });

    return () => {
      controller.abort();
      if (widget) {
        widget.removeEventListener("gmp-select", select);
        widget.remove();
      }
      if (marker) marker.map = null;
    };
  }, [disabled, setAddress]);

  return (
    <div className="delivery-address">
      {mapsKey && !unavailable && (
        <div className="delivery-address-search">
          <span>Buscar dirección</span>
          <div ref={container} />
          <small>Selecciona una sugerencia para verla en el mapa y completa los detalles abajo.</small>
          {!mapUnavailable && <div ref={mapContainer} className="delivery-address-map" aria-label="Mapa de la dirección de entrega" />}
          {mapUnavailable && <small>No pudimos cargar el mapa. Puedes ingresar la dirección manualmente.</small>}
        </div>
      )}
      {unavailable && (
        <small>No pudimos cargar las sugerencias. Escribe tu dirección abajo.</small>
      )}
      <label>
        Dirección de entrega
        <input
          required
          disabled={disabled}
          maxLength={500}
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          placeholder="Calle, número y referencia"
          autoComplete="street-address"
        />
      </label>
    </div>
  );
}
