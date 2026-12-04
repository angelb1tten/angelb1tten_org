(function () {

  /* ---------- SETTINGS (change here if you want) ---------- */
  var DIARY_PER_PAGE         = 2;
  var WORKS_PER_PAGE_DESKTOP = 6;
  var WORKS_PER_PAGE_MOBILE  = 4;
  var MOBILE_QUERY           = "(max-width: 760px)";

  /* Small line under each year heading on the Works page.
     Add a new line for each new year; a year with no line shows just the number. */
  var YEAR_TAGLINES = {
    "2026": "the year it all started!"
  };

  var MONTHS = ["january", "february", "march", "april", "may", "june",
                "july", "august", "september", "october", "november", "december"];

  var pagerEl = document.getElementById("pager");

  /* ---------- helpers ---------- */
  function getParam(name) {
    try { return new URLSearchParams(window.location.search).get(name); }
    catch (e) { return null; }
  }

  function setParams(params) {            /* keeps the URL like diary.html?page=2 */
    try {
      var sp = new URLSearchParams();
      Object.keys(params).forEach(function (k) { if (params[k]) sp.set(k, params[k]); });
      var qs = sp.toString();
      history.replaceState(null, "", window.location.pathname + (qs ? "?" + qs : ""));
    } catch (e) { /* ignore */ }
  }

  function toNumber(v) { var n = parseInt(v, 10); return isNaN(n) ? 1 : n; }
  function clamp(n, min, max) { return Math.min(Math.max(n, min), max); }

  /* Newest first, using data-date="YYYY-MM-DD".
     Same date: whichever is higher in the HTML file goes first. */
  function sortNewest(nodes) {
    return Array.prototype.slice.call(nodes)
      .map(function (el, i) { return { el: el, i: i, d: el.getAttribute("data-date") || "" }; })
      .sort(function (a, b) {
        if (a.d < b.d) return 1;
        if (a.d > b.d) return -1;
        return a.i - b.i;
      })
      .map(function (o) { return o.el; });
  }

  /* Draws  <  1 2 3  >  (the current page is bold) */
  function renderPager(page, pages, goTo) {
    pagerEl.innerHTML = "";

    function add(label, target, disabled, isCurrent, aria) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      if (aria) b.setAttribute("aria-label", aria);
      if (disabled) b.disabled = true;
      if (isCurrent) b.setAttribute("aria-current", "page");
      else b.addEventListener("click", function () { goTo(target); });
      pagerEl.appendChild(b);
    }

    add("<", page - 1, page <= 1, false, "Previous page");
    for (var i = 1; i <= pages; i++) add(String(i), i, false, i === page);
    add(">", page + 1, page >= pages, false, "Next page");
  }

  /* =========================================================
     DIARY
     ========================================================= */
  function initDiary(data) {
    var list    = document.getElementById("diaryList");
    var entries = sortNewest(data.querySelectorAll(".entry"));
    var pages   = Math.max(1, Math.ceil(entries.length / DIARY_PER_PAGE));

    function show(page) {
      page = clamp(page, 1, pages);
      list.innerHTML = "";
      entries.slice((page - 1) * DIARY_PER_PAGE, page * DIARY_PER_PAGE).forEach(function (el) {
        list.appendChild(el.cloneNode(true));
      });
      renderPager(page, pages, function (p) { show(p); window.scrollTo(0, 0); });
      setParams({ page: page > 1 ? page : "" });
    }

    show(toNumber(getParam("page")));
  }

  /* =========================================================
     WORKS (search + pagination)
     ========================================================= */
  function initWorks(data) {
    var out      = document.getElementById("worksList");
    var searchEl = document.getElementById("search");
    var mq       = window.matchMedia(MOBILE_QUERY);
    var allWorks = sortNewest(data.querySelectorAll(".work"));
    var current  = 1;
    var timer;

    /* Turns what the person typed into {year, month}.
       Understands: 2026 · march · mar · march 2026 · 3/2026 · 2026-03 */
    function parseQuery(text) {
      var f = { year: null, month: null, bad: false };
      var tokens = text.toLowerCase().replace(/[,\/.\-]+/g, " ").split(/\s+/).filter(Boolean);

      tokens.forEach(function (t) {
        if (/^\d{4}$/.test(t)) {
          f.year = t;
        } else if (/^\d{1,2}$/.test(t) && +t >= 1 && +t <= 12) {
          f.month = +t;
        } else {
          var idx = -1;
          if (t.length >= 3) {
            for (var i = 0; i < 12; i++) {
              if (MONTHS[i].indexOf(t) === 0) { idx = i; break; }
            }
          }
          if (idx >= 0) f.month = idx + 1; else f.bad = true;
        }
      });
      return f;
    }

    function matches(card, f) {
      if (f.bad) return false;
      var d = card.getAttribute("data-date") || "";      /* YYYY-MM-DD */
      var y = d.slice(0, 4);
      var m = parseInt(d.slice(5, 7), 10);
      if (f.year  && y !== f.year)  return false;
      if (f.month && m !== f.month) return false;
      return true;
    }

    function show(page) {
      var per   = mq.matches ? WORKS_PER_PAGE_MOBILE : WORKS_PER_PAGE_DESKTOP;
      var f     = parseQuery(searchEl.value);
      var found = allWorks.filter(function (c) { return matches(c, f); });
      var pages = Math.max(1, Math.ceil(found.length / per));
      current   = clamp(page, 1, pages);

      out.innerHTML = "";
      pagerEl.innerHTML = "";

      if (found.length === 0) {
        var none = document.createElement("p");
        none.className = "no-results";
        none.textContent = "no works found";
        out.appendChild(none);
        setParams({ q: searchEl.value.trim() });
        return;
      }

      var year = null, grid = null;
      found.slice((current - 1) * per, current * per).forEach(function (card) {
        var y = (card.getAttribute("data-date") || "").slice(0, 4);
        if (y !== year) {                                   /* new year => new heading + grid */
          year = y;
          var head = document.createElement("div");
          head.className = "year";
          var h2 = document.createElement("h2");
          h2.textContent = y;
          head.appendChild(h2);
          if (YEAR_TAGLINES[y]) {
            var tag = document.createElement("p");
            tag.textContent = YEAR_TAGLINES[y];
            head.appendChild(tag);
          }
          out.appendChild(head);
          grid = document.createElement("div");
          grid.className = "work-grid";
          out.appendChild(grid);
        }
        grid.appendChild(card.cloneNode(true));
      });

      renderPager(current, pages, function (p) { show(p); window.scrollTo(0, 0); });
      setParams({ page: current > 1 ? current : "", q: searchEl.value.trim() });
    }

    searchEl.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { show(1); }, 150);
    });

    /* switching between phone and desktop size changes cards per page */
    if (mq.addEventListener) mq.addEventListener("change", function () { show(current); });
    else mq.addListener(function () { show(current); });

    searchEl.value = getParam("q") || "";
    show(toNumber(getParam("page")));
  }

  /* ---------- start whichever page we are on ---------- */
  var diaryData = document.getElementById("diaryData");
  var worksData = document.getElementById("worksData");
  if (diaryData) initDiary(diaryData);
  if (worksData) initWorks(worksData);

})();