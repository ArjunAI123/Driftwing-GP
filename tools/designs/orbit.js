var P = CORE.KIT.path(0, 0, 40, 0);
P.straight(60).boost(50).straight(70); mark(P, 'solar-truss');
P.turn(90, 90, 2).straight(170, 4).turn(90, 90, 2); mark(P, 'habitat-ring');
P.turn(-90, 70, 5).turn(-90, 74, 5).turn(-90, 78, 5).turn(-90, 82, 5); mark(P, 'module-jump');
P.straight(50, 2).gap(34, -3).straight(60, -1); mark(P, 'asteroids');
P.turn(40, 100, 1).turn(-80, 100, 1).turn(80, 100, 1).turn(-40, 100, 1).straight(40, 2); mark(P, 'zero-g');
P.panel(30, 4).glide(240, -22); mark(P, 'tether');
P.straight(60, -2).turn(90, 90, -4).straight(160, -10); mark(P, 'docking');
P.turn(90, 90, -2).straight(200, 1).turn(30, 200, 1).turn(-30, 200, 1).straight(320, 1);
