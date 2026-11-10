// ==UserScript==
// @name             vectorizer.ai free SVG export (floating button)
// @match            https://vectorizer.ai/*
// @version          8.2
// @description      Captures vectorized Path2D draws and exports as SVG with a preview modal and layer/padding sliders.
// @updateURL        https://raw.githubusercontent.com/quonaro/vectorizer-download-svg/main/vectorizer-ai-svg-export.user.js
// @downloadURL      https://raw.githubusercontent.com/quonaro/vectorizer-download-svg/main/vectorizer-ai-svg-export.user.js
// @run-at           document-start
// @grant            none
// ==/UserScript==

(function inject() {
  const target = document.head || document.documentElement;
  if (!target) return setTimeout(inject, 10);
  const s = document.createElement('script');
  s.textContent = `
try {
  window.__vzMarkers = ['v7 start'];
  const SVG_NS = 'http://www.w3.org/2000/svg';

  // Все захваченные пути: {d, m, fill, stroke, sw, alpha, canvasId, seq}
  const captured = (window.__vzCaptured = []);
  let seq = 0;
  let canvasSeq = 0;
  const canvasIds = new WeakMap();
  const canvasId = (cv) => { let id = canvasIds.get(cv); if (!id) { id = 'cv' + (++canvasSeq); canvasIds.set(cv, id); } return id; };

  const OrigPath2D = window.Path2D;
  class CustomPath2D extends OrigPath2D {
    constructor(src) { super(); this.pathData=''; this.cx=null; this.cy=null; this.last='';
      if (typeof src === 'string') this.pathData += src; }
    _u(x,y,c){this.cx=x;this.cy=y;this.last=c;}
    moveTo(x,y){super.moveTo(x,y);this.pathData+='M'+x+' '+y+' ';this._u(x,y,'M');}
    lineTo(x,y){super.lineTo(x,y);this.pathData+='L'+x+' '+y+' ';this._u(x,y,'L');}
    closePath(){super.closePath();this.pathData+='Z ';this.cx=this.cy=null;this.last='Z';}
    arc(x,y,r,a0,a1,ccw){super.arc(x,y,r,a0,a1,ccw);
      const sx=x+r*Math.cos(a0),sy=y+r*Math.sin(a0),ex=x+r*Math.cos(a1),ey=y+r*Math.sin(a1);
      let da=a1-a0; if(!ccw&&da<0)da+=2*Math.PI; if(ccw&&da>0)da-=2*Math.PI;
      const L=Math.abs(da)>Math.PI?1:0,S=ccw?0:1;
      if(this.cx===null||this.last==='Z')this.pathData+='M'+sx+' '+sy+' ';
      else if(Math.hypot(this.cx-sx,this.cy-sy)>1e-6)this.pathData+='L'+sx+' '+sy+' ';
      this.pathData+='A'+r+' '+r+' 0 '+L+' '+S+' '+ex+' '+ey+' '; this._u(ex,ey,'A');}
    arcTo(x1,y1,x2,y2,r){super.arcTo(x1,y1,x2,y2,r);
      if(this.cx===null){this.moveTo(x1,y1);this.lineTo(x2,y2);return;}
      const x0=this.cx,y0=this.cy,dx1=x0-x1,dy1=y0-y1,dx2=x2-x1,dy2=y2-y1;
      const l1=Math.hypot(dx1,dy1),l2=Math.hypot(dx2,dy2);
      if(!l1||!l2||!r){this.lineTo(x1,y1);return;}
      const v1x=dx1/l1,v1y=dy1/l1,v2x=dx2/l2,v2y=dy2/l2;
      const ang=Math.acos(Math.min(1,Math.max(-1,v1x*v2x+v1y*v2y)));
      if(ang===0){this.lineTo(x1,y1);return;}
      const tan=r/Math.tan(ang/2);
      if(tan>l1||tan>l2){this.lineTo(x1,y1);return;}
      const t1x=x1+v1x*tan,t1y=y1+v1y*tan,t2x=x1+v2x*tan,t2y=y1+v2y*tan;
      const cw=v1x*v2y-v1y*v2x<0;
      this.lineTo(t1x,t1y); this.pathData+='A'+r+' '+r+' 0 0 '+(cw?1:0)+' '+t2x+' '+t2y+' ';
      this._u(t2x,t2y,'A');}
    bezierCurveTo(a,b,c,d,x,y){super.bezierCurveTo(a,b,c,d,x,y);
      this.pathData+='C'+a+' '+b+' '+c+' '+d+' '+x+' '+y+' '; this._u(x,y,'C');}
    quadraticCurveTo(cx,cy,x,y){super.quadraticCurveTo(cx,cy,x,y);
      this.pathData+='Q'+cx+' '+cy+' '+x+' '+y+' '; this._u(x,y,'Q');}
    rect(x,y,w,h){super.rect(x,y,w,h);
      this.pathData+='M'+x+' '+y+' L'+(x+w)+' '+y+' L'+(x+w)+' '+(y+h)+' L'+x+' '+(y+h)+' Z ';
      this.cx=this.cy=null;this.last='Z';}
    ellipse(cx,cy,rx,ry,rot,a0,a1,ccw){super.ellipse(cx,cy,rx,ry,rot,a0,a1,ccw);
      const rd=rot*180/Math.PI,cr=Math.cos(rot),sr=Math.sin(rot);
      const sx=cx+rx*Math.cos(a0)*cr-ry*Math.sin(a0)*sr,
            sy=cy+rx*Math.cos(a0)*sr+ry*Math.sin(a0)*cr,
            ex=cx+rx*Math.cos(a1)*cr-ry*Math.sin(a1)*sr,
            ey=cy+rx*Math.cos(a1)*sr+ry*Math.sin(a1)*cr;
      let da=a1-a0; if(!ccw&&da<0)da+=2*Math.PI; if(ccw&&da>0)da-=2*Math.PI;
      const L=Math.abs(da)>Math.PI?1:0,S=ccw?0:1;
      if(this.cx===null||this.last==='Z')this.pathData+='M'+sx+' '+sy+' ';
      else if(Math.hypot(this.cx-sx,this.cy-sy)>1e-6)this.pathData+='L'+sx+' '+sy+' ';
      this.pathData+='A'+rx+' '+ry+' '+rd+' '+L+' '+S+' '+ex+' '+ey+' '; this._u(ex,ey,'A');}
    getPathData(){return this.pathData.trim();}
  }
  window.Path2D = CustomPath2D;
  window.__vzMarkers.push('Path2D patched');

  const P = CanvasRenderingContext2D.prototype;
  const oFill = P.fill, oStroke = P.stroke;

  const captureIndex = new Map();
  function record(rec) {
    // тип отрисовки в ключе: иначе stroke того же пути затирает его fill
    const k = rec.d + '|' + rec.m + '|' + (rec.stroke !== undefined ? 's' : 'f');
    const prev = captureIndex.get(k);
    if (prev) {
      prev.fill = rec.fill; prev.stroke = rec.stroke; prev.sw = rec.sw;
      prev.alpha = rec.alpha; prev.seq = rec.seq;
      return;
    }
    captureIndex.set(k, rec);
    captured.push(rec);
  }

  P.fill = function () {
    oFill.apply(this, arguments);
    const p = arguments[0];
    if (p instanceof CustomPath2D) {
      const d = p.getPathData();
      if (d) {
        const t = this.getTransform();
        record({
          d, m: [t.a,t.b,t.c,t.d,t.e,t.f].join(' '),
          fill: String(this.fillStyle), alpha: this.globalAlpha,
          cv: canvasId(this.canvas), seq: seq++
        });
      }
    }
  };
  P.stroke = function () {
    oStroke.apply(this, arguments);
    const p = arguments[0];
    if (p instanceof CustomPath2D) {
      const d = p.getPathData();
      if (d) {
        const t = this.getTransform();
        record({
          d, m: [t.a,t.b,t.c,t.d,t.e,t.f].join(' '),
          stroke: String(this.strokeStyle), sw: this.lineWidth || 1,
          alpha: this.globalAlpha, cv: canvasId(this.canvas), seq: seq++
        });
      }
    }
  };
  window.__vzMarkers.push('fill/stroke patched');

  // ---------- export core ----------
  function qKey(m) {
    const v = m.split(' ').map(Number);
    const r = (x, p) => { const f = Math.pow(10, p); return Math.round(x * f) / f; };
    return [r(v[0], 4), r(v[1], 4), r(v[2], 4), r(v[3], 4), r(v[4], 1), r(v[5], 1)].join(',');
  }

  function linKey(m) {
    const v = m.split(' ');
    return v.slice(0, 4).map(x => Number(x).toFixed(4)).join(',');
  }
  function trKey(m) {
    const v = m.split(' ');
    return Number(v[4]).toFixed(1) + ',' + Number(v[5]).toFixed(1);
  }
  // тип отрисовки: заливка или обводка (один и тот же путь может быть и тем, и другим)
  const kind = c => c.stroke !== undefined ? 's' : 'f';

  function pathsGroup(items) {
    const g = document.createElementNS(SVG_NS, 'g');
    let maxSw = 0;
    for (const c of items) {
      const el = document.createElementNS(SVG_NS, 'path');
      el.setAttribute('d', c.d);
      if (c.m !== '1 0 0 1 0 0') el.setAttribute('transform', 'matrix(' + c.m + ')');
      if (c.stroke) {
        el.setAttribute('fill', 'none');
        el.setAttribute('stroke', c.stroke);
        el.setAttribute('stroke-width', String(c.sw));
        if (c.alpha < 1) el.setAttribute('stroke-opacity', String(c.alpha));
        maxSw = Math.max(maxSw, c.sw);
      } else {
        el.setAttribute('fill', c.fill);
        if (c.alpha < 1) el.setAttribute('fill-opacity', String(c.alpha));
      }
      g.appendChild(el);
    }
    return { g, maxSw };
  }

  // bbox группы с учётом трансформов (getBBox у <g> их учитывает)
  function bboxOf(items, w, h) {
    try {
      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('width', String(w || 1000));
      svg.setAttribute('height', String(h || 1000));
      svg.appendChild(pathsGroup(items).g);
      const holder = document.createElement('div');
      holder.setAttribute('style', 'position:absolute;left:-99999px;top:0;overflow:hidden;pointer-events:none;');
      holder.appendChild(svg);
      document.body.appendChild(holder);
      const r = svg.firstChild.getBBox();
      document.body.removeChild(holder);
      if (r && isFinite(r.x) && isFinite(r.y) && r.width > 0 && r.height > 0)
        return { x: r.x, y: r.y, w: r.width, h: r.height };
    } catch (e) {}
    return null;
  }

  // opts: { layers: 1..N, pad: % отступ, merge: склеивать тайлы }
  function collect(opts) {
    opts = opts || {};
    const merge = opts.merge !== false;
    if (!captured.length) return null;

    // 1) схлопываем одинаковые отрисовки (тот же путь + та же матрица + тип), оставляя последнюю
    const seen = new Map();
    for (const c of captured) seen.set(c.d + '|' + qKey(c.m) + '|' + kind(c), c);
    const raw = [...seen.values()];

    // 2) опорный масштаб отрисовки (a,b,c,d) — по числу путей
    const linCount = {};
    for (const c of raw) { const k = linKey(c.m); linCount[k] = (linCount[k] || 0) + 1; }
    const domLin = Object.keys(linCount).sort((a, b) => linCount[b] - linCount[a])[0];
    const base = domLin.split(',').map(Number);

    // 3) опорное смещение для каждого масштаба: сайт рисует картинку тайлами,
    //    каждый тайл — свой canvas со своим сдвигом, но путь остаётся в координатах изображения
    const trMap = {};
    if (merge) for (const c of raw) {
      const k = linKey(c.m), t = trKey(c.m);
      const m = trMap[k] || (trMap[k] = {});
      m[t] = (m[t] || 0) + 1;
    }
    const refTr = {};
    for (const k in trMap) refTr[k] = Object.keys(trMap[k]).sort((a, b) => trMap[k][b] - trMap[k][a])[0].split(',');
    const bt = refTr[domLin] || ['0', '0'];

    // 4) выравниваем тайлы и проходы: все матрицы приводим к опорному масштабу и сдвигу.
    //    Сайт рисует заливки и обводки разными проходами/канвасами с разным dpr-масштабом,
    //    а координаты путей при этом остаются в координатах изображения
    const items = raw.map(c => {
      const key = qKey(c.m);
      const lin = linKey(c.m);
      return {
        d: c.d, key, lin, fill: c.fill, stroke: c.stroke, sw: c.sw, alpha: c.alpha, seq: c.seq,
        m: merge ? [base[0], base[1], base[2], base[3], +bt[0], +bt[1]].join(' ') : c.m
      };
    });

    // 5) после выравнивания дубликаты тайлов/проходов становятся идентичными — убираем
    const seen2 = new Map();
    for (const c of items) seen2.set(c.d + '|' + c.m + '|' + kind(c), c);
    const uniq = [...seen2.values()].sort((a, b) => a.seq - b.seq);
    if (!uniq.length) return null;

    // 6) слой = группа по исходной матрице (тайл/проход)
    const groups = new Map();
    for (const c of uniq) {
      let g = groups.get(c.key);
      if (!g) groups.set(c.key, g = { key: c.key, m: c.m, items: [], last: 0, dom: c.lin === domLin });
      g.items.push(c); g.last = Math.max(g.last, c.seq);
    }
    const list = [...groups.values()].sort((a, b) =>
      (Number(b.dom) - Number(a.dom)) || (b.items.length - a.items.length) || (b.last - a.last));
    // с выравниванием все группы уже в одной системе координат — по умолчанию берём все
    const autoLayers = merge ? list.length : 1;

    const requested = Number(opts.layers);
    const layers = Math.max(1, Math.min(requested > 0 ? requested : autoLayers, list.length));
    const chosen = [];
    for (let i = 0; i < layers; i++) chosen.push.apply(chosen, list[i].items);
    chosen.sort((a, b) => a.seq - b.seq);

    return { groups: list, items: chosen, layers, autoLayers, total: uniq.length };
  }

  function buildSvg(opts) {
    opts = opts || {};
    const data = collect(opts);
    if (!data || !data.items.length) return null;
    const built = pathsGroup(data.items);

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('xmlns', SVG_NS);
    svg.appendChild(built.g);

    // viewBox по реальному bbox контента, а не по размеру canvas (иначе края обрезаются)
    const bb = bboxOf(data.items, 1000, 1000);
    let vb = { x: 0, y: 0, w: 1000, h: 1000 };
    if (bb) {
      const padPct = Math.max(0, Math.min(50, Number(opts.pad) || 0)) / 100;
      const pad = Math.max(bb.w, bb.h) * padPct + built.maxSw;
      vb = { x: bb.x - pad, y: bb.y - pad, w: bb.w + pad * 2, h: bb.h + pad * 2 };
    }
    const num = v => String(Math.round(v * 1000) / 1000);
    svg.setAttribute('viewBox', num(vb.x) + ' ' + num(vb.y) + ' ' + num(vb.w) + ' ' + num(vb.h));
    svg.setAttribute('width', String(Math.round(vb.w)));
    svg.setAttribute('height', String(Math.round(vb.h)));
    window.__vzSvgEl = svg;
    window.__vzInfo = {
      layers: data.layers, groups: data.groups.length, autoLayers: data.autoLayers,
      paths: data.items.length, captured: data.total,
      groupSizes: data.groups.map(x => x.items.length),
      viewBox: [vb.x, vb.y, vb.w, vb.h]
    };
    return svg;
  }
  window.__vzBuild = buildSvg;
  window.__vzCollect = collect;

  // ---------- download ----------
  function download(svg) {
    const n = svg.querySelectorAll('path').length;
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\\n' + svg.outerHTML;
    const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = (document.title.replace(/ - Vectorizer\\.AI.*|\\.[^.]*$/g, '') || 'vectorized') + '.svg';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    closePreview();
    flash('✅ saved ' + n);
  }

  // ---------- preview modal ----------
  const ui = { layers: 0, auto: true, pad: 2, merge: true, svg: null };
  let modal = null;
  let flashTimer = 0;

  function flash(msg) {
    const btn = document.getElementById('vz-export-btn');
    if (!btn) return;
    btn.textContent = msg;
    btn.dataset.flash = '1';
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { btn.dataset.flash = ''; }, 2200);
  }

  function buildModal() {
    const el = document.createElement('div');
    el.id = 'vz-modal';
    el.setAttribute('style', 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.72);padding:20px;box-sizing:border-box;font:14px/1.4 system-ui,sans-serif;');
    el.innerHTML =
      '<div style="display:flex;flex-direction:column;width:min(920px,96vw);max-height:92vh;background:#17181c;color:#e8e8ea;border:1px solid #2c2e36;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.6);overflow:hidden">' +
        '<div style="display:flex;align-items:center;gap:12px;padding:14px 18px;border-bottom:1px solid #2c2e36">' +
          '<strong style="font-size:15px">Предпросмотр SVG</strong>' +
          '<span id="vz-meta" style="color:#9aa0ad;font-size:12px"></span>' +
          '<span style="flex:1"></span>' +
          '<button id="vz-close" title="Закрыть" style="background:none;border:none;color:#9aa0ad;font-size:22px;line-height:1;cursor:pointer;padding:0 4px">×</button>' +
        '</div>' +
        '<div style="flex:1;min-height:180px;overflow:auto;padding:16px;display:flex;align-items:center;justify-content:center;background-color:#26272e;background-image:linear-gradient(45deg,#2f3038 25%,transparent 25%,transparent 75%,#2f3038 75%),linear-gradient(45deg,#2f3038 25%,transparent 25%,transparent 75%,#2f3038 75%);background-size:20px 20px;background-position:0 0,10px 10px">' +
          '<div id="vz-preview" style="display:flex;align-items:center;justify-content:center;width:100%"></div>' +
        '</div>' +
        '<div style="display:grid;gap:10px;padding:16px 18px;border-top:1px solid #2c2e36">' +
          '<label style="display:grid;grid-template-columns:150px 1fr 64px;align-items:center;gap:12px">' +
            '<span style="color:#c9ccd4">Слои</span>' +
            '<input id="vz-layers" type="range" min="1" max="1" step="1" value="1" style="width:100%;accent-color:#5cb85c">' +
            '<span id="vz-layers-val" style="text-align:right;color:#9aa0ad;font-variant-numeric:tabular-nums">1/1</span>' +
          '</label>' +
          '<label style="display:grid;grid-template-columns:150px 1fr 64px;align-items:center;gap:12px">' +
            '<span style="color:#c9ccd4">Отступ по краям</span>' +
            '<input id="vz-pad" type="range" min="0" max="20" step="0.5" value="2" style="width:100%;accent-color:#5cb85c">' +
            '<span id="vz-pad-val" style="text-align:right;color:#9aa0ad;font-variant-numeric:tabular-nums">2%</span>' +
          '</label>' +
          '<div id="vz-note" style="color:#7f8593;font-size:12px"></div>' +
          '<label style="display:flex;align-items:center;gap:10px;color:#c9ccd4;cursor:pointer;margin-top:2px">' +
            '<input id="vz-merge" type="checkbox" checked style="width:15px;height:15px;accent-color:#5cb85c;cursor:pointer">' +
            '<span>Склеивать тайлы / фрагменты (убирать сдвиг)</span>' +
          '</label>' +
        '</div>' +
        '<div style="display:flex;gap:10px;justify-content:flex-end;padding:14px 18px;border-top:1px solid #2c2e36;background:#141519">' +
          '<button id="vz-cancel" style="padding:10px 16px;border-radius:9px;border:1px solid #3a3d47;background:transparent;color:#c9ccd4;font:600 13px sans-serif;cursor:pointer">Отмена</button>' +
          '<button id="vz-download" style="padding:10px 18px;border-radius:9px;border:none;background:#5cb85c;color:#fff;font:600 13px sans-serif;cursor:pointer">⬇ Скачать SVG</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    el.querySelector('#vz-close').onclick = closePreview;
    el.querySelector('#vz-cancel').onclick = closePreview;
    el.querySelector('#vz-download').onclick = () => { if (ui.svg) download(ui.svg); };
    el.querySelector('#vz-layers').oninput = e => { ui.auto = false; ui.layers = +e.target.value; refreshPreview(); };
    el.querySelector('#vz-pad').oninput = e => { ui.pad = +e.target.value; refreshPreview(); };
    el.querySelector('#vz-merge').onchange = e => { ui.merge = e.target.checked; ui.auto = true; refreshPreview(); };
    el.addEventListener('mousedown', e => { if (e.target === el) closePreview(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && el.style.display !== 'none') closePreview(); });
    return el;
  }

  function refreshPreview() {
    const svg = buildSvg({ layers: ui.auto ? 0 : ui.layers, pad: ui.pad, merge: ui.merge });
    const host = modal.querySelector('#vz-preview');
    host.textContent = '';
    ui.svg = svg;
    if (!svg) {
      host.innerHTML = '<span style="color:#9aa0ad">Ничего не захвачено — сначала векторизуйте изображение</span>';
      modal.querySelector('#vz-meta').textContent = '';
      return;
    }
    svg.setAttribute('style', 'display:block;max-width:100%;max-height:56vh;background:#fff;border-radius:6px;box-shadow:0 2px 10px rgba(0,0,0,.4)');
    host.appendChild(svg);
    const info = window.__vzInfo;
    if (ui.auto) ui.layers = info.autoLayers;
    modal.querySelector('#vz-meta').textContent = info.paths + ' paths · слой ' + info.layers + '/' + info.groups +
      ' · ' + Math.round(info.viewBox[2]) + '×' + Math.round(info.viewBox[3]);
    const ls = modal.querySelector('#vz-layers');
    ls.max = String(Math.max(1, info.groups));
    ls.value = String(info.layers);
    ls.disabled = info.groups <= 1;
    modal.querySelector('#vz-layers-val').textContent = info.layers + '/' + info.groups;
    modal.querySelector('#vz-pad-val').textContent = ui.pad + '%';
    modal.querySelector('#vz-note').textContent = ui.merge && info.groups > 1
      ? 'Фрагменты склеены автоматически. Если элементы сместились — выключите «Склеивать тайлы». Обрезано по краям — добавьте отступ.'
      : 'Если чего-то не хватает — пролистайте/подвиньте картинку на сайте (он рисует только видимые части) и откройте превью снова.';
  }

  function openPreview() {
    if (!captured.length) { flash('⚠ 0 paths — vectorize first'); return; }
    if (!modal || !modal.isConnected) modal = buildModal();
    const probe = collect({ layers: ui.layers, merge: ui.merge });
    const max = probe ? probe.groups.length : 1;
    if (ui.layers > max) ui.layers = max;
    modal.style.display = 'flex';
    refreshPreview();
  }
  function closePreview() { if (modal) modal.style.display = 'none'; }

  // ---------- floating button ----------
  function mkBtn() {
    if (document.getElementById('vz-export-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'vz-export-btn';
    btn.textContent = '⬇ SVG (0)';
    btn.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:2147483646;padding:12px 18px;border-radius:10px;border:none;background:#5cb85c;color:#fff;font:600 14px/1 sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)';
    btn.onclick = openPreview;
    (document.body || document.documentElement).appendChild(btn);
    setInterval(() => {
      if (btn.dataset.flash) return;
      if (modal && modal.style.display === 'flex') return;
      const label = '⬇ SVG (' + captured.length + ')';
      if (btn.textContent !== label) btn.textContent = label;
    }, 500);
    window.__vzMarkers.push('button added');
  }
  if (document.body) mkBtn(); else document.addEventListener('DOMContentLoaded', mkBtn);

  window.__vzExport = openPreview;
  window.__vzDownload = () => { const s = buildSvg({ layers: ui.auto ? 0 : ui.layers, pad: ui.pad, merge: ui.merge }); if (s) download(s); };
  window.__vzClear = () => { captured.length = 0; captureIndex.clear(); };
  window.__vzMarkers.push('v8.1 done');
  console.log('[vz-export] installed', window.__vzMarkers);
} catch(e){ window.__vzError = e.message + '\\n' + e.stack; console.error('[vz-export] FAILED:', e); }
`;
  target.appendChild(s);
  s.remove();
  console.log('[vz-export userscript] injected');
})();
