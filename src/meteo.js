// Il tempo che fa davvero a Viterbo, adesso. Con una chiave di OpenWeather (variabile VITE_OPENWEATHER_KEY in viterbo-2027/.env.local) si usa quel servizio;
// senza chiave si usa Open-Meteo, che non la chiede (dati CC BY 4.0). Si inviano solo le coordinate della città. Se la rete manca resta il tempo che cambia da solo.
const LAT = 42.42, LON = 12.11, OGNI = 6e5, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), CHIAVE = import.meta.env?.VITE_OPENWEATHER_KEY || '';
const prendi = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(25000), referrerPolicy: 'no-referrer' }); if (!r.ok) throw Error('meteo ' + r.status); return r.json(); };
/** Misure → aria del gioco: nuvole 0..100, pioggia mm/h, vento m/s, da: gradi di provenienza, vista in metri. */
export function traduci({ nuvole, pioggia, vento, da, vista = 1e4, gradi, codice = 0, fonte }) {
  const n = cl(nuvole / 100), piove = pioggia > .05 ? cl(.22 + Math.sqrt(pioggia) * .34) : 0, a = (da + 180) * Math.PI / 180;      // il vento va dalla parte opposta a quella da cui viene
  return { cumuli: piove ? Math.max(.92, n) : n < .12 ? .06 + n * .6 : n < .85 ? .14 + n * .62 : 1, velo: cl(.05 + n * .85), vento: cl(vento / 13), piove, nebbia: cl((3000 - vista) / 2800), verso: [Math.sin(a), -Math.cos(a)],
    stato: piove ? 'pioggia' : n > .82 ? 'coperto' : n > .38 ? 'velato' : 'sereno', gradi: Math.round(gradi), neve: codice, fonte };
}
export async function meteoVero() {
  if (CHIAVE) try { const j = await prendi(`https://api.openweathermap.org/data/2.5/weather?lat=${LAT}&lon=${LON}&units=metric&appid=${CHIAVE}`);
    return traduci({ nuvole: j.clouds?.all ?? 0, pioggia: j.rain?.['1h'] ?? j.snow?.['1h'] ?? 0, vento: j.wind?.speed ?? 1, da: j.wind?.deg ?? 0, vista: j.visibility, gradi: j.main.temp, codice: +!!j.snow, fonte: 'OpenWeather' }); } catch (e) { console.warn('OpenWeather non risponde, uso Open-Meteo:', e.message); }
  const c = (await prendi(`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,precipitation,snowfall,cloud_cover,wind_speed_10m,wind_direction_10m,visibility&wind_speed_unit=ms`)).current;
  return traduci({ nuvole: c.cloud_cover, pioggia: c.precipitation * 4, vento: c.wind_speed_10m, da: c.wind_direction_10m, vista: c.visibility, gradi: c.temperature_2m, codice: +(c.snowfall > 0), fonte: 'Open-Meteo' });      // precipitation: millimetri nell'ultimo quarto d'ora
}
/** Tiene aggiornata l'aria: subito, poi ogni dieci minuti quando la pagina si vede. */
export function seguiMeteo(aria, dopo) {
  let ultimo = 0, corre = false; const giro = async () => { if (corre || aria.scelta !== 'vero' || document.hidden || Date.now() - ultimo < OGNI) return; corre = true; try { const m = await meteoVero(); aria.vero(m, !ultimo); ultimo = Date.now(); dopo?.(m); } catch (e) { console.warn(e.message); ultimo = Date.now() - OGNI + 6e4; } corre = false; };
  giro(); setInterval(giro, 15e3); return { adesso() { ultimo = 0; giro(); } };
}
