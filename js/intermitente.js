/* ===================== INTERMITENTES SINCRONIZADOS (dic 2026) =====================
   Al cambiar el formato general de un bloque intermitente (trabajo : pausa × rondas), cada ejercicio
   del bloque toma esos valores: series = rondas y reps = "trabajo:pausa". Las reps que el fisio escribió
   con otro formato (por ejemplo "10 c/u") no se tocan; solo las que ya son un tiempo "N:N" o están vacías.
   El título del bloque deja de repetir los números ("Intermitente 30:30 × 4"): a la derecha ya se ve
   el formato real, que siempre está al día. Solo actúa cuando el fisio cambia el formato. */

const INT_T = /^\s*\d+\s*:\s*\d+\s*$/;
function intLimpiaSub(sub){
  let s = String(sub || '');
  s = s.replace(/\s*\((?:intermitente\s*)?\d+\s*:\s*\d+(?:\s*[×x]\s*\d+)?\)\s*/gi, ' ');      // "(intermitente 15:15 × 4)"
  s = s.replace(/\d+\s*:\s*\d+(?:\s*[×x]\s*\d+)?/g, '');                                          // "30:30 × 4"
  s = s.replace(/\s{2,}/g, ' ').replace(/[\s·,–-]+$/, '').trim();
  return /^intermitente$/i.test(s) ? '' : s;
}
function intSync(d, g){
  const days = ensureCustom(), sg = days[+d] && days[+d].segs[+g];
  if(!sg || !sg.fmt || sg.fmt.t !== 'inter') return;
  const a = sg.fmt.a, b = sg.fmt.b, c = sg.fmt.c;
  const t = (a !== '' && a != null && b !== '' && b != null) ? `${a}:${b}` : null;
  sg.rows.forEach((r, i) => {
    if(t && (!String(r.r || '').trim() || INT_T.test(r.r))) r.r = t;
    if(c !== '' && c != null) r.s = String(c);
    if(r.q) r.q.s = +r.s || r.q.s;
    // en pantalla, sin repintar (el fisio sigue escribiendo en el formato)
    const sel = f => document.querySelector(`#out [data-d="${d}"][data-g="${g}"][data-r="${i}"][data-f="${f}"]`);
    const ir = sel('r'), is = sel('s');
    if(ir && ir !== document.activeElement) ir.value = r.r;
    if(is && is !== document.activeElement) is.value = r.s;
  });
  const ns = intLimpiaSub(sg.sub); if(ns !== (sg.sub || '')) sg.sub = ns;
}
$('#out').addEventListener('input', e => {
  const t = e.target; if(!t.dataset || !t.dataset.fmt || t.tagName !== 'INPUT') return;
  const [d, g] = t.dataset.fmt.split('|'); intSync(d, g); markDirty();
});
$('#out').addEventListener('change', e => {
  const t = e.target; if(!t.dataset || !t.dataset.fmt || t.tagName !== 'SELECT' || t.value !== 'inter') return;
  const [d, g] = t.dataset.fmt.split('|'); intSync(d, g); markDirty(); render();
});
