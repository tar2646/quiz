/* =====================================================================
   منصة المهارات الرقمية — إضافات محرر بايثون
   1) بديل مكتبة tkinter داخل المتصفح (يرسم النوافذ في جهة المخرجات)
   2) ملفات افتراضية: open() للكتابة والقراءة مع تنزيل الملف الناتج
   3) وضع «بايثون الكامل» (Pyodide) — يفعّله مدير الموقع من لوحة المالك
   فكرة وتصميم وإعداد: الأستاذ طارق الشمري
   ===================================================================== */
(function(){
  "use strict";
  function E(t, c, x){ var e = document.createElement(t); if(c) e.className = c; if(x != null) e.appendChild(document.createTextNode(String(x))); return e; }
  function kids(e){ while(e && e.firstChild) e.removeChild(e.firstChild); }

  /* ================================================================
     1) الجسر بين بايثون (Skulpt) والصفحة: نوافذ tkinter
     ================================================================ */
  var T = {host:null, gen:0, W:{}, n:0, timers:[], err:null, onErr:null};
  function color(c){ if(c == null || c === "") return ""; c = String(c); return /^#[0-9a-f]{3,12}$/i.test(c) || /^[a-z]+\d*$/i.test(c) ? c.replace(/^(gray|grey)(\d+)$/i, function(m, a, d){ var v = Math.round(+d * 2.55); return "rgb(" + v + "," + v + "," + v + ")"; }) : ""; }
  function font(f){
    if(f == null || f === "") return null;
    var a = Object.prototype.toString.call(f) === "[object Array]" ? f.map(String) : String(f).split(/\s+/);
    var fam = a[0] || "Tahoma", sz = parseInt(a[1], 10) || 10, st = a.slice(2).join(" ");
    return (/italic/.test(st) ? "italic " : "") + (/bold/.test(st) ? "bold " : "") + Math.round(Math.abs(sz) * 1.33) + "px '" + fam + "', Tahoma, Arial, sans-serif";
  }
  function px(v, d){ var n = parseFloat(v); return isNaN(n) ? d : n; }
  function fire(w, ev, d){
    var h = w.h[ev]; if(!h || !h.length) return;
    var g = T.gen;
    h.forEach(function(fn){ if(g !== T.gen) return; T.call(fn, d || {}); });
  }
  T.call = function(fn, d){
    if(!window.Sk) return;
    try{
      Sk.misceval.callsimAsync(null, fn, Sk.ffi.remapToPy(d))["catch"](function(e){ if(T.onErr) T.onErr(e); });
    }catch(e){ if(T.onErr) T.onErr(e); }
  };
  T.reset = function(host){
    T.gen++; T.timers.forEach(function(t){ clearTimeout(t); }); T.timers = []; T.W = {}; T.n = 0;
    T.host = host || T.host; if(T.host){ kids(T.host); T.host.className = "py-tkhost"; }
  };
  function reg(el, kind, parent){ var id = "w" + (++T.n); var w = {id:id, el:el, kind:kind, parent:parent, h:{}, o:{}}; T.W[id] = w; el.setAttribute("data-tk", id); return w; }
  function W(id){ var w = T.W[id]; if(!w) throw new Error("tkinter: عنصر غير موجود"); return w; }
  function body(w){ return w.body || w.el; }

  var API = {};
  API.win = function(kind){
    if(!T.host) return "";
    T.host.className = "py-tkhost on";
    var el = E("div", "tkw"), bar = E("div", "tkw-bar"), tt = E("span", "tkw-t", "tk"), x = E("button", "tkw-x", "✕"), bd = E("div", "tkw-b");
    x.type = "button"; bar.appendChild(tt); bar.appendChild(x); el.appendChild(bar); el.appendChild(bd); T.host.appendChild(el);
    var w = reg(el, "win", null); w.body = bd; w.tt = tt; w.top = true;
    x.onclick = function(){ fire(w, "WM_DELETE_WINDOW", {}); if(!w.h.WM_DELETE_WINDOW) API.destroy(w.id); };
    return w.id;
  };
  API.title = function(id, t){ var w = W(id); if(t == null) return w.tt.textContent; w.tt.textContent = String(t); return null; };
  API.geometry = function(id, g){
    var w = W(id), m = String(g || "").match(/^(\d+)x(\d+)/);
    if(m){ w.body.style.width = m[1] + "px"; w.body.style.height = m[2] + "px"; }
    return null;
  };
  API.size = function(id){ var e = body(W(id)); return [e.offsetWidth, e.offsetHeight]; };

  var TAGS = {label:"div", button:"button", entry:"input", text:"textarea", canvas:"canvas", frame:"div", labelframe:"fieldset",
              checkbutton:"label", radiobutton:"label", scale:"input", listbox:"select", spinbox:"input", message:"div"};
  API.widget = function(pid, kind, o){
    var p = W(pid), el = E(TAGS[kind] || "div", "tk-" + kind), w = reg(el, kind, p);
    if(kind === "button") el.type = "button";
    if(kind === "entry" || kind === "spinbox"){ el.type = kind === "spinbox" ? "number" : "text"; el.addEventListener("input", function(){ fire(w, "<<Input>>", {value:el.value}); }); el.addEventListener("keydown", function(ev){ if(ev.key === "Enter") fire(w, "<Return>", {keysym:"Return", "char":"\r"}); }); }
    if(kind === "text"){ el.addEventListener("input", function(){ fire(w, "<<Input>>", {value:el.value}); }); }
    if(kind === "canvas"){ w.items = []; w.nid = 0; el.width = 380; el.height = 270; el.style.width = "380px"; el.style.height = "270px"; w.cw = 380; w.ch = 270; canvasEvents(w); }
    if(kind === "labelframe"){ w.lg = E("legend"); el.appendChild(w.lg); }
    if(kind === "checkbutton" || kind === "radiobutton"){
      var inp = E("input"); inp.type = kind === "checkbutton" ? "checkbox" : "radio"; w.inp = inp; w.sp = E("span");
      el.appendChild(inp); el.appendChild(w.sp);
      inp.addEventListener("change", function(){ fire(w, "<<Toggle>>", {value:inp.checked}); });
    }
    if(kind === "scale"){ el.type = "range"; el.addEventListener("input", function(){ fire(w, "<<Input>>", {value:+el.value}); }); }
    if(kind === "listbox"){ el.multiple = true; el.size = 6; el.addEventListener("change", function(){ fire(w, "<<ListboxSelect>>", {}); }); }
    if(kind === "button") el.addEventListener("click", function(){ fire(w, "<<Command>>", {}); });
    API.config(w.id, o || {});
    body(p).appendChild(el);
    el.style.display = "none";   /* يظهر بعد pack أو grid أو place */
    return w.id;
  };
  API.config = function(id, o){
    var w = W(id), el = w.el, k, v;
    for(k in o){ if(!o.hasOwnProperty(k)) continue; v = o[k]; w.o[k] = v;
      switch(k){
        case "text":
          if(w.kind === "labelframe") w.lg.textContent = String(v);
          else if(w.kind === "checkbutton" || w.kind === "radiobutton") w.sp.textContent = String(v);
          else if(w.kind !== "entry" && w.kind !== "canvas") el.textContent = String(v);
          break;
        case "bg": case "background": if(w.top) w.body.style.background = color(v); else el.style.background = color(v); if(w.kind === "canvas") drawCv(w); break;
        case "fg": case "foreground": el.style.color = color(v); break;
        case "font": var f = font(v); if(f) el.style.font = f; break;
        case "width":
          if(w.kind === "canvas"){ w.cw = px(v, 200); el.width = w.cw; el.style.width = w.cw + "px"; drawCv(w); }
          else if(w.kind === "frame" || w.kind === "labelframe") el.style.width = px(v, 0) + "px";
          else el.style.width = Math.max(1, px(v, 10)) * 0.62 + "em";
          break;
        case "height":
          if(w.kind === "canvas"){ w.ch = px(v, 150); el.height = w.ch; el.style.height = w.ch + "px"; drawCv(w); }
          else if(w.kind === "frame" || w.kind === "labelframe") el.style.height = px(v, 0) + "px";
          else if(w.kind === "text" || w.kind === "listbox") el.style.height = px(v, 4) * 1.5 + "em";
          else if(w.kind === "button" || w.kind === "label") el.style.minHeight = px(v, 1) * 1.4 + "em";
          break;
        case "padx": el.style.paddingLeft = el.style.paddingRight = px(v, 0) + "px"; break;
        case "pady": el.style.paddingTop = el.style.paddingBottom = px(v, 0) + "px"; break;
        case "relief": case "bd": case "borderwidth":
          if(k === "relief"){ el.style.borderStyle = ({flat:"none", sunken:"inset", raised:"outset", groove:"groove", ridge:"ridge", solid:"solid"})[v] || ""; }
          else el.style.borderWidth = px(v, 1) + "px";
          break;
        case "state": el.disabled = v === "disabled"; if(w.inp) w.inp.disabled = v === "disabled"; break;
        case "justify": el.style.textAlign = v === "left" ? "left" : v === "right" ? "right" : "center"; break;
        case "wraplength": el.style.maxWidth = px(v, 0) + "px"; el.style.whiteSpace = "normal"; break;
        case "show": if(w.kind === "entry") el.type = v ? "password" : "text"; break;
        case "from_": el.min = v; break;
        case "to": el.max = v; break;
        case "resolution": el.step = v; break;
        case "orient": if(w.kind === "scale" && v === "vertical"){ el.style.writingMode = "vertical-lr"; el.style.direction = "rtl"; } break;
        case "anchor": el.style.textAlign = /w/.test(v) ? "left" : /e/.test(v) ? "right" : "center"; break;
        case "cursor": el.style.cursor = v === "hand2" ? "pointer" : ""; break;
        case "activebackground": case "highlightthickness": case "selectmode": break;
      }
    }
    return null;
  };
  API.cget = function(id, k){ var w = W(id); return w.o[k] == null ? "" : w.o[k]; };
  API.setval = function(id, v){
    var w = W(id);
    if(w.kind === "entry" || w.kind === "text" || w.kind === "spinbox" || w.kind === "scale") w.el.value = v == null ? "" : String(v);
    else if(w.kind === "label" || w.kind === "button" || w.kind === "message") w.el.textContent = v == null ? "" : String(v);
    else if(w.inp) w.inp.checked = !!v;
    return null;
  };
  API.getval = function(id){ var w = W(id); return w.inp ? w.inp.checked : w.el.value; };
  API.place = function(id, mgr, o){
    var w = W(id), el = w.el, par = body(w.parent);
    el.style.display = w.kind === "label" || w.kind === "message" ? "block" : "";
    el.style.margin = (px(o.pady, 0) || 0) + "px " + (px(o.padx, 0) || 0) + "px";
    if(o.ipadx != null) el.style.paddingLeft = el.style.paddingRight = px(o.ipadx, 0) + "px";
    if(o.ipady != null) el.style.paddingTop = el.style.paddingBottom = px(o.ipady, 0) + "px";
    if(mgr === "pack"){
      var side = o.side || "top", horiz = side === "left" || side === "right";
      if(horiz && !par.getAttribute("data-row")){ par.setAttribute("data-row", "1"); par.style.display = "flex"; par.style.flexWrap = "wrap"; par.style.alignItems = "center"; }
      if(par.getAttribute("data-row")){ el.style.order = side === "right" ? 99 : side === "bottom" ? 100 : 0; if(side === "top" || side === "bottom") el.style.flexBasis = "100%"; }
      if(side === "right") el.style.marginLeft = "auto";
      var fill = o.fill || "none", exp = o.expand;
      if(fill === "x" || fill === "both"){ el.style.alignSelf = "stretch"; if(!horiz){ el.style.width = "auto"; el.style.display = "block"; el.style.boxSizing = "border-box"; } }
      if(exp && horiz) el.style.flex = "1";
      if(!horiz && fill !== "x" && fill !== "both" && !par.getAttribute("data-row")){ el.style.marginLeft = el.style.marginRight = "auto"; if(el.style.display !== "block") el.style.display = "table"; }
      if(o.anchor && !horiz){ if(/w/.test(o.anchor)){ el.style.marginLeft = (px(o.padx, 0) || 0) + "px"; el.style.marginRight = "auto"; } else if(/e/.test(o.anchor)){ el.style.marginRight = (px(o.padx, 0) || 0) + "px"; el.style.marginLeft = "auto"; } }
    } else if(mgr === "grid"){
      par.style.display = "grid"; par.style.alignItems = "center"; par.style.justifyItems = "start"; par.style.gap = "2px";
      el.style.gridRow = (px(o.row, 0) + 1) + (o.rowspan ? " / span " + o.rowspan : "");
      el.style.gridColumn = (px(o.column, 0) + 1) + (o.columnspan ? " / span " + o.columnspan : "");
      var st = String(o.sticky || "");
      if(/e/.test(st) && /w/.test(st)) el.style.justifySelf = "stretch"; else if(/e/.test(st)) el.style.justifySelf = "end"; else if(/w/.test(st)) el.style.justifySelf = "start"; else el.style.justifySelf = "center";
    } else if(mgr === "place"){
      par.style.position = "relative"; el.style.position = "absolute";
      if(o.x != null) el.style.left = px(o.x, 0) + "px"; if(o.y != null) el.style.top = px(o.y, 0) + "px";
      if(o.relx != null) el.style.left = px(o.relx, 0) * 100 + "%"; if(o.rely != null) el.style.top = px(o.rely, 0) * 100 + "%";
      if(o.anchor === "center"){ el.style.transform = "translate(-50%,-50%)"; }
      if(o.width != null) el.style.width = px(o.width, 0) + "px"; if(o.height != null) el.style.height = px(o.height, 0) + "px";
    }
    return null;
  };
  API.forget = function(id){ W(id).el.style.display = "none"; return null; };
  API.destroy = function(id){
    var w = T.W[id]; if(!w) return null;
    if(w.el.parentNode) w.el.parentNode.removeChild(w.el);
    Object.keys(T.W).forEach(function(k){ var x = T.W[k]; if(!document.body.contains(x.el)) delete T.W[k]; });
    if(T.host && !T.host.querySelector(".tkw")) T.host.className = "py-tkhost";
    return null;
  };
  API.after = function(ms, fn){
    var g = T.gen, t = setTimeout(function(){ if(g === T.gen) T.call(fn, {}); }, Math.max(0, +ms || 0));
    T.timers.push(t); return t;
  };
  API.after_cancel = function(t){ clearTimeout(t); return null; };
  API.alert = function(kind, title, msg){
    var t = (title ? title + "\n\n" : "") + (msg || "");
    if(kind === "info" || kind === "warning" || kind === "error"){ window.alert(t); return "ok"; }
    if(kind === "string") { var r = window.prompt(t, ""); return r == null ? null : r; }
    return window.confirm(t);
  };
  API.focus = function(id){ try{ W(id).el.focus(); }catch(e){} return null; };
  /* القوائم Listbox */
  API.lb_insert = function(id, idx, items){
    var el = W(id).el, at = idx === "end" ? el.options.length : Math.max(0, Math.min(el.options.length, +idx || 0));
    items.forEach(function(s, i){ var o = E("option", null, s); el.insertBefore(o, el.options[at + i] || null); });
    return null;
  };
  API.lb_get = function(id, a, b){ var el = W(id).el, n = el.options.length; a = a === "end" ? n - 1 : +a; b = b == null ? null : (b === "end" ? n - 1 : +b);
    if(b == null) return el.options[a] ? el.options[a].text : ""; var r = []; for(var i = a; i <= b && i < n; i++) r.push(el.options[i].text); return r; };
  API.lb_delete = function(id, a, b){ var el = W(id).el, n = el.options.length; a = a === "end" ? n - 1 : +a; b = b == null ? a : (b === "end" ? n - 1 : +b);
    for(var i = Math.min(b, n - 1); i >= a; i--) el.remove(i); return null; };
  API.lb_sel = function(id){ var el = W(id).el, r = []; for(var i = 0; i < el.options.length; i++) if(el.options[i].selected) r.push(i); return r; };
  API.lb_size = function(id){ return W(id).el.options.length; };

  /* ---- لوحة الرسم Canvas ---- */
  function canvasEvents(w){
    var el = w.el;
    function pt(e){ var r = el.getBoundingClientRect(); return {x:Math.round((e.clientX - r.left) * w.cw / r.width), y:Math.round((e.clientY - r.top) * w.ch / r.height)}; }
    var down = false;
    el.addEventListener("pointerdown", function(e){ down = true; var p = pt(e); p.num = e.button + 1; fire(w, "<Button-1>", p); hitItems(w, p, "<Button-1>"); });
    el.addEventListener("pointermove", function(e){ var p = pt(e); fire(w, "<Motion>", p); if(down) fire(w, "<B1-Motion>", p); });
    el.addEventListener("pointerup", function(e){ down = false; fire(w, "<ButtonRelease-1>", pt(e)); });
    el.addEventListener("dblclick", function(e){ fire(w, "<Double-Button-1>", pt(e)); });
    el.addEventListener("contextmenu", function(e){ e.preventDefault(); fire(w, "<Button-3>", pt(e)); });
    el.style.touchAction = "none";
  }
  function hitItems(w, p, ev){
    for(var i = w.items.length - 1; i >= 0; i--){ var it = w.items[i]; if(it.h && it.h[ev] && inside(it, p)){ it.h[ev].forEach(function(fn){ T.call(fn, p); }); break; } }
  }
  function bbox(it){
    var c = it.c, xs = [], ys = [];
    for(var i = 0; i + 1 < c.length; i += 2){ xs.push(c[i]); ys.push(c[i + 1]); }
    return [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)];
  }
  function inside(it, p){ var b = bbox(it), m = it.t === "text" ? 20 : 3; return p.x >= b[0] - m && p.x <= b[2] + m && p.y >= b[1] - m && p.y <= b[3] + m; }
  function drawCv(w){
    var g = w.el.getContext("2d"); if(!g) return;
    g.clearRect(0, 0, w.cw, w.ch);
    g.fillStyle = color(w.o.bg || w.o.background) || "#ffffff"; g.fillRect(0, 0, w.cw, w.ch);
    w.items.forEach(function(it){
      if(it.hidden) return;
      var o = it.o, c = it.c, fill = color(o.fill), out = o.outline == null ? "#000" : color(o.outline), lw = px(o.width, 1);
      g.lineWidth = lw; g.setLineDash(o.dash ? [].concat(o.dash).map(Number) : []);
      g.lineCap = o.capstyle === "round" ? "round" : "butt"; g.lineJoin = "round";
      if(it.t === "rectangle"){ if(fill){ g.fillStyle = fill; g.fillRect(c[0], c[1], c[2] - c[0], c[3] - c[1]); } if(out && lw){ g.strokeStyle = out; g.strokeRect(c[0], c[1], c[2] - c[0], c[3] - c[1]); } }
      else if(it.t === "oval" || it.t === "arc"){
        var cx = (c[0] + c[2]) / 2, cy = (c[1] + c[3]) / 2, rx = Math.abs(c[2] - c[0]) / 2, ry = Math.abs(c[3] - c[1]) / 2;
        g.beginPath();
        if(it.t === "arc"){ var s = -px(o.start, 0) * Math.PI / 180, e2 = s - px(o.extent, 90) * Math.PI / 180; if(o.style !== "arc") g.moveTo(cx, cy); g.ellipse(cx, cy, rx, ry, 0, s, e2, true); if(o.style !== "arc") g.closePath(); }
        else g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        if(fill && o.style !== "arc"){ g.fillStyle = fill; g.fill(); } if(out && lw){ g.strokeStyle = out; g.stroke(); }
      }
      else if(it.t === "line" || it.t === "polygon"){
        g.beginPath(); g.moveTo(c[0], c[1]); for(var i = 2; i + 1 < c.length; i += 2) g.lineTo(c[i], c[i + 1]);
        if(it.t === "polygon"){ g.closePath(); if(fill || o.fill == null){ g.fillStyle = fill || "#000"; g.fill(); } if(o.outline != null && out && lw){ g.strokeStyle = out; g.stroke(); } }
        else { g.strokeStyle = fill || "#000"; g.stroke();
          if(o.arrow && c.length >= 4){ var n = c.length; arrowHead(g, c[n - 4], c[n - 3], c[n - 2], c[n - 1], fill || "#000", lw); if(o.arrow === "both") arrowHead(g, c[2], c[3], c[0], c[1], fill || "#000", lw); } }
      }
      else if(it.t === "text"){
        g.fillStyle = fill || "#000"; g.font = font(o.font) || "16px Tahoma, Arial, sans-serif";
        var an = String(o.anchor || "center"); g.textAlign = /w/.test(an) ? "left" : /e/.test(an) ? "right" : "center";
        g.textBaseline = /^n/.test(an) ? "top" : /^s/.test(an) ? "bottom" : "middle"; g.direction = "inherit";
        String(o.text == null ? "" : o.text).split("\n").forEach(function(line, k){ g.fillText(line, c[0], c[1] + k * (parseInt(g.font, 10) || 16) * 1.25); });
      }
    });
  }
  function arrowHead(g, x1, y1, x2, y2, col, lw){
    var a = Math.atan2(y2 - y1, x2 - x1), L = 8 + lw * 2;
    g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - L * Math.cos(a - 0.4), y2 - L * Math.sin(a - 0.4)); g.lineTo(x2 - L * Math.cos(a + 0.4), y2 - L * Math.sin(a + 0.4)); g.closePath(); g.fillStyle = col; g.fill();
  }
  function findItems(w, tag){
    if(tag === "all") return w.items.slice();
    return w.items.filter(function(it){ return it.id === +tag || (it.tags && it.tags.indexOf(String(tag)) >= 0); });
  }
  API.cv_create = function(id, t, c, o){
    var w = W(id), it = {id:++w.nid, t:t, c:c.map(Number), o:o || {}, tags:[]};
    if(o && o.tags) it.tags = [].concat(o.tags).map(String);
    if(t === "image") return it.id;
    w.items.push(it); drawCv(w); return it.id;
  };
  API.cv_delete = function(id, tag){ var w = W(id), del = findItems(w, tag); w.items = w.items.filter(function(it){ return del.indexOf(it) < 0; }); drawCv(w); return null; };
  API.cv_coords = function(id, tag, c){ var w = W(id), its = findItems(w, tag); if(!its.length) return []; if(c && c.length){ its[0].c = c.map(Number); drawCv(w); } return its[0].c.slice(); };
  API.cv_move = function(id, tag, dx, dy){ var w = W(id); findItems(w, tag).forEach(function(it){ for(var i = 0; i + 1 < it.c.length; i += 2){ it.c[i] += +dx; it.c[i + 1] += +dy; } }); drawCv(w); return null; };
  API.cv_itemconfig = function(id, tag, o){ var w = W(id); findItems(w, tag).forEach(function(it){ for(var k in o) if(o.hasOwnProperty(k)){ if(k === "state") it.hidden = o[k] === "hidden"; it.o[k] = o[k]; } }); drawCv(w); return null; };
  API.cv_itemcget = function(id, tag, k){ var its = findItems(W(id), tag); return its.length && its[0].o[k] != null ? its[0].o[k] : ""; };
  API.cv_bbox = function(id, tag){ var its = findItems(W(id), tag); return its.length ? bbox(its[0]) : null; };
  API.cv_find = function(id, what, a, b, c2, d){
    var w = W(id);
    if(what === "all") return w.items.map(function(it){ return it.id; });
    if(what === "withtag") return findItems(w, a).map(function(it){ return it.id; });
    if(what === "overlapping") return w.items.filter(function(it){ var bb = bbox(it); return !(bb[2] < a || bb[0] > c2 || bb[3] < b || bb[1] > d); }).map(function(it){ return it.id; });
    if(what === "closest"){ var best = null, bd = 1e18; w.items.forEach(function(it){ var bb = bbox(it), cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, dd = (cx - a) * (cx - a) + (cy - b) * (cy - b); if(dd < bd){ bd = dd; best = it.id; } }); return best == null ? [] : [best]; }
    return [];
  };
  API.cv_raise = function(id, tag){ var w = W(id), its = findItems(w, tag); w.items = w.items.filter(function(it){ return its.indexOf(it) < 0; }).concat(its); drawCv(w); return null; };

  /* ربط الأحداث */
  var KEYS = {"<Key>":1, "<KeyPress>":1, "<KeyRelease>":1};
  T.bind = function(id, ev, fn, item){
    var w = W(id);
    ev = String(ev).replace(/^<ButtonPress-1>$/, "<Button-1>").replace(/^<Button>$/, "<Button-1>").replace(/^<1>$/, "<Button-1>").replace(/^<B1-Motion>$/, "<B1-Motion>");
    if(item != null){
      var its = findItems(w, item); its.forEach(function(it){ (it.h || (it.h = {}))[ev] = (it.h && it.h[ev] || []).concat([fn]); }); return;
    }
    (w.h[ev] || (w.h[ev] = [])).push(fn);
    var el = w.top ? w.el : w.el;
    if(w.kind === "canvas" && /Button|Motion|Release/.test(ev)) return;
    if(!w["_b" + ev]){
      w["_b" + ev] = 1;
      if(w.kind === "entry" && ev === "<Return>") return;
      if(KEYS[ev] || /^<(Key-|KeyPress-)?[A-Za-z0-9_]+>$/.test(ev) && !/Button|Motion|Enter|Leave|Configure|Double|FocusIn|FocusOut/.test(ev)){
        var tgt = w.top ? document : el, want = ev.replace(/^<(Key-|KeyPress-)?|>$/g, "");
        tgt.addEventListener(ev === "<KeyRelease>" ? "keyup" : "keydown", function(e){
          if(w.top && !document.body.contains(w.el)) return;
          var ks = e.key === " " ? "space" : e.key.length === 1 ? e.key : e.key.replace(/^Arrow/, "");
          if(w.top && /^(INPUT|TEXTAREA)$/.test((e.target || {}).tagName) && !/^(Up|Down|Left|Right|Return|Escape)$/.test(ks)) return;
          if(!KEYS[ev] && want !== ks && !(want === "Return" && ks === "Enter") && !(want.length === 1 && ks.toLowerCase() === want)) return;
          if(w.top && /^(Up|Down|Left|Right|space)$/.test(ks)) e.preventDefault();
          fire(w, ev, {keysym:ks === "Enter" ? "Return" : ks, "char":e.key.length === 1 ? e.key : ""});
        });
      } else {
        var map = {"<Button-1>":"click", "<Double-Button-1>":"dblclick", "<Enter>":"mouseenter", "<Leave>":"mouseleave", "<Motion>":"mousemove", "<Return>":"keydown", "<FocusIn>":"focus", "<FocusOut>":"blur"};
        var dom = map[ev]; if(!dom || ev === "<Return>") return;
        (w.top ? w.body : el).addEventListener(dom, function(e){ var r = el.getBoundingClientRect(); fire(w, ev, {x:Math.round(e.clientX - r.left), y:Math.round(e.clientY - r.top)}); });
      }
    }
  };
  T.api = function(name, args){ if(!API[name]) throw new Error("tkinter: " + name); return API[name].apply(null, args); };

  /* ---- وحدة بايثون الأصلية _tkjs ---- */
  var TKJS = "var $builtinmodule=function(n){var J=Sk.ffi.remapToJs,P=Sk.ffi.remapToPy,T=window.QZPYX.tk,N=Sk.builtin.none.none$,m={__name__:new Sk.builtin.str('_tkjs')};" +
    "Sk.abstr.setUpModuleMethods('_tkjs',m,{" +
    "api:{$meth:function(a,b){var r=T.api(J(a),J(b));return r==null?N:P(r);},$flags:{MinArgs:2,MaxArgs:2}}," +
    "on:{$meth:function(a,b,f,i){T.bind(J(a),J(b),f,i===undefined||i===N?null:J(i));return N;},$flags:{MinArgs:3,MaxArgs:4}}," +
    "later:{$meth:function(ms,f){return P(T.api('after',[J(ms),f]));},$flags:{MinArgs:2,MaxArgs:2}}" +
    "});return m;};";

  /* ---- مكتبة tkinter بلغة بايثون (فوق الجسر) ---- */
  var TK_PY = [
"import _tkjs as _J",
"END='end'; INSERT='insert'; ANCHOR='anchor'; LEFT='left'; RIGHT='right'; TOP='top'; BOTTOM='bottom'",
"BOTH='both'; X='x'; Y='y'; NONE='none'; YES=True; NO=False; TRUE=True; FALSE=False",
"N='n'; S='s'; E='e'; W='w'; NE='ne'; NW='nw'; SE='se'; SW='sw'; NS='ns'; EW='ew'; NSEW='nsew'; CENTER='center'",
"NORMAL='normal'; DISABLED='disabled'; ACTIVE='active'; HIDDEN='hidden'; HORIZONTAL='horizontal'; VERTICAL='vertical'",
"RAISED='raised'; SUNKEN='sunken'; FLAT='flat'; GROOVE='groove'; RIDGE='ridge'; SOLID='solid'; ALL='all'",
"SINGLE='single'; BROWSE='browse'; MULTIPLE='multiple'; EXTENDED='extended'; WORD='word'; CHAR='char'",
"ROUND='round'; BUTT='butt'; PIESLICE='pieslice'; CHORD='chord'; ARC='arc'; FIRST='first'; LAST='last'",
"class TclError(Exception):",
"    pass",
"_root = [None]",
"def _default_root():",
"    if _root[0] is None:",
"        Tk()",
"    return _root[0]",
"def _clean(v):",
"    if isinstance(v, (int, float, str, bool)) or v is None:",
"        return v",
"    if isinstance(v, (tuple, list)):",
"        return [_clean(x) for x in v]",
"    return str(v)",
"def _opts(kw):",
"    o = {}",
"    for k in kw:",
"        if k in ('command', 'textvariable', 'variable', 'image', 'onvalue', 'offvalue', 'value', 'listvariable'):",
"            continue",
"        o[k] = _clean(kw[k])",
"    return o",
"class Event:",
"    def __init__(self, d, w=None):",
"        self.x = d.get('x', 0); self.y = d.get('y', 0)",
"        self.x_root = self.x; self.y_root = self.y",
"        self.char = d.get('char', ''); self.keysym = d.get('keysym', ''); self.keycode = 0",
"        self.num = d.get('num', 1); self.delta = 0; self.widget = w",
"class Variable:",
"    _default = ''",
"    def __init__(self, master=None, value=None, name=None):",
"        self._v = self._default if value is None else value",
"        self._ws = []; self._tr = []",
"    def get(self):",
"        return self._v",
"    def set(self, v):",
"        self._v = v",
"        for w in self._ws:",
"            w._var_changed()",
"        for cb in self._tr:",
"            cb()",
"    def trace_add(self, mode, cb):",
"        self._tr.append(lambda: cb('', '', 'write'))",
"    def trace(self, mode, cb):",
"        self._tr.append(lambda: cb('', '', 'w'))",
"class StringVar(Variable):",
"    _default = ''",
"    def get(self):",
"        return '' if self._v is None else str(self._v)",
"class IntVar(Variable):",
"    _default = 0",
"    def get(self):",
"        try:",
"            return int(float(self._v))",
"        except:",
"            raise TclError('expected integer but got \"' + str(self._v) + '\"')",
"class DoubleVar(Variable):",
"    _default = 0.0",
"    def get(self):",
"        return float(self._v)",
"class BooleanVar(Variable):",
"    _default = False",
"    def get(self):",
"        return bool(self._v) and self._v not in ('0', 'false', 'False')",
"class Misc:",
"    def _init(self, master, kind, kw):",
"        self.master = master if master is not None else _default_root()",
"        self.children = {}",
"        self._kind = kind",
"        self._var = kw.get('textvariable', kw.get('variable', None))",
"        self._cmd = None; self._value = kw.get('value', None)",
"        self._on = kw.get('onvalue', 1); self._off = kw.get('offvalue', 0)",
"        self._id = _J.api('widget', [self.master._id, kind, _opts(kw)])",
"        if 'command' in kw and kw['command'] is not None:",
"            self._setcmd(kw['command'])",
"        if self._var is not None:",
"            self._var._ws.append(self)",
"            self._var_changed()",
"            if kind in ('entry', 'text', 'spinbox'):",
"                _J.on(self._id, '<<Input>>', self._typed)",
"        if kind in ('checkbutton', 'radiobutton'):",
"            _J.on(self._id, '<<Toggle>>', self._toggled)",
"        if kind == 'scale':",
"            _J.on(self._id, '<<Input>>', self._slid)",
"    def _typed(self, d):",
"        v = self._var; v._v = d.get('value', '')",
"        for cb in v._tr:",
"            cb()",
"    def _toggled(self, d):",
"        if self._kind == 'radiobutton':",
"            if self._var is not None:",
"                self._var.set(self._value)",
"        elif self._var is not None:",
"            self._var.set(self._on if d.get('value') else self._off)",
"        if self._cmd is not None:",
"            self._cmd()",
"    def _slid(self, d):",
"        v = d.get('value', 0)",
"        if self._var is not None:",
"            self._var._v = v",
"        if self._cmd is not None:",
"            self._cmd(v)",
"    def _var_changed(self):",
"        v = self._var.get()",
"        if self._kind == 'radiobutton':",
"            _J.api('setval', [self._id, v == self._value])",
"        elif self._kind == 'checkbutton':",
"            _J.api('setval', [self._id, v == self._on or v is True])",
"        else:",
"            _J.api('setval', [self._id, v])",
"    def _setcmd(self, f):",
"        self._cmd = f",
"        if self._kind == 'button':",
"            _J.on(self._id, '<<Command>>', lambda d: f())",
"    def pack(self, **kw):",
"        _J.api('place', [self._id, 'pack', _opts(kw)])",
"    def grid(self, **kw):",
"        _J.api('place', [self._id, 'grid', _opts(kw)])",
"    def place(self, **kw):",
"        _J.api('place', [self._id, 'place', _opts(kw)])",
"    def pack_forget(self):",
"        _J.api('forget', [self._id])",
"    grid_forget = pack_forget",
"    place_forget = pack_forget",
"    def pack_configure(self, **kw):",
"        self.pack(**kw)",
"    def grid_configure(self, **kw):",
"        self.grid(**kw)",
"    def columnconfigure(self, *a, **kw):",
"        pass",
"    def rowconfigure(self, *a, **kw):",
"        pass",
"    grid_columnconfigure = columnconfigure",
"    grid_rowconfigure = rowconfigure",
"    def configure(self, **kw):",
"        if 'command' in kw:",
"            self._setcmd(kw['command'])",
"        if 'textvariable' in kw and kw['textvariable'] is not None:",
"            self._var = kw['textvariable']; self._var._ws.append(self); self._var_changed()",
"        _J.api('config', [self._id, _opts(kw)])",
"    config = configure",
"    def cget(self, k):",
"        return _J.api('cget', [self._id, k])",
"    def __getitem__(self, k):",
"        return self.cget(k)",
"    def __setitem__(self, k, v):",
"        d = {}; d[k] = v; self.configure(**d)",
"    def bind(self, seq, func=None, add=None):",
"        w = self",
"        _J.on(self._id, seq, lambda d: func(Event(d, w)))",
"    def bind_all(self, seq, func=None, add=None):",
"        _default_root().bind(seq, func)",
"    def unbind(self, seq, funcid=None):",
"        pass",
"    def after(self, ms, func=None, *args):",
"        if func is None:",
"            return None",
"        return _J.later(ms, lambda d: func(*args))",
"    def after_cancel(self, t):",
"        _J.api('after_cancel', [t])",
"    def after_idle(self, func, *args):",
"        return self.after(0, func, *args)",
"    def destroy(self):",
"        _J.api('destroy', [self._id])",
"    def focus(self):",
"        _J.api('focus', [self._id])",
"    focus_set = focus",
"    focus_force = focus",
"    def update(self):",
"        pass",
"    def update_idletasks(self):",
"        pass",
"    def mainloop(self, n=0):",
"        pass",
"    def quit(self):",
"        pass",
"    def winfo_width(self):",
"        return _J.api('size', [self._id])[0]",
"    def winfo_height(self):",
"        return _J.api('size', [self._id])[1]",
"    def winfo_reqwidth(self):",
"        return self.winfo_width()",
"    def winfo_reqheight(self):",
"        return self.winfo_height()",
"    def winfo_screenwidth(self):",
"        return 1280",
"    def winfo_screenheight(self):",
"        return 720",
"    def winfo_exists(self):",
"        return 1",
"    def option_add(self, *a, **kw):",
"        pass",
"class Tk(Misc):",
"    def __init__(self, screenName=None, baseName=None, className='Tk', useTk=1):",
"        self._id = _J.api('win', ['tk']); self._kind = 'win'; self.master = None; self.children = {}; self._cmd = None; self._var = None",
"        if _root[0] is None:",
"            _root[0] = self",
"    def title(self, t=None):",
"        return _J.api('title', [self._id, t])",
"    wm_title = title",
"    def geometry(self, g=None):",
"        if g is not None:",
"            _J.api('geometry', [self._id, str(g)])",
"    wm_geometry = geometry",
"    def resizable(self, *a, **kw):",
"        pass",
"    def minsize(self, *a, **kw):",
"        pass",
"    def maxsize(self, *a, **kw):",
"        pass",
"    def iconbitmap(self, *a, **kw):",
"        pass",
"    def iconphoto(self, *a, **kw):",
"        pass",
"    def attributes(self, *a, **kw):",
"        pass",
"    def overrideredirect(self, *a, **kw):",
"        pass",
"    def protocol(self, name, func=None):",
"        if func is not None:",
"            _J.on(self._id, name, lambda d: func())",
"    wm_protocol = protocol",
"    def configure(self, **kw):",
"        _J.api('config', [self._id, _opts(kw)])",
"    config = configure",
"class Toplevel(Tk):",
"    def __init__(self, master=None, **kw):",
"        Tk.__init__(self)",
"        if kw:",
"            self.configure(**kw)",
"def _mk(kind):",
"    class _W(Misc):",
"        def __init__(self, master=None, cnf=None, **kw):",
"            if cnf:",
"                for k in cnf:",
"                    kw[k] = cnf[k]",
"            self._init(master, kind, kw)",
"    return _W",
"class Frame(_mk('frame')):",
"    pass",
"class LabelFrame(_mk('labelframe')):",
"    pass",
"class Label(_mk('label')):",
"    pass",
"class Message(_mk('message')):",
"    pass",
"class Button(_mk('button')):",
"    def invoke(self):",
"        if self._cmd is not None:",
"            return self._cmd()",
"class Checkbutton(_mk('checkbutton')):",
"    def select(self):",
"        if self._var is not None: self._var.set(self._on)",
"    def deselect(self):",
"        if self._var is not None: self._var.set(self._off)",
"class Radiobutton(_mk('radiobutton')):",
"    def select(self):",
"        if self._var is not None: self._var.set(self._value)",
"class _TextLike(Misc):",
"    def get(self, a=None, b=None):",
"        v = _J.api('getval', [self._id])",
"        if self._kind == 'text' and v.endswith('\\n') == False:",
"            v = v + '\\n'",
"        return v",
"    def _set(self, s):",
"        _J.api('setval', [self._id, s])",
"        if self._var is not None:",
"            self._var._v = s",
"    def _pos(self, i, s):",
"        if i in ('end', 'insert'):",
"            return len(s)",
"        if isinstance(i, str) and '.' in i:",
"            ln, col = i.split('.')",
"            lines = s.split('\\n')",
"            ln = int(ln) - 1",
"            p = sum([len(x) + 1 for x in lines[:ln]])",
"            return min(len(s), p + (len(lines[ln]) if col == 'end' and ln < len(lines) else int(col) if col.isdigit() else 0))",
"        return min(len(s), int(i))",
"    def insert(self, i, text, *tags):",
"        s = _J.api('getval', [self._id]); p = self._pos(i, s)",
"        self._set(s[:p] + str(text) + s[p:])",
"    def delete(self, a, b=None):",
"        s = _J.api('getval', [self._id]); p = self._pos(a, s)",
"        q = p + 1 if b is None else self._pos(b, s)",
"        self._set(s[:p] + s[q:])",
"class Entry(_TextLike):",
"    def __init__(self, master=None, cnf=None, **kw):",
"        self._init(master, 'entry', kw)",
"    def get(self):",
"        return _J.api('getval', [self._id])",
"class Spinbox(_TextLike):",
"    def __init__(self, master=None, cnf=None, **kw):",
"        self._init(master, 'spinbox', kw)",
"    def get(self):",
"        return _J.api('getval', [self._id])",
"class Text(_TextLike):",
"    def __init__(self, master=None, cnf=None, **kw):",
"        self._init(master, 'text', kw)",
"    def see(self, i):",
"        pass",
"    def tag_configure(self, *a, **kw):",
"        pass",
"    tag_config = tag_configure",
"    def tag_add(self, *a, **kw):",
"        pass",
"class Scale(_mk('scale')):",
"    def get(self):",
"        v = _J.api('getval', [self._id])",
"        f = float(v)",
"        return int(f) if f == int(f) else f",
"    def set(self, v):",
"        _J.api('setval', [self._id, v])",
"class Listbox(_mk('listbox')):",
"    def insert(self, i, *items):",
"        _J.api('lb_insert', [self._id, i, [str(x) for x in items]])",
"    def get(self, a, b=None):",
"        r = _J.api('lb_get', [self._id, a, b])",
"        return tuple(r) if isinstance(r, list) else r",
"    def delete(self, a, b=None):",
"        _J.api('lb_delete', [self._id, a, b])",
"    def curselection(self):",
"        return tuple(_J.api('lb_sel', [self._id]))",
"    def size(self):",
"        return _J.api('lb_size', [self._id])",
"    def see(self, i):",
"        pass",
"    def selection_clear(self, *a):",
"        pass",
"def _flat(a):",
"    r = []",
"    for x in a:",
"        if isinstance(x, (list, tuple)):",
"            r.extend(_flat(x))",
"        else:",
"            r.append(x)",
"    return r",
"class Canvas(_mk('canvas')):",
"    def _cr(self, t, a, kw):",
"        return _J.api('cv_create', [self._id, t, _flat(a), _opts(kw)])",
"    def create_rectangle(self, *a, **kw):",
"        return self._cr('rectangle', a, kw)",
"    def create_oval(self, *a, **kw):",
"        return self._cr('oval', a, kw)",
"    def create_line(self, *a, **kw):",
"        return self._cr('line', a, kw)",
"    def create_polygon(self, *a, **kw):",
"        return self._cr('polygon', a, kw)",
"    def create_arc(self, *a, **kw):",
"        return self._cr('arc', a, kw)",
"    def create_text(self, *a, **kw):",
"        return self._cr('text', a, kw)",
"    def create_image(self, *a, **kw):",
"        return self._cr('image', a, kw)",
"    def create_window(self, *a, **kw):",
"        w = kw.get('window', None); a = _flat(a)",
"        if w is not None:",
"            w.place(x=a[0], y=a[1])",
"        return 0",
"    def delete(self, *tags):",
"        for t in tags:",
"            _J.api('cv_delete', [self._id, t])",
"    def coords(self, tag, *c):",
"        return _J.api('cv_coords', [self._id, tag, _flat(c)])",
"    def move(self, tag, dx, dy):",
"        _J.api('cv_move', [self._id, tag, dx, dy])",
"    def moveto(self, tag, x=0, y=0):",
"        b = self.bbox(tag)",
"        if b: self.move(tag, x - b[0], y - b[1])",
"    def itemconfigure(self, tag, **kw):",
"        _J.api('cv_itemconfig', [self._id, tag, _opts(kw)])",
"    itemconfig = itemconfigure",
"    def itemcget(self, tag, k):",
"        return _J.api('cv_itemcget', [self._id, tag, k])",
"    def bbox(self, tag='all'):",
"        r = _J.api('cv_bbox', [self._id, tag])",
"        return tuple(r) if r else None",
"    def find_all(self):",
"        return tuple(_J.api('cv_find', [self._id, 'all']))",
"    def find_withtag(self, t):",
"        return tuple(_J.api('cv_find', [self._id, 'withtag', t]))",
"    def find_overlapping(self, a, b, c, d):",
"        return tuple(_J.api('cv_find', [self._id, 'overlapping', a, b, c, d]))",
"    def find_closest(self, x, y, *a):",
"        return tuple(_J.api('cv_find', [self._id, 'closest', x, y]))",
"    def tag_bind(self, tag, seq, func=None, add=None):",
"        w = self",
"        _J.on(self._id, seq, lambda d: func(Event(d, w)), tag)",
"    def tag_raise(self, tag, *a):",
"        _J.api('cv_raise', [self._id, tag])",
"    lift = tag_raise",
"    def gettags(self, tag):",
"        return ()",
"class PhotoImage:",
"    def __init__(self, *a, **kw):",
"        self._w = 0; self._h = 0",
"    def width(self):",
"        return self._w",
"    def height(self):",
"        return self._h",
"    def subsample(self, *a):",
"        return self",
"    def zoom(self, *a):",
"        return self",
"OptionMenu = None",
"def mainloop(n=0):",
"    pass"
  ].join("\n");
  var MB_PY = [
"import _tkjs as _J",
"def showinfo(title=None, message=None, **kw):",
"    return _J.api('alert', ['info', title or '', message or ''])",
"def showwarning(title=None, message=None, **kw):",
"    return _J.api('alert', ['warning', title or '', message or ''])",
"def showerror(title=None, message=None, **kw):",
"    return _J.api('alert', ['error', title or '', message or ''])",
"def askyesno(title=None, message=None, **kw):",
"    return bool(_J.api('alert', ['ask', title or '', message or '']))",
"askokcancel = askyesno",
"askretrycancel = askyesno",
"def askquestion(title=None, message=None, **kw):",
"    return 'yes' if askyesno(title, message) else 'no'",
"def askyesnocancel(title=None, message=None, **kw):",
"    return askyesno(title, message)"
  ].join("\n");
  var SD_PY = [
"import _tkjs as _J",
"def askstring(title, prompt, **kw):",
"    return _J.api('alert', ['string', title or '', prompt or ''])",
"def askinteger(title, prompt, **kw):",
"    r = askstring(title, prompt)",
"    try:",
"        return int(r)",
"    except:",
"        return None",
"def askfloat(title, prompt, **kw):",
"    r = askstring(title, prompt)",
"    try:",
"        return float(r)",
"    except:",
"        return None"
  ].join("\n");
  var TTK_PY = "from tkinter import *\nfrom tkinter import Frame, Label, Button, Entry, Checkbutton, Radiobutton, Scale, Spinbox, LabelFrame\nclass Combobox(Entry):\n    def __init__(self, master=None, **kw):\n        kw.pop('values', None); kw.pop('state', None)\n        Entry.__init__(self, master, **kw)\n    def current(self, i=None):\n        return 0\nclass Style:\n    def __init__(self, *a, **kw):\n        pass\n    def configure(self, *a, **kw):\n        pass\n    def theme_use(self, *a):\n        return 'default'\nclass Separator(Frame):\n    pass\nclass Progressbar(Frame):\n    pass\n";

  function install(Sk){
    var F = Sk.builtinFiles.files;
    F["src/lib/_tkjs.js"] = TKJS;
    F["src/lib/tkinter/__init__.py"] = TK_PY;
    F["src/lib/tkinter/messagebox.py"] = MB_PY;
    F["src/lib/tkinter/simpledialog.py"] = SD_PY;
    F["src/lib/tkinter/ttk.py"] = TTK_PY;
    F["src/lib/tkinter/constants.py"] = "from tkinter import *\n";
    F["src/lib/tkMessageBox.py"] = MB_PY;
  }

  /* ================================================================
     2) الملفات الافتراضية: open() تكتب وتقرأ في ذاكرة المحرر
     ================================================================ */
  var FS = {files:{}, box:null, list:null};
  try{ FS.files = JSON.parse(localStorage.getItem("qz_py_fs") || "{}") || {}; }catch(e){ FS.files = {}; }
  function fsSave(){ try{ localStorage.setItem("qz_py_fs", JSON.stringify(FS.files)); }catch(e){} }
  function fsMirror(){
    /* Skulpt يقرأ الملفات من عناصر الصفحة بنفس الاسم، فنضع نسخة مخفية لكل ملف */
    var holder = document.getElementById("pyFS");
    if(!holder){ holder = E("div"); holder.id = "pyFS"; holder.style.display = "none"; document.body.appendChild(holder); }
    kids(holder);
    Object.keys(FS.files).forEach(function(n){ var t = E("textarea"); t.id = n; t.value = FS.files[n]; holder.appendChild(t); });
  }
  function fsDraw(){
    if(!FS.list) return; kids(FS.list);
    var names = Object.keys(FS.files);
    FS.box.style.display = names.length ? "" : "none";
    names.forEach(function(n){
      var r = E("div", "pyfs-it");
      r.appendChild(E("span", "pyfs-n", "📄 " + n + " (" + FS.files[n].length + " حرف)"));
      var dl = E("button", "st-btn", "⬇ تنزيل"); dl.type = "button";
      dl.onclick = function(){ var a = E("a"); a.href = URL.createObjectURL(new Blob([FS.files[n]], {type:"text/plain;charset=utf-8"})); a.download = n; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
      var sh = E("button", "st-btn", "👁 عرض"); sh.type = "button";
      sh.onclick = function(){ window.alert(n + "\n\n" + FS.files[n].slice(0, 3000)); };
      var del = E("button", "st-btn", "🗑"); del.type = "button"; del.title = "حذف الملف";
      del.onclick = function(){ delete FS.files[n]; fsSave(); fsMirror(); fsDraw(); };
      r.appendChild(sh); r.appendChild(dl); r.appendChild(del); FS.list.appendChild(r);
    });
  }
  function fsUI(out){
    if(FS.box && out.contains(FS.box)) return;
    FS.box = E("div", "pyfs"); var h = E("div", "pyfs-h", "📁 ملفات البرنامج (تُحفظ في جهازك)");
    FS.list = E("div"); FS.box.appendChild(h); FS.box.appendChild(FS.list); out.appendChild(FS.box); fsDraw();
  }
  function fsConfig(cfg){
    fsMirror();
    cfg.nonreadopen = true;
    cfg.fileopen = function(f){ var m = String(Sk.ffi.remapToJs(f.mode) || "r"); if(/w/.test(m)){ FS.files[f.name] = ""; f.data$ = ""; } else if(/a/.test(m)){ if(FS.files[f.name] == null) FS.files[f.name] = ""; } };
    cfg.filewrite = function(f, s){ var t = String(Sk.ffi.remapToJs(s)); FS.files[f.name] = (FS.files[f.name] || "") + t; fsSave(); fsMirror(); fsDraw(); };
  }

  /* ================================================================
     3) وضع «بايثون الكامل» Pyodide
     ================================================================ */
  var PYO_VER = "0.27.7", PYO_URL = "https://cdn.jsdelivr.net/pyodide/v" + PYO_VER + "/full/";
  var PYO = {p:null, ready:false};
  function loadPyodideRT(status){
    if(PYO.p) return PYO.p;
    PYO.p = new Promise(function(res, rej){
      if(window.loadPyodide) return res();
      var s = document.createElement("script"); s.src = PYO_URL + "pyodide.js"; s.onload = function(){ res(); }; s.onerror = function(){ rej(new Error("net")); };
      document.head.appendChild(s);
    }).then(function(){ if(status) status("جارٍ تشغيل بايثون الكامل (أول مرة فقط قد يستغرق دقيقة)…"); return window.loadPyodide({indexURL:PYO_URL}); })
      .then(function(py){ PYO.py = py; PYO.ready = true; return py; });
    PYO.p["catch"](function(){ PYO.p = null; });
    return PYO.p;
  }
  /* المكتبات الشائعة: تُحمّل تلقائياً عند استيرادها */
  var PKG = {openpyxl:"openpyxl", pandas:"pandas", numpy:"numpy", matplotlib:"matplotlib", PIL:"pillow", sympy:"sympy", xlsxwriter:"xlsxwriter", docx:"python-docx"};
  function runPyodide(code, o){
    /* o: {out(text, cls), status(text), input(prompt)->string, plot(el)} */
    return loadPyodideRT(o.status).then(function(py){
      py.setStdout({batched:function(s){ o.out(s + "\n"); }});
      py.setStderr({batched:function(s){ o.out(s + "\n", "er"); }});
      py.setStdin({stdin:function(){ var r = o.input(); return r == null ? "" : r; }});
      var need = [];
      (code.match(/^\s*(?:import|from)\s+([A-Za-z_][\w]*)/gm) || []).forEach(function(l){ var m = l.match(/(?:import|from)\s+([A-Za-z_]\w*)/); var p = m && PKG[m[1]]; if(p && need.indexOf(p) < 0) need.push(p); });
      if(/^\s*(import|from)\s+pygame/m.test(code)) return Promise.reject(new Error("pygame"));
      if(/^\s*(import|from)\s+(tkinter|turtle)/m.test(code)) o.out("ℹ️ tkinter والسلحفاة تعمل في الوضع العادي للمحرر، أطفئ «بايثون الكامل» لتشغيلها.\n", "hn");
      var pre = need.length ? (o.status("جارٍ تحميل المكتبات: " + need.join("، ") + " …"), py.loadPackage("micropip").then(function(){
        var mp = py.pyimport("micropip"); return mp.install(need);
      })) : Promise.resolve();
      return pre.then(function(){
        if(need.indexOf("matplotlib") >= 0) py.runPython("import matplotlib\nmatplotlib.use('agg')");
        /* ملفات المحرر متاحة لبايثون الكامل أيضاً */
        Object.keys(FS.files).forEach(function(n){ try{ py.FS.writeFile(n, FS.files[n]); }catch(e){} });
        o.status("");
        return py.runPythonAsync(code);
      }).then(function(){
        if(need.indexOf("matplotlib") >= 0){
          try{
            var b64 = py.runPython("import io, base64\nimport matplotlib.pyplot as _p\n_b=io.BytesIO()\n(_p.savefig(_b, format='png', dpi=90), base64.b64encode(_b.getvalue()).decode())[1] if _p.get_fignums() else ''");
            if(b64){ var im = E("img"); im.src = "data:image/png;base64," + b64; im.style.maxWidth = "100%"; o.plot(im); py.runPython("import matplotlib.pyplot as _p\n_p.close('all')"); }
          }catch(e){}
        }
        /* الملفات التي أنشأها البرنامج تظهر للتنزيل */
        try{
          py.FS.readdir(".").forEach(function(n){
            if(n === "." || n === ".." || /^(tmp|home|dev|proc|lib|usr)$/.test(n)) return;
            var st = py.FS.stat(n); if(py.FS.isFile(st.mode) && st.size < 2000000){
              var data = py.FS.readFile(n, {encoding:/\.(txt|csv|py|json|md|html)$/i.test(n) ? "utf8" : "binary"});
              if(typeof data === "string"){ FS.files[n] = data; } else { FS.bin = FS.bin || {}; FS.bin[n] = data; }
            }
          });
          fsSave(); fsMirror(); fsDraw(); binDraw();
        }catch(e){}
      });
    });
  }
  function binDraw(){
    if(!FS.list || !FS.bin) return;
    Object.keys(FS.bin).forEach(function(n){
      var r = E("div", "pyfs-it"); r.appendChild(E("span", "pyfs-n", "📦 " + n));
      var dl = E("button", "st-btn", "⬇ تنزيل"); dl.type = "button";
      dl.onclick = function(){ var a = E("a"); a.href = URL.createObjectURL(new Blob([FS.bin[n]])); a.download = n; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
      r.appendChild(dl); FS.list.appendChild(r);
    });
    FS.box.style.display = "";
  }

  window.QZPYX = {
    tk:T, install:install,
    prepare:function(Sk, cfg, ui, onErr){ install(Sk); fsConfig(cfg); fsUI(ui.out); T.onErr = onErr; T.reset(ui.tk); },
    stop:function(){ T.gen++; T.timers.forEach(function(t){ clearTimeout(t); }); T.timers = []; },
    fixCode:function(code){
      /* Skulpt لا يقبل encoding في open() — يُحذف دون تغيير أرقام الأسطر */
      return code.replace(/(open\([^)\n]*?),\s*encoding\s*=\s*["'][^"']*["']/g, "$1").replace(/(open\([^)\n]*?),\s*newline\s*=\s*["'][^"']*["']/g, "$1");
    },
    usesTk:function(code){ return /^\s*(import|from)\s+(tkinter|Tkinter)/m.test(code); },
    fsUI:fsUI, fsDraw:fsDraw,
    pyodide:runPyodide, pyodideReady:function(){ return PYO.ready; }
  };
})();
