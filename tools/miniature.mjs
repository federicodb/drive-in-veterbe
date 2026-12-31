// Cuoce le miniature di garage e sfide: una foto da studio per mezzo, persona e abito. Da rifare quando cambia un modello o il catalogo.
// uso, col banco acceso: curl --data-binary @tools/miniature.mjs 127.0.0.1:7799   (self.__solo = ['golf', …] per rifarne alcune)
const fs = process.getBuiltinModule('fs'), D = 'public/assets/miniature/'; fs.mkdirSync(D, { recursive: true }); const E = JSON.parse(await b.ev('JSON.stringify(self.__solo||(e=>[...e.mezzi,...e.persone,...e.abiti])(__g.elenchi()))')); let n = 0, k = 0; const no = [];
for (const id of E) { const u = await b.ev(`__g.miniatura('${id}').catch(e=>'ERR '+e.message)`); if (!u || !u.startsWith('data:')) { no.push(id + ' ' + u); continue; } const q = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(D + id + '.webp', q); n++; k += q.length; }
return n + ' miniature, ' + (k / 1024 | 0) + ' KB; mancate: ' + no.join(', ');
