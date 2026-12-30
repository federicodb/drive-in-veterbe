# Efficienza e librerie

Vedi anche: [Prove](prove.md) · [Piano per il realismo](piano-realismo.md) · [Decisioni](decisioni.md) · torna alla [mappa](mappa.md)

Versioni controllate sul registro npm il 29 dicembre 2026.

## Dove si va adesso

Le tre dipendenze sono già all'ultima versione: three 0.188.0, Rapier 0.21.0, Vite 8.4.6. **Non c'è un aggiornamento da fare**; ci sono librerie nuove da valutare.

Su Iris Xe a 1600 × 900, qualità piena e senza adattamento, un fotogramma costa **da 21 a 33 ms** attendendo ogni volta la scheda video; di questi, 11–15 ms sono codice sul processore. In gioco processore e scheda video lavorano insieme e la qualità adattiva insegue i 60 fotogrammi.

## Migliorare l'efficienza

| Intervento | Guadagno atteso | Impegno | Rischio |
|---|---|---|---|
| **Riquadri caricati attorno a chi gioca** | avvio più rapido, meno memoria; condizione per le frazioni | alto | medio: tocca la costruzione della città |
| **Costruzione in un Web Worker** | la barra di caricamento non si blocca, telefoni più reattivi | medio | basso |
| **Meno gruppi da disegnare** (circa 300 chiamate per fotogramma) | qualche millisecondo di processore | medio | basso |
| **Texture KTX2** per i modelli | meno memoria video sui telefoni | basso | basso: serve il decodificatore WebAssembly |
| **Rapier con SIMD** | poco: la fisica costa circa 0,6 ms | basso | alcuni browser esclusi |

I guadagni sono attese, non misure: ogni passo va misurato con [costo.mjs](../tools/costo.mjs) prima e dopo.

## Librerie da valutare

| Libreria | Versione e licenza | A che servirebbe | Giudizio |
|---|---|---|---|
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | 0.10.1, MIT | raggi veloci sulle maglie | utile solo se camera o visibilità dovessero passare al 3D |
| [batched-mesh-extensions](https://github.com/agargaro/batched-mesh-extensions/) | 0.0.12, MIT | molte forme diverse in un disegno, con livelli di dettaglio | **da provare** per arredi e palazzi; su `BatchedMesh` c'è chi segnala [più lavoro per il processore](https://discourse.threejs.org/t/significant-performance-drop-and-high-cpu-usage-with-batchedmesh/67324) |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) | 1.3.0, MIT | livelli di dettaglio automatici | **da provare** per i modelli del parco auto |
| [glTF Transform](https://gltf-transform.dev) | 4.5.1, MIT | comprimere i modelli da riga di comando | **sì**, è solo uno strumento |
| [N8AO](https://github.com/N8python/n8ao) | 2.1.2, CC0 | occlusione ambientale | no: il GTAO del progetto fa già il lavoro |
| [postprocessing](https://github.com/pmndrs/postprocessing) | 6.39.6, Zlib | effetti finali fusi in un passaggio | no: bisognerebbe riscrivere la pipeline |

## WebGPU

`WebGPURenderer` ripiega da solo su WebGL 2 ([manuale di three.js](https://threejs.org/manual/en/webgpurenderer)) e dal settembre 2025 anche Safari supporta WebGPU, secondo una [guida alla migrazione](https://www.utsubo.com/blog/webgpu-threejs-migration-guide). Cambiare renderer è rapido, gli shader no: qui i materiali sono modificati con frammenti GLSL (`onBeforeCompile`) che andrebbero riscritti in TSL. Praticamente tutta l'immagine di questo gioco vive lì.

**Riconsiderarla** quando servirà calcolo sulla scheda video (erba, folla, visibilità) o quando i telefoni senza WebGPU saranno trascurabili. Prima prova: un solo materiale, il selciato, in una pagina a parte.

## Fonti

[Manuale di WebGPURenderer](https://threejs.org/manual/en/webgpurenderer) · [Esempio BatchedMesh con LOD e BVH](https://threejs.org/examples/webgl_batch_lod_bvh.html) · [Registro delle modifiche di Rapier](https://github.com/dimforge/rapier/blob/master/CHANGELOG.md) · [KTX2 con three.js](https://dev.to/translight3d/from-geometry-compression-to-ktx2-texture-compression-advanced-threejs-scene-optimization-with-4fp5)
