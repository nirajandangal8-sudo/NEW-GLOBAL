/* Fills the yellow [brackets] and the product cards from the admin data. Load AFTER shop.js. */
(function () {
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var fmt = function (v) {
    return /^https?:\/\//i.test(v)
      ? '<a href="' + esc(v) + '" target="_blank" rel="noopener">' + esc(v) + "</a>"
      : esc(v);
  };
  // [pattern in the bracket text, settings keys to show, separator]. Edit if your wording differs.
  var rules = [
    [/email/i, ["email"], " | "],
    [/facebook, instagram|social/i, ["facebook", "instagram"], " | "],
    [/facebook/i, ["facebook"], ""],
    [/instagram/i, ["instagram"], ""],
    [/phone|whatsapp/i, ["phone", "whatsapp"], " / "],
    [/contact method/i, ["phone", "email"], " or "],
    [/street address|address/i, ["address"], ""],
    [/service area|where you serve/i, ["service_area"], ""],
    [/direction/i, ["directions"], ""],
    [/hours/i, ["hours"], ""],
    [/currency/i, ["currency"], ""],
  ];
  function products(s) {
    fetch("/api/products")
      .then(function (r) {
        return r.json();
      })
      .then(function (list) {
        var box = document.getElementById("cards");
        if (!box || !list.length) return;
        var wa = (s.whatsapp || "").replace(/\D/g, "");
        box.innerHTML = list
          .map(function (p) {
            var inStock = p.stock > 0;
            var href =
              wa && inStock
                ? "https://wa.me/" +
                  wa +
                  "?text=" +
                  encodeURIComponent("Hi, I would like to order: " + p.name)
                : "#contact";
            var img = p.image
              ? '<img src="' +
                esc(p.image) +
                '" alt="' +
                esc(p.name) +
                '" style="max-width:100%;max-height:100%;object-fit:contain">'
              : "";
            return (
              '<article class="card"><span class="tg" style="background:' +
              (inStock ? "#1565d8" : "#b42318") +
              ';color:#fff;padding:2px 8px;border-radius:4px">' +
              (inStock ? "In stock" : "Out of stock") +
              "</span>" +
              '<div class="pm">' +
              img +
              '</div><div class="cb"><small>' +
              esc(p.brand) +
              "</small><h3>" +
              esc(p.name) +
              '</h3><p class="pr">' +
              esc(s.currency || "") +
              " " +
              Number(p.price).toFixed(2) +
              '</p><details class="card-description"><summary>' +
              esc(p.description) +
              "</summary><p>" +
              esc(p.details) +
              "</p></details>" +
              '<div class="qr"><a class="add" href="' +
              href +
              '">' +
              (inStock ? "Order" : "Ask us") +
              "</a></div>" +
              '<div class="bn"><a href="#contact">Ask a question</a></div></div></article>'
            );
          })
          .join("");
      })
      .catch(function () {});
  }
  fetch("/api/settings")
    .then(function (r) {
      return r.json();
    })
    .then(function (s) {
      document.querySelectorAll(".ph").forEach(function (el) {
        var t = el.textContent;
        for (var i = 0; i < rules.length; i++) {
          if (!rules[i][0].test(t)) continue;
          var v = rules[i][1]
            .map(function (k) {
              return s[k];
            })
            .filter(function (x, j, a) {
              return x && a.indexOf(x) === j;
            });
          if (v.length) {
            el.classList.remove("ph");
            el.innerHTML = v.map(fmt).join(rules[i][2] || " | ");
          }
          break;
        }
      });
      products(s);
    })
    .catch(function () {});
})();
