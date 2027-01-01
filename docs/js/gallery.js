(function () {
  "use strict";

  var IMAGE_SIZES = ["wide", "tall", "", "", "wide", ""];

  function sizeClass(i) {
    var cls = IMAGE_SIZES[i % IMAGE_SIZES.length];
    return cls ? " " + cls : "";
  }

  function imageTile(item, i) {
    return (
      '<div class="gallery-item skeleton' + sizeClass(i) + '">' +
        '<img src="' + item.image + '" alt="Gallery image" loading="lazy" onload="this.parentElement.classList.remove(\'skeleton\')">' +
      '</div>'
    );
  }

  function init() {
    var container = document.getElementById("gallery-grid");
    if (!container) return;

    fetch("/gallery.json")
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var images = data.filter(function (item) { return item.type === "image"; });
        container.innerHTML = images.map(imageTile).join("");
      })
      .catch(function (err) {
        console.error("gallery.js: failed to load gallery.json", err);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();