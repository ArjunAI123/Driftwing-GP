var P = CORE.KIT.path(0, 0, 60, 0);
P.straight(40).boost(50).straight(90); mark(P, 'rope-bridge');
P.open().straight(70, -3).straight(70, 3); P.open(false); mark(P, 'islands');
P.straight(40, 1).gap(32, -3).straight(50).turn(90, 75, -1).straight(30, 1).gap(32, -3).straight(60, -1); mark(P, 'minaret');
P.turn(-90, 55, -5).turn(-90, 55, -5).turn(-90, 55, -5).turn(-90, 55, -5).turn(-90, 55, -5).turn(-90, 55, -5); mark(P, 'balloons');
P.straight(277, 6).turn(-90, 80, 3); mark(P, 'high-road');
P.straight(150, 5).turn(-25, 140, 2).turn(50, 140, 4).turn(-25, 140, 2).open().straight(140, 3).straight(120, 4); P.open(false); mark(P, 'home');
P.turn(-90, 80, 3).turn(-90, 80, 4);
P.straight(100, 0);
