/* Zoom for plates marked "zoom:" in a project.
   A plate is an ordinary image until someone presses +. Only then is OpenSeadragon
   loaded and laid over it. Zooming all the way out hands back the ordinary image,
   so scrolling the page never gets caught on a picture.
   Everyday settings live in _data/photos.yml, not here. */
(function () {
  var settings = Object.assign(
    { step: 1.6, max: 1, speed: 0.8, scroll_wheel: false, double_click: true },
    window.PHOTO_ZOOM
  );
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var library;

  function loadLibrary() {
    library = library || new Promise(function (done, failed) {
      var tag = document.createElement("script");
      tag.src = settings.library;
      tag.onload = done;
      tag.onerror = function () { library = null; tag.remove(); failed(new Error("OpenSeadragon didn't load")); };
      document.head.appendChild(tag);
    });
    return library;
  }

  document.querySelectorAll(".plate").forEach(function (plate) {
    var controls = plate.parentNode.querySelector(".zoom");
    var zoomIn = controls.querySelector("[data-in]");
    var zoomOut = controls.querySelector("[data-out]");
    var layer, viewer, busy = false;

    controls.hidden = false;

    function refresh() {
      var view = viewer.viewport, target = view.getZoom(false);
      zoomIn.disabled = target >= view.getMaxZoom() * 0.999;
      zoomOut.disabled = layer.hidden;
    }

    function close() {
      layer.hidden = true;
      refresh();
      zoomIn.disabled = false;
      if (document.activeElement === document.body || document.activeElement === zoomOut) zoomIn.focus({ preventScroll: true });
    }

    function step(factor) {
      viewer.viewport.zoomBy(factor);
      viewer.viewport.applyConstraints();
      refresh();
    }

    function open() {
      if (busy) return;
      if (viewer) { layer.hidden = false; viewer.viewport.goHome(true); step(settings.step); return; }
      busy = true;
      loadLibrary().then(function () {
        layer = document.createElement("div");
        layer.className = "viewer";
        plate.appendChild(layer);
        var source = plate.dataset.zoom;
        var gestures = { clickToZoom: false, dblClickToZoom: settings.double_click, scrollToZoom: settings.scroll_wheel };
        var made = OpenSeadragon({
          element: layer,
          tileSources: /\.dzi$/i.test(source) ? source : { type: "image", url: source },
          drawer: "canvas",
          showNavigationControl: false,
          visibilityRatio: 1,
          constrainDuringPan: true,
          minZoomImageRatio: 1,
          maxZoomPixelRatio: settings.max,
          zoomPerDoubleClick: settings.step,
          animationTime: still ? 0 : settings.speed,
          gestureSettingsMouse: gestures,
          gestureSettingsTouch: { clickToZoom: false, dblClickToZoom: settings.double_click, pinchToZoom: true, flickEnabled: !still }
        });
        made.addOnceHandler("open", function () {
          viewer = made;
          busy = false;
          step(settings.step);
          viewer.addHandler("zoom", refresh);
          if (!settings.scroll_wheel) viewer.addHandler("canvas-scroll", function (event) {
            event.preventDefault = false; // let the wheel scroll the page as usual
          });
          viewer.addHandler("animation-finish", function () {
            var view = viewer.viewport;
            if (!layer.hidden && view.getZoom(false) <= view.getHomeZoom() * 1.01) close();
          });
        });
        made.addOnceHandler("open-failed", function () {
          console.error("Zoom: couldn't open " + source);
          made.destroy();
          layer.remove();
          busy = false;
          controls.hidden = true;
        });
      }).catch(function (problem) { busy = false; console.error("Zoom:", problem.message); });
    }

    zoomIn.addEventListener("click", function () {
      if (!viewer || layer.hidden) open(); else step(settings.step);
    });
    zoomOut.addEventListener("click", function () {
      if (!viewer || layer.hidden) return;
      var view = viewer.viewport;
      if (view.getZoom(false) / settings.step <= view.getHomeZoom() * 1.01) {
        view.goHome(still);
        if (still) close();
      } else step(1 / settings.step);
    });
  });
})();
