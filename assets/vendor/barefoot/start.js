/* Starts Barefoot. It turns the footnotes under a post into numbers that open beside the text.
   Loaded only on pages with footnotes: see _includes/externals/scripting.html.
   How they look: _sass/_footnotes.scss */
(function () {
  var margin = 12; // smallest gap between a note and the edge of the screen

  function keepOnScreen(button, note) {
    var box = note.getBoundingClientRect();
    var most = document.documentElement.clientWidth - margin - box.width;
    var wanted = Math.max(margin, Math.min(box.left, most));
    note.style.left = parseFloat(note.style.left || 0) + wanted - box.left + "px";
  }

  new BareFoot({
    fnButtonMarkup: '<button type="button" class="footnote-button" id="{{FOOTNOTEREFID}}" data-footnote="{{FOOTNOTEID}}" aria-label="Footnote {{FOOTNOTENUMBER}}" data-fn-number="{{FOOTNOTENUMBER}}" data-fn-content="{{FOOTNOTECONTENT}}"></button>',
    activeCallback: keepOnScreen
  }).init();

  // Barefoot repositions an open note 100ms after a resize, so correct it just after that
  var timer;
  window.addEventListener("resize", function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      var note = document.querySelector(".bf-footnote");
      if (note) keepOnScreen(null, note);
    }, 150);
  });
})();
