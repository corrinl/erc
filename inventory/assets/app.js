/* SLM Material Finder: ONE finder. Data comes from data/all.js (window.SLM_DATA). */
(function () {
  "use strict";
  var D = window.SLM_DATA;
  var F = D.fields, ROWS = D.rows;
  var IT = ROWS.map(function (r) { var o = {}; for (var i = 0; i < F.length; i++) o[F[i]] = r[i]; return o; });
  var SITE_ORDER = ["SLO", "Santa Maria", "Santa Barbara", "Unassigned"];
  var $ = function (id) { return document.getElementById(id); };
  var usd = function (n) { return "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 }); };
  var usd2 = function (n) { return "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 }); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var uniq = function (k) { var s = {}; IT.forEach(function (it) { if (it[k]) s[it[k]] = 1; }); return Object.keys(s).sort(function (a, b) { return a.localeCompare(b); }); };
  var numCmp = function (a, b) { return String(a).localeCompare(String(b), "en", { numeric: true }); };

  var st = { q: "", kind: "all", mat: "any", color: "", site: "any", single: false, lastSite: false, brand: "any", thk: "any", fin: "any",
    minL: "", minW: "", minA: "", photo: "any", sort: "site", view: "list", sz: "small", limit: 50, glimit: 15, openAll: false, office: "slo", cust: "retail", d5: false };
  // One switch: which selling offices get the Trade partner / With fabrication discounts (Santa Barbara only).
  var DISCOUNT_OFFICES = ["sb"];
  var OFFICE_NAME = { slo: "SLO", sm: "Santa Maria", sb: "Santa Barbara" };
  var CUST_NAME = { retail: "Retail", trade: "Trade partner (20% off)", fab: "With fabrication (10% off)" };
  var FACTOR = { trade: 0.8, fab: 0.9 };
  var discOn = function (o) { return DISCOUNT_OFFICES.indexOf(o) >= 0; };
  var effCust = function () { return discOn(st.office) ? st.cust : "retail"; };

  function fillSelect(id, vals, anyLabel) {
    var el = $(id); el.innerHTML = '<option value="any">' + esc(anyLabel || "Any") + "</option>" + vals.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + "</option>"; }).join("");
  }
  // Price of one piece for an office and customer; null = no price (not on the SB pricelist).
  // d5 = the "5% off" button: display only, applied AFTER any Trade / Fab discount to the already-discounted price.
  // SB full slabs round to the nearest $1; standard (SLO / Santa Maria) prices and SB remnants round to the nearest $5.
  // o = the price before the 5% (shown struck through).
  function priceFor(it, office, cust, d5) {
    var base = office === "sb" ? it.sb : it.price;
    if (base == null) return null;
    var p = base, nd = false, slab = office === "sb" && it.kind === "Full slab";
    if (cust !== "retail" && discOn(office)) {
      if (it.nd) nd = true;
      else { var x = base * FACTOR[cust]; p = slab ? Math.floor(x + 0.5) : Math.floor(x / 5 + 0.5) * 5; }
    }
    if (!d5) return { p: p, nd: nd };
    return { p: slab ? Math.floor((p * 95) / 100 + 0.5) : Math.floor((p * 95) / 500 + 0.5) * 5, nd: nd, o: p };
  }
  function was(pr) { return pr && pr.o != null ? '<s class="was">' + usd(pr.o) + "</s> " : ""; }
  function mainPrice(it) { var r = priceFor(it, st.office, effCust(), st.d5); return r ? r.p : null; }
  function siteIdx(s) { var i = SITE_ORDER.indexOf(s); return i < 0 ? 9 : i; }

  function matches(it) {
    if (st.kind !== "all" && it.kind !== st.kind) return false;
    if (st.mat !== "any" && it.material !== st.mat) return false;
    if (st.color && it.color.toLowerCase().indexOf(st.color.toLowerCase()) < 0) return false;
    if (st.site !== "any" && it.site !== st.site) return false;
    if (st.single && !(it.kind === "Full slab" && it.single)) return false;
    if (st.lastSite && st.site !== "any" && !(it.kind === "Full slab" && it.lastSite)) return false;
    if (st.brand !== "any" && it.brand !== st.brand) return false;
    if (st.thk !== "any" && it.thickness !== st.thk) return false;
    if (st.fin !== "any" && it.finish !== st.fin) return false;
    if (st.minL && Math.max(it.L, it.W) < Number(st.minL)) return false;
    if (st.minW && Math.min(it.L, it.W) < Number(st.minW)) return false;
    if (st.minA && it.sqft < Number(st.minA)) return false;
    if (st.photo === "piece" && !(it.photo && !it.rep)) return false;
    if (st.photo === "any1" && !it.photo) return false;
    if (st.photo === "none" && it.photo) return false;
    if (st.q) {
      var hay = (it.serial + " " + it.batch + " " + it.variant + " " + it.material + " " + it.color + " " + it.brand + " " + it.finish + " " + it.thickness + " " + it.site + " " + it.location + " " + it.kind).toLowerCase();
      var words = st.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (var i = 0; i < words.length; i++) if (hay.indexOf(words[i]) < 0) return false;
    }
    return true;
  }
  function sorter(a, b) {
    var pa, pb;
    switch (st.sort) {
      case "stock": return numCmp(a.serial, b.serial);
      case "sqft": return b.sqft - a.sqft;
      case "sqftAsc": return a.sqft - b.sqft;
      case "priceAsc": pa = mainPrice(a); pb = mainPrice(b); return (pa == null ? 1e12 : pa) - (pb == null ? 1e12 : pb);
      case "priceDesc": pa = mainPrice(a); pb = mainPrice(b); return (pb == null ? -1 : pb) - (pa == null ? -1 : pa);
      default: return siteIdx(a.site) - siteIdx(b.site) || numCmp(a.location, b.location) || numCmp(a.serial, b.serial);
    }
  }

  // Small tiles load the website's 300 px SlabZone thumbnail (derived from the photo's SlabCloud id); the original is the fallback.
  var FUSION = /^https:\/\/fusiondrivecloud\.com\/shared\/fusion\/slabs\/(\d{4}-\d\d-\d\d)\/([0-9a-f]{32})\/match\/\d+\.jpg$/;
  function thumbUrl(u) { var m = FUSION.exec(u || ""); return m ? "https://slabzone.com/slb/_h_slmarble/" + m[1] + m[2] + "_thumb.jpg" : u; }
  function thumbHtml(it, size) {
    var s = 'style="width:' + size + "px;height:" + size + 'px"';
    if (!it.photo) return '<div class="thumb none" ' + s + ">No photo</div>";
    return '<div class="thumb" ' + s + ' data-open="' + esc(it.serial) + '"><img loading="lazy" src="' + esc(thumbUrl(it.photo)) + '" data-full="' + esc(it.photo) + '" onerror="if(this.dataset.full&&this.src!==this.dataset.full){this.src=this.dataset.full}" alt="Photo of ' + esc(it.serial) + '" referrerpolicy="no-referrer"></div>';
  }
  function pricesHtml(it) {
    var o = st.office, c = effCust(), pr = priceFor(it, o, c, st.d5);
    if (!pr) return '<div class="prices"><div class="price na"><div class="val">Not on SB pricelist</div></div></div>';
    var lab = OFFICE_NAME[o] + " \u00b7 " + (discOn(o) ? (pr.nd ? "Retail (No discount)" : CUST_NAME[c]) : "Price");
    var sugNote = o === "sb" && it.sug ? '<div class="nd">Suggested price</div>' : "";
    var h = '<div class="prices"><div class="price main"><div class="lab">' + esc(lab) + '</div><div class="val big">' + was(pr) + usd(pr.p) + "</div>" + (pr.o != null ? '<div class="d5tag">5% off applied</div>' : "") + (pr.nd ? '<div class="nd">' + (pr.o != null ? "No trade or fab discount" : "No discount") + "</div>" : "") + sugNote + "</div></div>";
    if (discOn(o)) {
      if (it.nd) h += '<div class="nd">No discount: trade partner and fabrication customers pay retail.</div>';
      else h += '<div class="others">' + ["retail", "trade", "fab"].filter(function (k) { return k !== c; }).map(function (k) { return '<span class="oth"><span class="lab">' + esc(CUST_NAME[k]) + "</span> " + (st.d5 ? '<s class="was">' + usd(priceFor(it, o, k).p) + "</s> " : "") + usd(priceFor(it, o, k, st.d5).p) + "</span>"; }).join("") + "</div>";
      if (o === "sb" && it.rate != null) h += '<div class="nd">' + usd2(it.rate) + " per sq ft list</div>";
    }
    return h;
  }
  function badges(it) {
    var b = [];
    if (it.kind === "Full slab" && it.single) b.push('<span class="badge single">Single slab</span>');
    if (it.kind === "Full slab" && it.lastCo) b.push('<span class="badge">Only slab company-wide</span>');
    if (it.kind === "Full slab" && it.lastSite && !it.lastCo) b.push('<span class="badge">Only slab at ' + esc(it.site) + "</span>");
    if (it.rep) b.push('<span class="badge">Representative photo, not this piece</span>');
    return b.length ? '<div class="badges">' + b.join("") + "</div>" : "";
  }
  function cardHtml(it) {
    var size = st.sz === "large" ? 170 : 76;
    var spec = [it.material, it.kind, it.thickness, it.finish, it.brand].filter(Boolean).join(" · ");
    return '<div class="card">' + thumbHtml(it, size) + '<div class="info"><div class="serial">#' + esc(it.serial) + (it.batch ? ' <span class="meta">batch ' + esc(it.batch) + "</span>" : "") + "</div>" +
      '<div class="var">' + esc(it.variant) + "</div>" + '<div class="meta">' + esc(spec) + "</div>" +
      '<div class="meta">' + esc(it.L + " × " + it.W + " in · " + it.sqft.toFixed(1) + " sq ft") + "</div>" +
      '<div class="meta"><b>' + esc(it.site) + "</b> · " + esc(it.location) + "</div>" + badges(it) + pricesHtml(it) + "</div></div>";
  }
  function tableHtml(list) {
    var size = st.sz === "large" ? 120 : 48;
    var head = ["Photo", "Serial", "Material / color", "Kind", "Thk", "Finish", "Size (in)", "Sq ft", "Site", "Location", "Single"];
    if (st.office === "sb") head.push("SB $/sq ft");
    head.push("Price");
    if (discOn(st.office)) head.push("Retail", "Trade (20% off)", "w/ Fab (10% off)");
    var h = '<div class="tablewrap"><table class="t"><thead><tr>' + head.map(function (x) { return "<th>" + esc(x) + "</th>"; }).join("") + "</tr></thead><tbody>";
    list.forEach(function (it) {
      var cells = [thumbHtml(it, size), "<b>" + esc(it.serial) + "</b>", esc(it.variant) + '<div class="meta">' + esc(it.material) + (it.rep ? " · representative photo" : "") + "</div>", esc(it.kind), esc(it.thickness), esc(it.finish),
        esc(it.L + " × " + it.W), it.sqft.toFixed(1), esc(it.site), esc(it.location), it.kind === "Full slab" && it.single ? "Yes" : ""];
      var cell = function (pr, note) { return pr ? was(pr) + usd(pr.p) + (pr.o != null ? '<div class="d5tag">5% off applied</div>' : "") + (pr.nd ? '<div class="meta">' + (pr.o != null ? "No trade or fab discount" : "No discount") + "</div>" : "") + (note ? '<div class="meta">' + note + "</div>" : "") : "Not on SB pricelist"; };
      if (st.office === "sb") cells.push(it.rate != null ? usd2(it.rate) : "\u2014");
      cells.push(cell(priceFor(it, st.office, effCust(), st.d5), st.office === "sb" && it.sug ? "Suggested price" : ""));
      if (discOn(st.office)) ["retail", "trade", "fab"].forEach(function (k) { cells.push(cell(priceFor(it, st.office, k, st.d5))); });
      h += "<tr>" + cells.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>";
    });
    return h + "</tbody></table></div>";
  }
  function groupHtml(list) {
    var g = {}, order = [];
    list.forEach(function (it) { var k = it.color || it.variant; if (!g[k]) { g[k] = []; order.push(k); } g[k].push(it); });
    order.sort(function (a, b) { return a.localeCompare(b); });
    var shown = order.slice(0, st.glimit);
    var h = '<div class="groups">' + shown.map(function (k) {
      var L = g[k], slabs = L.filter(function (x) { return x.kind === "Full slab"; }).length, rem = L.length - slabs;
      var sites = {}; L.forEach(function (x) { sites[x.site] = 1; });
      var sing = L.filter(function (x) { return x.kind === "Full slab" && x.single; }).length;
      return "<details class=\"grp\"" + (st.openAll || order.length === 1 ? " open" : "") + "><summary>" + esc(k) + ' <span class="note">· ' + slabs + " slab" + (slabs === 1 ? "" : "s") + ", " + rem + " remnant" + (rem === 1 ? "" : "s") + (sing ? ", " + sing + " single" : "") + " · " + esc(Object.keys(sites).join(", ")) + '</span></summary><div class="cards">' + L.map(cardHtml).join("") + "</div></details>";
    }).join("") + "</div>";
    if (order.length > st.glimit) h += '<div class="more-wrap"><button class="b primary" id="moreG">Show 15 more colors (' + (order.length - st.glimit) + " left)</button></div>";
    return { html: h, n: order.length };
  }

  function render() {
    var list = IT.filter(matches).sort(sorter);
    var out = $("results"), h;
    var slabs = list.filter(function (x) { return x.kind === "Full slab"; }).length;
    var cnt = list.length.toLocaleString("en-US") + " piece" + (list.length === 1 ? "" : "s") + " match (" + slabs + " full slab" + (slabs === 1 ? "" : "s") + ", " + (list.length - slabs) + " remnant" + (list.length - slabs === 1 ? "" : "s") + ")";
    if (st.view === "color") { var gr = groupHtml(list); h = gr.html; cnt += " in " + gr.n + " color" + (gr.n === 1 ? "" : "s"); }
    else {
      var shown = list.slice(0, st.limit);
      h = st.view === "table" ? tableHtml(shown) : '<div class="cards">' + shown.map(cardHtml).join("") + "</div>";
      if (list.length > st.limit) h += '<div class="more-wrap"><button class="b primary" id="moreP">Show 50 more (' + (list.length - st.limit).toLocaleString("en-US") + " left)</button></div>";
    }
    if (!list.length) h = '<div class="panel note">No pieces match. Try fewer words or reset the filters.</div>';
    $("count").textContent = cnt;
    out.innerHTML = h;
    var mp = $("moreP"); if (mp) mp.onclick = function () { st.limit += 50; render(); };
    var mg = $("moreG"); if (mg) mg.onclick = function () { st.glimit += 15; render(); };
    var pn = "";
    if (discOn(st.office)) pn = "Showing Santa Barbara prices for " + CUST_NAME[effCust()] + ". Full slabs use the pricelist $ per sq ft \u00d7 sq ft, rounded to the nearest dollar; remnants use the SB remnant price, rounded to the nearest $5. A full slab that is not on the pricelist shows a Suggested price. Trade partner is 20% off retail and With fabrication is 10% off retail. Pass-through brands stay at retail and are marked No discount. Price is set by the selling office, no matter which site the piece is stored at.";
    else pn = "Showing " + OFFICE_NAME[st.office] + " selling prices for the whole piece, rounded to the nearest $5. Trade and fabrication discounts apply to Santa Barbara only. Price is set by the selling office, no matter which site the piece is stored at.";
    var ns = st.office === "sb" ? list.filter(function (x) { return x.sug; }).length : 0;
    if (ns) pn += " " + ns + " full slab" + (ns === 1 ? "" : "s") + " in these results " + (ns === 1 ? "has" : "have") + " a Suggested price: not on the SB pricelist, so the price is suggested rather than a pricelist price.";
    var nn = st.office === "sb" ? list.filter(function (x) { return x.sb == null; }).length : 0;
    if (nn) pn += " " + nn + " full slab" + (nn === 1 ? "" : "s") + " in these results " + (nn === 1 ? "is" : "are") + " not on the SB pricelist and show no price.";
    if (st.d5) pn += " 5% off is on: every price shown is 5% off (after any Trade or Fab discount), with the earlier price struck through. Remnants and standard prices round to the nearest $5; Santa Barbara full slabs round to the nearest dollar.";
    $("priceNote").textContent = pn;
    var cs = $("cust"); cs.disabled = !discOn(st.office);
    cs.innerHTML = discOn(st.office) ? Object.keys(CUST_NAME).map(function (k) { return '<option value="' + k + '"' + (k === st.cust ? " selected" : "") + ">" + esc(CUST_NAME[k]) + "</option>"; }).join("") : '<option value="retail">Discounts apply to Santa Barbara only</option>';
    $("lastSiteWrap").style.display = st.site === "any" ? "none" : "";
    $("openAllWrap").style.display = st.view === "color" ? "" : "none";
    ["list", "color", "table"].forEach(function (v) { $("v-" + v).classList.toggle("on", st.view === v); });
    ["small", "large"].forEach(function (v) { $("s-" + v).classList.toggle("on", st.sz === v); });
  }
  var BY = {}; IT.forEach(function (it) { BY[it.serial] = it; });
  function openPhoto(serial) {
    var it = BY[serial]; if (!it || !it.photo) return;
    $("lbImg").src = it.photo;
    $("lbCap").textContent = "#" + it.serial + " · " + it.variant + " · " + it.site + " " + it.location;
    $("lbLink").href = it.photo;
    $("lbRep").style.display = it.rep ? "" : "none";
    $("lightbox").classList.add("open");
  }
  function closePhoto() { $("lightbox").classList.remove("open"); $("lbImg").src = ""; }

  function touch() { st.limit = 50; st.glimit = 15; render(); }
  function bind(id, key, ev, conv) {
    $(id).addEventListener(ev || "input", function (e) { st[key] = conv ? conv(e.target) : e.target.value; if (key === "site" && st.site === "any") { st.lastSite = false; $("lastSite").checked = false; } touch(); });
  }
  function init() {
    $("built").textContent = D.built;
    var singles = IT.filter(function (x) { return x.kind === "Full slab" && x.single; }).length;
    $("singleLab").textContent = "Single slabs only (" + singles + ")";
    fillSelect("mat", uniq("material"), "Any type");
    fillSelect("site", SITE_ORDER.filter(function (s) { return IT.some(function (x) { return x.site === s; }); }));
    fillSelect("brand", uniq("brand")); fillSelect("thk", uniq("thickness")); fillSelect("fin", uniq("finish"));
    $("colors").innerHTML = uniq("color").map(function (c) { return '<option value="' + esc(c) + '">'; }).join("");
    bind("q", "q"); bind("kind", "kind", "change"); bind("mat", "mat", "change"); bind("color", "color"); bind("site", "site", "change");
    bind("single", "single", "change", function (t) { return t.checked; }); bind("lastSite", "lastSite", "change", function (t) { return t.checked; });
    bind("brand", "brand", "change"); bind("thk", "thk", "change"); bind("fin", "fin", "change");
    bind("minL", "minL"); bind("minW", "minW"); bind("minA", "minA"); bind("photo", "photo", "change"); bind("sort", "sort", "change");
    bind("openAll", "openAll", "change", function (t) { return t.checked; });
    $("office").addEventListener("change", function (e) { st.office = e.target.value; touch(); });
    $("d5").addEventListener("change", function (e) { st.d5 = e.target.checked; touch(); });
    $("cust").addEventListener("change", function (e) { st.cust = e.target.value; touch(); });
    var hs = (location.hash || "").replace("#", ""); if (OFFICE_NAME[hs]) { st.office = hs; $("office").value = hs; }
    ["list", "color", "table"].forEach(function (v) { $("v-" + v).onclick = function () { st.view = v; touch(); }; });
    ["small", "large"].forEach(function (v) { $("s-" + v).onclick = function () { st.sz = v; render(); }; });
    $("reset").onclick = function () {
      ["q", "color", "minL", "minW", "minA"].forEach(function (k) { $(k).value = ""; st[k] = ""; });
      [["kind", "all"], ["mat", "any"], ["site", "any"], ["brand", "any"], ["thk", "any"], ["fin", "any"], ["photo", "any"], ["sort", "site"]].forEach(function (p) { $(p[0]).value = p[1]; st[p[0]] = p[1]; });
      ["single", "lastSite"].forEach(function (k) { $(k).checked = false; st[k] = false; });
      touch();
    };
    $("results").addEventListener("click", function (e) { var t = e.target.closest("[data-open]"); if (t) openPhoto(t.getAttribute("data-open")); });
    $("lightbox").addEventListener("click", function (e) { if (e.target.id !== "lbImg" && !e.target.closest("#lbLinks")) closePhoto(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePhoto(); });
    render();
  }
  init();
})();

/* In-stock quartz on sale tab (Dec 18, 2026). Data: data/quartz_sale.js (window.SLM_QUARTZ_SALE), rebuilt on every refresh by quartz_sale.py. Sale prices only. */
(function () {
  "use strict";
  var Q = window.SLM_QUARTZ_SALE;
  var $ = function (id) { return document.getElementById(id); };
  if (!Q || !$("tab-quartz")) { var n = document.querySelector("nav.tabs"); if (n) n.hidden = true; return; }
  var REM = Q.remnants || [];
  var usd = function (n) { return "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 }); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var kind = "slab", limit = 100;
  var SLAB_BRANDS = ["Caesarstone", "Silestone", "Q Quartz"];
  var REM_BRANDS = REM.map(function (r) { return r.b; }).filter(function (b, i, a) { return a.indexOf(b) === i; }).sort(function (a, b) { return a.localeCompare(b); });
  function fillBrands() {
    var sel = $("saleBrand"), cur = sel.value;
    var list = kind === "slab" ? SLAB_BRANDS : REM_BRANDS;
    sel.innerHTML = '<option value="any">All brands</option>' + list.map(function (b) { return '<option value="' + esc(b) + '">' + esc(b) + "</option>"; }).join("");
    sel.value = list.indexOf(cur) >= 0 ? cur : "any";
  }
  function renderSale() {
    var sb = $("saleOffice").value === "sb";
    var name = sb ? "Santa Barbara" : "SLO / Santa Maria";
    var b = $("saleBrand").value;
    var words = ($("saleQ").value || "").toLowerCase().split(/\s+/).filter(function (w) { return w; });
    var src = kind === "slab" ? Q.rows : REM;
    var rows = src.filter(function (r) {
      if (b !== "any" && r.b !== b) return false;
      var hay = (r.b + " " + r.c + " " + r.s + " " + (r.loc || "")).toLowerCase();
      return words.every(function (w) { return hay.indexOf(w) >= 0; });
    });
    var slab = kind === "slab";
    var shown = slab ? rows : rows.slice(0, limit);
    var h = "<thead><tr><th>Brand</th><th>Color / finish / thickness</th><th>Serial</th><th>Location</th>" + (slab ? "" : "<th>Size (in)</th>") + "<th>Sq ft</th>" + (slab ? "<th>Single or matching</th>" : "") + "<th>Current " + name + " price</th><th>Sale " + name + " price</th></tr></thead><tbody>";
    shown.forEach(function (r) {
      var cur = sb ? r.cb : r.cs, sale = sb ? r.sb : r.ss;
      h += "<tr><td>" + esc(r.b) + "</td><td>" + esc(r.c) + "</td><td>" + esc(r.s) + "</td><td>" + esc(r.loc || "—") + "</td>" + (slab ? "" : "<td>" + esc(r.z || "—") + "</td>") + "<td>" + Number(r.a).toFixed(1) + "</td>" + (slab ? "<td>" + esc(r.m) + "</td>" : "") + "<td>" +
        (cur == null ? "—" : cur === sale ? usd(cur) : "<s class=\"was\">" + usd(cur) + "</s>") + "</td><td class=\"sale\"><span class=\"val\">" + usd(sale) + "</span>" + (r.kept ? "<div class=\"kept\">Current price kept</div>" : "") + "</td></tr>";
    });
    $("saleTable").innerHTML = h + "</tbody>";
    var word = slab ? "full slab" : "remnant";
    $("saleCount").textContent = rows.length + " " + word + (rows.length === 1 ? "" : "s") + (rows.length > shown.length ? ", showing the first " + shown.length : "") + ". Prices shown for " + name + ".";
    $("saleMoreWrap").hidden = rows.length <= shown.length;
    $("saleMore").textContent = "Show 100 more (" + Math.max(0, rows.length - shown.length) + " left)";
    $("saleNote").textContent = Q.rows.length + " full slabs and " + REM.length + " remnants. " + (slab ? Q.note : Q.remNote);
  }
  function setKind(k) { kind = k; limit = 100; $("saleKind-slab").className = k === "slab" ? "on" : ""; $("saleKind-rem").className = k === "rem" ? "on" : ""; fillBrands(); renderSale(); }
  function show(sale) {
    $("invMain").hidden = sale; $("saleMain").hidden = !sale;
    $("tab-inventory").className = sale ? "" : "on"; $("tab-quartz").className = sale ? "on" : "";
    if (sale) { var o = $("office").value; if (o) $("saleOffice").value = o; renderSale(); }
    else { var so = $("saleOffice").value; if (so && $("office").value !== so) { $("office").value = so; $("office").dispatchEvent(new Event("change")); } }
  }
  $("tab-inventory").onclick = function () { show(false); };
  $("tab-quartz").onclick = function () { show(true); };
  $("saleOffice").onchange = renderSale;
  $("saleBrand").onchange = function () { limit = 100; renderSale(); };
  $("saleQ").oninput = function () { limit = 100; renderSale(); };
  $("saleKind-slab").onclick = function () { setKind("slab"); };
  $("saleKind-rem").onclick = function () { setKind("rem"); };
  $("saleMore").onclick = function () { limit += 100; renderSale(); };
  fillBrands();
  $("tab-quartz").textContent = "In-stock quartz on sale (" + (Q.rows.length + REM.length) + ")";
  $("saleSrc").textContent = Q.src + " Inventory data: " + (window.SLM_DATA && window.SLM_DATA.built ? window.SLM_DATA.built : "") + ".";
  if ((location.hash || "") === "#quartz-sale") show(true);
})();
