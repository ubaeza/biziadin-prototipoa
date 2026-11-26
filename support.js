/* Mini motor para ver los artboards .dc.html fuera del lienzo (prototipo navegable). */
(function () {
  var st = document.createElement('style');
  st.textContent = 'x-dc{display:none}:root{color-scheme:light only}input,select,textarea,button{color-scheme:light}input[type=radio],input[type=checkbox]{accent-color:#0F7A6C}input:not([type=radio]):not([type=checkbox]),select,textarea{background-color:#FFFFFF;color:#1F2328}';
  document.head.appendChild(st);

  window.DCLogic = class {
    constructor(props) { this.props = props || {}; this.state = {}; this._r = null; }
    setState(p) { this.state = Object.assign({}, this.state, p); if (this._r) this._r(); }
    renderVals() { return {}; }
  };

  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  function look(path, scope) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function fill(str, scope) {
    return str.replace(HOLE, function (_, p) { var v = look(p, scope); return v == null ? '' : String(v); });
  }
  function exact(str) { var m = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/.exec(str); return m ? m[1] : null; }

  function build(node, scope, out) {
    if (node.nodeType === 3) { out.appendChild(document.createTextNode(fill(node.nodeValue, scope))); return; }
    if (node.nodeType !== 1) return;
    var tag = node.localName;
    if (tag === 'sc-if') {
      var p = exact(node.getAttribute('value') || '');
      if (p && look(p, scope)) node.childNodes.forEach(function (c) { build(c, scope, out); });
      return;
    }
    if (tag === 'sc-for') {
      var lp = exact(node.getAttribute('list') || ''), as = node.getAttribute('as') || 'item';
      var list = (lp && look(lp, scope)) || [];
      list.forEach(function (it, i) {
        var s = Object.create(scope); s[as] = it; s.index = i;
        node.childNodes.forEach(function (c) { build(c, s, out); });
      });
      return;
    }
    var el = node.cloneNode(false);
    Array.prototype.slice.call(el.attributes).forEach(function (a) {
      var name = a.name;
      if (name.indexOf('hint-') === 0) { el.removeAttribute(name); return; }
      if (/^on/i.test(name)) {
        var hp = exact(a.value);
        el.removeAttribute(name);
        if (hp) { var fn = look(hp, scope); if (typeof fn === 'function') el.addEventListener(name.slice(2).toLowerCase(), function (e) { fn(e); }); }
        return;
      }
      if (a.value.indexOf('{{') >= 0) el.setAttribute(name, fill(a.value, scope));
    });
    node.childNodes.forEach(function (c) { build(c, scope, el); });
    out.appendChild(el);
  }

  function boot() {
    var x = document.querySelector('x-dc');
    if (!x) return;
    var helmet = x.querySelector('helmet');
    if (helmet) { Array.prototype.slice.call(helmet.childNodes).forEach(function (n) { document.head.appendChild(n); }); helmet.remove(); }
    var tpl = document.createDocumentFragment();
    Array.prototype.slice.call(x.childNodes).forEach(function (n) { tpl.appendChild(n); });
    var sc = document.querySelector('script[type="text/x-dc"]');
    var props = {}, prev = null;
    if (sc) {
      try {
        var dp = JSON.parse(sc.getAttribute('data-props') || '{}');
        Object.keys(dp).forEach(function (k) { if (k === '$preview') prev = dp[k]; else if (dp[k] && 'default' in dp[k]) props[k] = dp[k].default; });
      } catch (e) {}
    }
    var Comp = window.DCLogic;
    if (sc) { var s2 = document.createElement('script'); s2.textContent = sc.textContent + '\n;window.__DCComp = Component;'; document.head.appendChild(s2); if (window.__DCComp) Comp = window.__DCComp; }
    var comp = new Comp(props);
    var host = document.createElement('div');
    if (prev && prev.width && prev.width <= 500) {
      document.body.style.cssText += ';margin:0;min-height:100vh;background:#DDE3EA;display:flex;justify-content:center;align-items:flex-start;padding:24px 0;box-sizing:border-box';
      host.style.cssText = 'width:' + prev.width + 'px;min-height:' + (prev.height || 844) + 'px;background:#FFFFFF;border-radius:28px;overflow:hidden;box-shadow:0 10px 40px rgba(31,35,40,.25)';
    }
    x.replaceWith(host);
    var render = function () {
      var vals = comp.renderVals() || {};
      var frag = document.createDocumentFragment();
      tpl.childNodes.forEach(function (c) { build(c, vals, frag); });
      host.replaceChildren(frag);
    };
    comp._r = render;
    render();
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
    var sel = document.getElementById('idioma');
    if (sel) sel.addEventListener('change', function () {
      var f = location.pathname.split('/').pop(), stem = f.replace(/-eu\.dc\.html$|\.dc\.html$/, '');
      var eu = /eusk/i.test(sel.value);
      location.href = stem + (eu ? '-eu' : '') + '.dc.html';
    });
    var back = document.createElement('a');
    back.href = 'index.html'; back.textContent = /-eu\.dc\.html$/.test(location.pathname) ? '☰ Pantailak' : '☰ Pantallas';
    back.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:9999;padding:10px 14px;border-radius:22px;background:#0F7A6C;color:#FFFFFF;font:700 14px system-ui,sans-serif;text-decoration:none;box-shadow:0 4px 14px rgba(0,0,0,.2)';
    document.body.appendChild(back);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
