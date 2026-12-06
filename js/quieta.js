/* ===================== PANTALLA QUIETA AL EDITAR (dic 2026) =====================
   Cada cambio en la ficha (lado, terapia, formato del bloque, elegir un ejercicio, etc.) vuelve a pintar
   todo el plan, y la página saltaba hacia arriba. Aquí:
   - Antes de pintar se recuerda lo último que tocó el fisio (o lo que está a la vista) y dónde estaba en
     la pantalla; después de pintar se deja en el mismo punto.
   - Si estaba escribiendo en un campo, el cursor vuelve a ese campo.
   - El reajuste de alto de nombres y notas (growAll) ya no mueve la pantalla.
   - Lo que sí debe llevar a otro lado (Editar día, Plantillas, cambiar de pestaña o de usuario) sigue igual:
     solo se mantiene la posición cuando es el mismo usuario y la misma pestaña. */

const QT = {t: null, at: 0};
const qtIn = el => !!(el && el.closest && el.closest('#out'));
document.addEventListener('pointerdown', e => { if(qtIn(e.target)){ QT.t = e.target; QT.at = Date.now(); } }, true);
document.addEventListener('focusin', e => { if(qtIn(e.target)){ QT.t = e.target; QT.at = Date.now(); } }, true);

/* Selector para volver a encontrar el mismo elemento después de pintar (por sus data-…) */
function qtSel(el){
  for(let n = el; n && n.id !== 'out'; n = n.parentElement){
    if(n.id && n.id !== 'out') return '#' + CSS.escape(n.id);
    const ds = [...n.attributes].filter(a => a.name.startsWith('data-') && a.name !== 'data-fx');
    if(ds.length) return n.tagName.toLowerCase() + ds.map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('');
  }
  return null;
}
function qtDia(el){ const d = el && el.closest && el.closest('section.day[data-day]'); return d ? `section.day[data-day="${d.dataset.day}"]` : null; }

/* Ancla: lo último tocado (si sigue a la vista) o lo que está en el primer tercio de la pantalla */
function qtAncla(){
  let el = null;
  if(QT.t && QT.t.isConnected && qtIn(QT.t) && Date.now() - QT.at < 20000){
    const r = QT.t.getBoundingClientRect(); if(r.bottom > 0 && r.top < innerHeight) el = QT.t;
  }
  if(!el){ const p = document.elementFromPoint(innerWidth / 2, Math.min(innerHeight / 3, 240)); if(qtIn(p)) el = p; }
  if(!el) return null;
  const sel = qtSel(el), dia = qtDia(el);
  const pos = s => { const x = s && document.querySelector('#out ' + s); return x ? x.getBoundingClientRect().top : null; };
  return {sel, dia, top: pos(sel), topDia: pos(dia)};
}
function qtVolver(a){
  if(!a) return;
  const busca = (s, y) => { if(!s || y == null) return false; const x = document.querySelector('#out ' + s); if(!x || !x.getClientRects().length) return false;
    const dy = x.getBoundingClientRect().top - y; if(Math.abs(dy) > 1) window.scrollTo(0, window.scrollY + dy); return true; };
  busca(a.sel, a.top) || busca(a.dia, a.topDia);
}
/* El campo donde se escribía: vuelve el cursor (sin mover la pantalla) */
function qtFoco(){
  const f = document.activeElement;
  if(!qtIn(f) || !/^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)) return null;
  let s0 = null, s1 = null; try{ s0 = f.selectionStart; s1 = f.selectionEnd; }catch(_){}
  return {sel: qtSel(f), s0, s1};
}
function qtFocoVolver(f){
  if(!f || !f.sel) return;
  const a = document.activeElement; if(a && a !== document.body && a.isConnected) return;   // otro código ya puso el foco donde debía
  const x = document.querySelector('#out ' + f.sel); if(!x) return;
  try{ x.focus({preventScroll: true}); if(f.s0 != null && x.setSelectionRange) x.setSelectionRange(f.s0, f.s1); }catch(_){}
}

/* growAll (alto de nombres y notas) sin mover la pantalla */
if(typeof growAll === 'function'){
  const _growQt = growAll;
  growAll = function(){ const a = qtAncla(), y = window.scrollY; const r = _growQt.apply(this, arguments); if(a) qtVolver(a); else if(window.scrollY !== y) window.scrollTo(0, y); return r; };
}

const _renderQt = render;
render = function(){
  const visible = !$('#fisioApp')?.hidden && !$('#work')?.hidden && window.scrollY > 4;
  const ctx = {id: curId, view}, a = visible ? qtAncla() : null, f = visible ? qtFoco() : null;
  const r = _renderQt.apply(this, arguments);
  if(!a || ctx.id !== curId || ctx.view !== view) return r;   // otro usuario u otra pestaña: no se toca
  qtVolver(a); qtFocoVolver(f);
  const y = window.scrollY;
  // después del reajuste de alto de los campos (siguiente cuadro), si nadie más movió la pantalla
  requestAnimationFrame(() => { if(Math.abs(window.scrollY - y) < 2 && ctx.id === curId && ctx.view === view) qtVolver(a); });
  return r;
};
