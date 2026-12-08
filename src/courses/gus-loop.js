/* Gus Loop: a track in the shape of a face. Starting at the chin, the road runs up the right
   jaw, round the right ear, over the top of the head (a jump at the crown), down past the left ear
   and jaw, then cuts across the lower face along a big grin and hairpins at the chin. Giant pixel
   sunglasses float over the face. Heights in metres. */
(function () {
  var pts = [], Z = [], RX = 285, RZ = 345, CZ = 80;
  function rx(t) { return RX + 70 * Math.exp(-Math.pow((t - Math.PI / 2) / 0.22, 2)) + 70 * Math.exp(-Math.pow((t - 3 * Math.PI / 2) / 0.22, 2)); }
  function at(t) { return [Math.sin(t) * rx(t), CZ - RZ * (1 - Math.cos(t))]; }
  function h(t) { return 3 + 19 * (1 - Math.cos(t)) / 2; }
  // the outline, anticlockwise on the map: right jaw, right ear, crown, left ear, left jaw
  Z.push(['right-jaw', 0]);
  var T0 = 0.2, T1 = 2 * Math.PI - 1.12, step = (T1 - T0) / 44;
  for (var k = 0; k <= 44; k++) {
    var t = T0 + k * step, p = at(t);
    if (Math.abs(t - Math.PI / 2) < step / 2 + 0.01) Z.push(['right-ear', pts.length]);
    if (Math.abs(t - (Math.PI - 0.55)) < step / 2) Z.push(['crown', pts.length]);
    if (Math.abs(t - 3 * Math.PI / 2) < step / 2 + 0.01) Z.push(['left-ear', pts.length]);
    if (Math.abs(t - (Math.PI + 0.55)) < step / 2) Z.push(['left-temple', pts.length]);
    var pt = [p[0], p[1], h(t)];
    // the crown jump: a lip and a short gap right over the top of the head
    if (Math.abs(t - Math.PI) < step * 0.55) { pt[2] += 1.5; pt.push('g'); pts.push(pt); var q = at(t + 0.1); pts.push([q[0], q[1], h(t) - 1.5]); continue; }
    if (Math.abs(t - (Math.PI / 2 + 0.6)) < step / 2) pt.push('b');
    pts.push(pt);
  }
  // the grin: in from the left cheek, dipping toward the chin, out to the right cheek
  Z.push(['grin', pts.length]);
  [[-190, -115, 4], [-130, -78, 3.5], [-65, -55, 3], [0, -48, 3, 'b'], [65, -55, 3], [125, -75, 3.5], [175, -100, 4]].forEach(function (p) { pts.push(p); });
  // down to the chin and the hairpin back onto the jaw
  Z.push(['chin', pts.length]);
  [[168, -62, 4], [122, -20, 3.5], [64, 20, 3], [14, 58, 3], [-5, 98, 3], [10, 128, 3], [45, 122, 3]].forEach(function (p) { pts.push(p); });
  // start on the jaw just after the hairpin
  var s0 = pts.length - 1;
  var order = pts.slice(s0).concat(pts.slice(0, s0));
  var zones = {};
  Z.forEach(function (z, i) { var a = (z[1] - s0 + pts.length) % pts.length, b = i + 1 < Z.length ? (Z[i + 1][1] - s0 + pts.length) % pts.length : (pts.length - s0 + 1) % pts.length; zones[z[0]] = [a, b]; });
  CORE.addCourse({
    id: 'gus-loop', name: 'Gus Loop', tag: 'A face-shaped loop through a giant junk-food feast',
    diff: 3, laps: 3, width: 26, bank: 14, theme: 'diner', cps: 10, cpAnchors: [233, 466, 698, 931, 1164, 1397, 1630, 1863, 2095, 2328], joins: '2026-10-18',
    map: order, zones: zones
  });
})();
