(function () {
  var lb, imgEl, capEl, countEl, prevBtn, nextBtn;
  var items = [], index = 0, startX = null;
  var canHover = window.matchMedia && window.matchMedia("(hover: hover)").matches;

  /* gambar tambahan dari data-gallery="a.jpg, b.jpg" */
  function listOf(fig) {
    return (fig.getAttribute("data-gallery") || "")
      .split(",")
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
  }

  /* ---------- Lightbox ---------- */
  function build() {
    if (lb) return;
    lb = document.createElement("div");
    lb.className = "lightbox";
    lb.hidden = true;
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Image viewer");
    lb.innerHTML =
      '<button type="button" class="lb-close" aria-label="Close">&times;</button>' +
      '<button type="button" class="lb-nav lb-prev" aria-label="Previous image">&lsaquo;</button>' +
      '<div class="lb-stage"><img class="lb-img" alt=""><div class="lb-cap"></div></div>' +
      '<button type="button" class="lb-nav lb-next" aria-label="Next image">&rsaquo;</button>' +
      '<div class="lb-count"></div>';
    document.body.appendChild(lb);

    imgEl    = lb.querySelector(".lb-img");
    capEl    = lb.querySelector(".lb-cap");
    countEl  = lb.querySelector(".lb-count");
    prevBtn  = lb.querySelector(".lb-prev");
    nextBtn  = lb.querySelector(".lb-next");

    lb.querySelector(".lb-close").addEventListener("click", close);
    prevBtn.addEventListener("click", function () { show(index - 1); });
    nextBtn.addEventListener("click", function () { show(index + 1); });

    /* klik area kosong = tutup */
    lb.addEventListener("click", function (e) {
      if (e.target === lb || e.target.classList.contains("lb-stage")) close();
    });

    /* geser jari di HP */
    lb.addEventListener("touchstart", function (e) {
      startX = e.changedTouches[0].clientX;
    }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (startX === null || items.length < 2) return;
      var dx = e.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  function show(i) {
    var n = items.length;
    index = (i + n) % n;
    imgEl.src = items[index];
    countEl.textContent = (index + 1) + " / " + n;
    var multi = n > 1;
    prevBtn.hidden = !multi;
    nextBtn.hidden = !multi;
    countEl.hidden = !multi;
    if (multi) { new Image().src = items[(index + 1) % n]; }   /* preload gambar berikutnya */
  }

  function open(fig, img) {
    build();
    var main = img.getAttribute("data-orig") || img.getAttribute("src");
    items = [main].concat(listOf(fig));
    var cap = fig.querySelector("figcaption");
    capEl.innerHTML = cap ? cap.innerHTML : "";
    imgEl.alt = img.alt || "";
    lb.hidden = false;
    document.body.style.overflow = "hidden";
    /* mulai dari gambar yang sedang terlihat (kalau sedang hover = gambar kedua) */
    show(img.getAttribute("data-orig") ? 1 : 0);
    lb.querySelector(".lb-close").focus();
  }

  function close() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    imgEl.removeAttribute("src");
    document.body.style.overflow = "";
  }

  document.addEventListener("keydown", function (e) {
    if (!lb || lb.hidden) return;
    if (e.key === "Escape")     close();
    if (e.key === "ArrowLeft")  show(index - 1);
    if (e.key === "ArrowRight") show(index + 1);
  });

  /* klik gambar karya = buka lightbox */
  document.addEventListener("click", function (e) {
    var img = e.target.closest ? e.target.closest("figure.work img") : null;
    if (!img) return;
    open(img.closest("figure.work"), img);
  });

  /* ---------- Hover: ganti ke gambar alternatif ---------- */
  function cardOf(node) { return node.closest ? node.closest("figure.work") : null; }

  document.addEventListener("mouseover", function (e) {
    if (!canHover) return;
    var fig = cardOf(e.target);
    if (!fig || (e.relatedTarget && fig.contains(e.relatedTarget))) return;

    var img = fig.querySelector("img");
    var alt = listOf(fig)[0];
    if (!img || !alt || img.getAttribute("data-orig")) return;   /* tidak ada alternatif = tetap */

    var pre = new Image();
    pre.onload = function () {
      if (fig.matches(":hover") && !img.getAttribute("data-orig")) {
        img.setAttribute("data-orig", img.getAttribute("src"));
        img.src = alt;
      }
    };
    pre.src = alt;
  });

  document.addEventListener("mouseout", function (e) {
    if (!canHover) return;
    var fig = cardOf(e.target);
    if (!fig || (e.relatedTarget && fig.contains(e.relatedTarget))) return;

    var img = fig.querySelector("img");
    var orig = img && img.getAttribute("data-orig");
    if (orig) {
      img.src = orig;
      img.removeAttribute("data-orig");
    }
  });
})();