var P = CORE.KIT.path(0, 0, 4, 0);
P.straight(50).boost(50).straight(40); mark(P, 'coin-slot');
P.straight(120); mark(P, 'pinball');
P.turn(90, 70, 1).turn(-35, 70, 2).turn(70, 70, 3).turn(-70, 70, 3).turn(35, 70, 2).straight(40, 2).gap(28, -3).straight(50, -1); mark(P, 'joystick');
P.turn(-90, 58, 5).turn(-90, 62, 5).turn(-90, 67, 5).turn(-90, 72, 5); mark(P, 'pixel-city');
P.straight(60, -2).turn(90, 80, -2); mark(P, 'west');
P.straight(80, -2).turn(-20, 120).turn(40, 120, -2).turn(-20, 120).straight(80, -3); mark(P, 'arcade-row');
P.turn(90, 80, -2).straight(100, -3).turn(25, 110, -2).turn(-50, 110, -2).turn(25, 110, -1).straight(124, -2); mark(P, 'home');
P.turn(90, 80, 0).straight(68, 0);
