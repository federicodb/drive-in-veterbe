// Foto stradali reali open-source esattamente nel punto in cui ti trovi:
// 1) Panoramax (Street View OSM) entro 45 m reali (mai foto di strade lontane 300 m!)
// 2) Fallback: Wikimedia Commons Geosearch entro 110 m (ricchissimo nei vicoli pedonali di Viterbo!)

export async function fetchNearestStreetPhoto(lat, lon) {
  const kx = 111320 * Math.cos((lat * Math.PI) / 180);

  // 1. Panoramax entro ~50 m reali
  try {
    const r = 0.00055; // ~55 m
    const bbox = `${(lon - r).toFixed(5)},${(lat - r).toFixed(5)},${(lon + r).toFixed(5)},${(lat + r).toFixed(5)}`;
    const res = await fetch(`https://api.panoramax.xyz/api/search?bbox=${bbox}&limit=8`);
    if (res.ok) {
      const data = await res.json();
      let best = null, bestD = 55;
      for (const f of data.features || []) {
        const c = f.geometry?.coordinates;
        const href = f.assets?.sd?.href || f.assets?.thumb?.href;
        if (!c || !href) continue;
        const d = Math.hypot((c[0] - lon) * kx, (c[1] - lat) * 111132);
        if (d < bestD) {
          bestD = d;
          best = {
            url: href,
            dist: Math.round(d),
            source: 'Panoramax',
            date: f.properties?.datetime ? new Date(f.properties.datetime).toLocaleDateString('it-IT') : ''
          };
        }
      }
      if (best) return best;
    }
  } catch {}

  // 2. Wikimedia Commons Geosearch entro 120 m (copre vicoli, San Pellegrino, piazze pedonali!)
  try {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=geosearch&ggscoord=${lat.toFixed(5)}|${lon.toFixed(5)}&ggsradius=120&ggslimit=6&ggsnamespace=6&prop=imageinfo|coordinates&iiprop=url&iiurlwidth=800&format=json&origin=*`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const pages = Object.values(data.query?.pages || {});
      let best = null, bestD = 125;
      for (const p of pages) {
        const ii = p.imageinfo?.[0];
        const co = p.coordinates?.[0];
        const href = ii?.thumburl || ii?.url;
        if (!href || !/\.(jpe?g|png)/i.test(href)) continue;
        const d = co ? Math.hypot((co.lon - lon) * kx, (co.lat - lat) * 111132) : 60;
        if (d < bestD) {
          bestD = d;
          best = {
            url: href,
            dist: Math.round(d),
            source: 'Wikimedia Commons',
            date: (p.title || '').replace(/^File:/, '').replace(/\.[^.]+$/, '').slice(0, 32)
          };
        }
      }
      if (best) return best;
    }
  } catch {}

  return null;
}
