// Progressive enhancement: drag rows of the box list to reorder. Without JS
// the number inputs still work — the server just sorts by their values.
(function () {
  var table = document.getElementById("boxlist");
  if (!table) return;
  var dragging = null;

  function rows() {
    return Array.prototype.slice.call(table.querySelectorAll("tr[draggable]"));
  }
  function renumber() {
    rows().forEach(function (row, i) {
      var input = row.querySelector('input[type="number"]');
      if (input) input.value = String(i + 1);
    });
  }

  rows().forEach(function (row) {
    row.addEventListener("dragstart", function (e) {
      dragging = row;
      row.className = "dragging";
      if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
    });
    row.addEventListener("dragend", function () {
      row.className = "";
      dragging = null;
      renumber();
    });
    row.addEventListener("dragover", function (e) {
      e.preventDefault();
      if (!dragging || dragging === row) return;
      var rect = row.getBoundingClientRect();
      var after = e.clientY > rect.top + rect.height / 2;
      row.parentNode.insertBefore(dragging, after ? row.nextSibling : row);
    });
  });

  // Typing a number still works with JS on: re-sort rows on change.
  table.addEventListener("change", function (e) {
    var t = e.target;
    if (!(t instanceof HTMLInputElement) || t.type !== "number") return;
    var sorted = rows().sort(function (a, b) {
      return (
        Number(a.querySelector('input[type="number"]').value || 999) -
        Number(b.querySelector('input[type="number"]').value || 999)
      );
    });
    sorted.forEach(function (row) {
      row.parentNode.appendChild(row);
    });
    renumber();
  });
})();
