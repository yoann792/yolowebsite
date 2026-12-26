/** The hosts of the show, drawn from the waist up around the base of their neck. */
import type { Who } from './shows';

type Pen = CanvasRenderingContext2D;
type Point = [x: number, y: number];

export interface Pose {
  /** How far the mouth is open, from 0 to 1 */
  talk: number;
  /** -1 looks left, 1 looks right */
  gaze: number;
  blink: boolean;
  time: number;
  /** Where the hands are, from the neck. Missing: on the desk */
  left?: Point;
  right?: Point;
  /** Barb answers the phone */
  phone?: boolean;
  /** -1 leans left, 1 leans right */
  lean: number;
}

const INK = '#1b0f2e';

function shape(pen: Pen, fill: string | CanvasGradient, draw: () => void, line = 3) {
  pen.beginPath();
  draw();
  pen.fillStyle = fill;
  pen.fill();
  if (!line) return;
  pen.lineWidth = line;
  pen.strokeStyle = INK;
  pen.stroke();
}

const poly = (pen: Pen, ...points: Point[]) => {
  points.forEach(([x, y], index) => (index ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.closePath();
};

const oval = (pen: Pen, x: number, y: number, rx: number, ry = rx, turn = 0) => {
  pen.moveTo(x + rx * Math.cos(turn), y + rx * Math.sin(turn));
  pen.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
};

/** Shoulder, elbow, hand: the elbow goes where two arms of the same length meet. */
function arm(pen: Pen, side: 1 | -1, hand: Point, sleeve: string, shade: string, skin: string, cuff: string) {
  const [sx, sy] = [side * 68, 34];
  const [hx, hy] = hand;
  const span = Math.min(Math.hypot(hx - sx, hy - sy), 148);
  const bend = Math.sqrt(Math.max(0, 76 * 76 - (span / 2) ** 2));
  const angle = Math.atan2(hy - sy, hx - sx);
  // Down and outwards
  const [nx, ny] = [-Math.sin(angle) * -side * bend, Math.cos(angle) * -side * bend];
  const flip = ny < 0 ? -1 : 1;
  const [ex, ey] = [(sx + hx) / 2 + nx * flip, (sy + hy) / 2 + ny * flip];
  const path = () => {
    pen.beginPath();
    pen.moveTo(sx, sy);
    pen.lineTo(ex, ey);
    pen.lineTo(hx, hy);
    pen.stroke();
  };
  pen.lineCap = pen.lineJoin = 'round';
  for (const [color, width] of [[INK, 40], [sleeve, 34]] as const) {
    pen.strokeStyle = color;
    pen.lineWidth = width;
    path();
  }
  pen.strokeStyle = shade;
  pen.lineWidth = 3;
  pen.beginPath();
  pen.moveTo(ex - 9, ey - 8);
  pen.lineTo(ex + 5, ey + 3);
  pen.stroke();
  // The hand goes on in the direction of the forearm.
  pen.save();
  pen.translate(hx, hy);
  pen.rotate(Math.atan2(hy - ey, hx - ex));
  shape(pen, cuff, () => pen.roundRect(-3, -17, 12, 34, 4));
  shape(pen, skin, () => pen.roundRect(9, -13, 26, 26, 11));
  shape(pen, skin, () => pen.roundRect(26, -11, 22, 9, 4.5));
  shape(pen, skin, () => pen.roundRect(28, -2, 14, 8, 4));
  shape(pen, skin, () => oval(pen, 17, side * -13, 5, 9, side * 0.5));
  pen.fillStyle = skin;
  pen.fillRect(22, -8, 9, 14);
  pen.restore();
}

function eyes(pen: Pen, { gaze, blink }: Pose, y: number, iris: string, skin: string, lid: number) {
  for (const side of [-1, 1]) {
    const x = side * 14.5;
    if (blink) {
      pen.beginPath();
      pen.arc(x, y - 2, 8, 0.2, Math.PI - 0.2);
      pen.lineWidth = 3;
      pen.strokeStyle = INK;
      pen.stroke();
      continue;
    }
    shape(pen, '#fff', () => oval(pen, x, y, 9, 8.5), 2.4);
    pen.save();
    pen.beginPath();
    oval(pen, x, y, 8.4, 7.9);
    pen.clip();
    shape(pen, iris, () => oval(pen, x + gaze * 4, y + 0.6, 4.6), 0);
    shape(pen, INK, () => oval(pen, x + gaze * 4, y + 0.6, 2.5), 0);
    shape(pen, '#fff', () => oval(pen, x + gaze * 4 - 1.6, y - 1.4, 1.3), 0);
    if (lid) {
      shape(pen, skin, () => pen.rect(x - 12, y - 12, 24, 12 - 8 + lid), 0);
      pen.fillStyle = INK;
      pen.fillRect(x - 12, y - 8 + lid, 24, 2.4);
    }
    pen.restore();
  }
}

function mouth(pen: Pen, y: number, talk: number, wide: number, lips: string | null, smile: number) {
  const open = talk * 13;
  pen.lineCap = 'round';
  if (open < 1.5 && !smile) {
    pen.beginPath();
    pen.moveTo(-wide * 0.7, y);
    pen.quadraticCurveTo(0, y - 1, wide * 0.7, y + 1);
    pen.lineWidth = lips ? 6 : 3;
    pen.strokeStyle = lips ?? INK;
    pen.stroke();
    pen.lineWidth = 2;
    pen.strokeStyle = INK;
    pen.stroke();
    return;
  }
  const outline = () => {
    pen.moveTo(-wide, y - smile);
    pen.quadraticCurveTo(0, y + smile * 0.4 - 1, wide, y - smile);
    pen.quadraticCurveTo(wide * 0.75, y + 7 + open, 0, y + 7 + open);
    pen.quadraticCurveTo(-wide * 0.75, y + 7 + open, -wide, y - smile);
  };
  shape(pen, '#6d1030', outline, lips ? 7 : 5);
  if (lips) {
    pen.strokeStyle = lips;
    pen.lineWidth = 4;
    pen.stroke();
  }
  pen.save();
  pen.beginPath();
  outline();
  pen.clip();
  shape(pen, '#fff', () => pen.rect(-wide, y - smile - 2, wide * 2, 8 + smile), 0);
  shape(pen, '#ff6f8d', () => oval(pen, 0, y + 11 + open, wide * 0.6, 6), 0);
  pen.restore();
}

function rick(pen: Pen, pose: Pose) {
  const SKIN = '#f2a266';
  const TAN = '#cf7a45';
  const HAIR = '#ffd14a';
  const GOLD = '#d99a1c';
  const SUIT = '#17a6a0';
  const DARK = '#0c6f77';
  // The back of the mullet
  shape(pen, GOLD, () => {
    pen.moveTo(-36, -80);
    pen.bezierCurveTo(-52, -40, -46, -6, -52, 12);
    pen.quadraticCurveTo(-28, 20, -14, 4);
    pen.lineTo(14, 4);
    pen.quadraticCurveTo(28, 20, 52, 12);
    pen.bezierCurveTo(46, -6, 52, -40, 36, -80);
  });
  shape(pen, TAN, () => pen.roundRect(-16, -34, 32, 50, 8));
  shape(pen, SUIT, () => {
    pen.moveTo(-20, 0);
    pen.bezierCurveTo(-44, 4, -72, 2, -92, 18);
    pen.bezierCurveTo(-98, 40, -86, 60, -82, 90);
    pen.lineTo(-74, 230);
    pen.lineTo(74, 230);
    pen.lineTo(82, 90);
    pen.bezierCurveTo(86, 60, 98, 40, 92, 18);
    pen.bezierCurveTo(72, 2, 44, 4, 20, 0);
  });
  shape(pen, '#ffd9ec', () => poly(pen, [-20, -2], [20, -2], [6, 112], [-6, 112]));
  // A tie that only 1994 could make
  pen.save();
  pen.beginPath();
  poly(pen, [-7, 10], [7, 10], [12, 84], [0, 100], [-12, 84]);
  pen.clip();
  pen.fillStyle = '#5b2bd0';
  pen.fillRect(-20, 0, 40, 110);
  for (let i = 0; i < 6; i++) {
    pen.fillStyle = ['#ffe11a', '#ff2d9b', '#14f1ff'][i % 3];
    pen.beginPath();
    if (i % 2) poly(pen, [-9 + i, 18 + i * 14], [3 + i, 15 + i * 14], [i - 2, 26 + i * 14]);
    else oval(pen, i * 2 - 5, 22 + i * 14, 4.5);
    pen.fill();
  }
  pen.restore();
  shape(pen, '#5b2bd0', () => poly(pen, [-8, 4], [8, 4], [6, 16], [-6, 16]));
  for (const side of [-1, 1]) {
    shape(pen, '#fff0f8', () => poly(pen, [0, 6], [side * 20, -8], [side * 27, 8], [side * 13, 22]));
    shape(pen, DARK, () => poly(pen, [side * 22, 0], [side * 44, 22], [side * 34, 34], [side * 42, 44], [side * 4, 122], [side * 10, 60]));
    shape(pen, '#ffd14a', () => oval(pen, side * 20, 142, 5), 2);
  }
  shape(pen, '#ff2d9b', () => poly(pen, [42, 62], [64, 62], [58, 48], [52, 58], [46, 47]), 2.4);

  // The head
  for (const side of [-1, 1]) shape(pen, SKIN, () => oval(pen, side * 37, -58, 7, 10));
  shape(pen, SKIN, () => {
    pen.moveTo(-36, -84);
    pen.bezierCurveTo(-39, -50, -35, -28, -20, -16);
    pen.quadraticCurveTo(0, -6, 20, -16);
    pen.bezierCurveTo(35, -28, 39, -50, 36, -84);
    pen.bezierCurveTo(28, -104, -28, -104, -36, -84);
  });
  shape(pen, '#ff8a6a66', () => {
    oval(pen, -24, -46, 8, 5);
    oval(pen, 24, -46, 8, 5);
  }, 0);
  eyes(pen, pose, -64, '#2a7fd6', SKIN, 0);
  pen.lineWidth = 6;
  pen.strokeStyle = GOLD;
  pen.lineCap = 'round';
  const lift = pose.talk * 4 + 1;
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.moveTo(side * 6, -77 - lift * 0.4);
    pen.quadraticCurveTo(side * 15, -84 - lift, side * 25, -77 - lift);
    pen.stroke();
  }
  pen.beginPath();
  pen.moveTo(-1, -62);
  pen.quadraticCurveTo(9, -48, -3, -47);
  pen.lineWidth = 3;
  pen.strokeStyle = TAN;
  pen.stroke();
  mouth(pen, -31, pose.talk, 17, null, 4);
  shape(pen, GOLD, () => {
    pen.moveTo(0, -43);
    pen.bezierCurveTo(12, -47, 20, -40, 23, -33);
    pen.quadraticCurveTo(10, -37, 0, -36);
    pen.quadraticCurveTo(-10, -37, -23, -33);
    pen.bezierCurveTo(-20, -40, -12, -47, 0, -43);
  }, 2.4);
  // The wave on top
  shape(pen, HAIR, () => {
    pen.moveTo(-40, -66);
    pen.bezierCurveTo(-52, -96, -44, -126, -14, -130);
    pen.bezierCurveTo(12, -142, 48, -128, 46, -98);
    pen.bezierCurveTo(46, -84, 42, -76, 39, -66);
    pen.bezierCurveTo(36, -80, 32, -90, 20, -92);
    pen.bezierCurveTo(0, -86, -20, -88, -30, -94);
    pen.bezierCurveTo(-34, -84, -37, -76, -40, -66);
  });
  pen.strokeStyle = GOLD;
  pen.lineWidth = 3;
  for (const [a, b] of [[-28, -104], [-12, -101], [6, -100]] as const) {
    pen.beginPath();
    pen.moveTo(a, b);
    pen.bezierCurveTo(a + 2, b - 14, a + 20, b - 20, a + 34, b - 10);
    pen.stroke();
  }
  pen.strokeStyle = '#fff6c4';
  pen.beginPath();
  pen.moveTo(-34, -106);
  pen.quadraticCurveTo(-30, -120, -14, -122);
  pen.stroke();

  arm(pen, -1, pose.left ?? [-52, 160], SUIT, DARK, SKIN, '#ffd9ec');
  arm(pen, 1, pose.right ?? [52, 160], SUIT, DARK, SKIN, '#ffd9ec');
}

const CURLS: [number, number, number][] = [
  [-44, -96, 20], [-52, -70, 20], [-52, -42, 19], [-46, -16, 18], [-24, -116, 21], [4, -122, 22], [30, -112, 21], [48, -92, 20], [54, -66, 20], [53, -38, 19], [46, -14, 18],
];

function barb(pen: Pen, pose: Pose) {
  const SKIN = '#ffd9bd';
  const ROSE = '#e5a184';
  const HAIR = '#b5401f';
  const DARK = '#7c2312';
  const SUIT = '#f0308f';
  const SHADE = '#a3126b';
  // A perm: the outline of all the curls first, then the curls
  pen.fillStyle = INK;
  for (const [x, y, r] of CURLS) {
    pen.beginPath();
    oval(pen, x, y, r + 3);
    pen.fill();
  }
  pen.fillStyle = HAIR;
  for (const [x, y, r] of CURLS) {
    pen.beginPath();
    oval(pen, x, y, r);
    pen.fill();
  }
  pen.fillRect(-46, -110, 92, 100);
  pen.lineWidth = 3;
  pen.strokeStyle = DARK;
  for (const [x, y, r] of CURLS) {
    pen.beginPath();
    pen.arc(x, y, r * 0.55, 0.4, 3.6);
    pen.stroke();
  }
  shape(pen, ROSE, () => pen.roundRect(-13, -30, 26, 46, 8));
  shape(pen, SUIT, () => {
    pen.moveTo(-18, 2);
    pen.bezierCurveTo(-40, 2, -70, -6, -92, 14);
    pen.bezierCurveTo(-96, 40, -80, 60, -76, 90);
    pen.lineTo(-66, 230);
    pen.lineTo(66, 230);
    pen.lineTo(76, 90);
    pen.bezierCurveTo(80, 60, 96, 40, 92, 14);
    pen.bezierCurveTo(70, -6, 40, 2, 18, 2);
  });
  shape(pen, '#1fd1c4', () => poly(pen, [-18, 0], [18, 0], [0, 84]));
  for (const side of [-1, 1]) {
    shape(pen, SHADE, () => {
      pen.moveTo(side * 17, 0);
      pen.quadraticCurveTo(side * 48, 20, side * 40, 50);
      pen.lineTo(0, 106);
      pen.quadraticCurveTo(side * 10, 50, side * 17, 0);
    });
    shape(pen, '#ffe11a', () => oval(pen, side * 18, 128, 6), 2.4);
  }
  for (let i = -3; i <= 3; i++) shape(pen, '#fff', () => oval(pen, i * 7, 14 - Math.abs(i) * 4.4, 4.2), 1.6);
  shape(pen, '#ffe11a', () => {
    for (let i = 0; i < 10; i++) {
      const [r, a] = [i % 2 ? 5 : 11, (i / 10) * Math.PI * 2 - Math.PI / 2];
      pen[i ? 'lineTo' : 'moveTo'](56 + r * Math.cos(a), 40 + r * Math.sin(a));
    }
    pen.closePath();
  }, 2.4);

  shape(pen, SKIN, () => {
    pen.moveTo(-34, -80);
    pen.bezierCurveTo(-36, -46, -30, -26, -12, -14);
    pen.quadraticCurveTo(0, -8, 12, -14);
    pen.bezierCurveTo(30, -26, 36, -46, 34, -80);
    pen.bezierCurveTo(26, -100, -26, -100, -34, -80);
  });
  shape(pen, '#ff5f8a77', () => {
    oval(pen, -24, -42, 9, 6, -0.4);
    oval(pen, 24, -42, 9, 6, 0.4);
  }, 0);
  eyes(pen, pose, -61, '#2f8f4e', '#8fd0e8', 7.4);
  pen.beginPath();
  pen.moveTo(1, -56);
  pen.quadraticCurveTo(7, -45, -2, -44);
  pen.lineWidth = 2.6;
  pen.strokeStyle = ROSE;
  pen.stroke();
  mouth(pen, -29, pose.talk * 0.45, 11, '#d1124f', 0);
  // The glasses
  pen.lineWidth = 7;
  pen.strokeStyle = INK;
  const frames = () => {
    pen.beginPath();
    for (const side of [-1, 1]) pen.roundRect(side * 16 - 14, -76, 28, 27, 10);
    pen.moveTo(-3, -66);
    pen.quadraticCurveTo(0, -69, 3, -66);
    pen.stroke();
  };
  frames();
  pen.lineWidth = 3.4;
  pen.strokeStyle = '#ff9d1a';
  frames();
  pen.fillStyle = 'rgb(255 255 255 / 0.25)';
  pen.beginPath();
  poly(pen, [-24, -74], [-16, -74], [-24, -56], [-29, -58]);
  poly(pen, [8, -74], [16, -74], [8, -56], [3, -58]);
  pen.fill();
  // The fringe
  for (const [x, y, r] of [[-24, -97, 14], [-6, -101, 15], [14, -100, 14], [28, -92, 12]] as const) {
    shape(pen, HAIR, () => oval(pen, x, y, r), 3);
    pen.strokeStyle = DARK;
    pen.beginPath();
    pen.arc(x, y, r * 0.5, 0.4, 3.6);
    pen.stroke();
  }
  for (const side of [-1, 1]) {
    const swing = Math.sin(pose.time * 3 + side) * 2;
    shape(pen, '#14f1ff', () => poly(pen, [side * 38, -34], [side * 38 + 9 + swing, -12], [side * 38 - 9 + swing, -12]), 2.4);
  }

  arm(pen, 1, pose.right ?? [46, 164], SUIT, SHADE, SKIN, '#1fd1c4');
  if (pose.phone) {
    pen.save();
    pen.translate(-46, -44);
    pen.rotate(0.22);
    shape(pen, '#e3202c', () => {
      pen.moveTo(8, -40);
      pen.quadraticCurveTo(-28, 0, 8, 40);
      pen.lineTo(20, 34);
      pen.quadraticCurveTo(22, 20, 6, 18);
      pen.quadraticCurveTo(-6, 0, 6, -18);
      pen.quadraticCurveTo(22, -20, 20, -34);
      pen.closePath();
    });
    pen.restore();
  }
  arm(pen, -1, pose.phone ? [-64, -18] : (pose.left ?? [-46, 164]), SUIT, SHADE, SKIN, '#1fd1c4');
}

/** Behind a blind, so that nobody can tell who it is */
function shadow(pen: Pen) {
  pen.fillStyle = '#05060f';
  pen.beginPath();
  pen.ellipse(0, -58, 36, 45, 0, 0, Math.PI * 2);
  pen.fill();
  pen.fillRect(-16, -30, 32, 50);
  pen.beginPath();
  pen.moveTo(-18, 0);
  pen.bezierCurveTo(-60, 10, -96, 14, -108, 70);
  pen.lineTo(-116, 240);
  pen.lineTo(116, 240);
  pen.lineTo(108, 70);
  pen.bezierCurveTo(96, 14, 60, 10, 18, 0);
  pen.fill();
}

export function drawPerson(pen: Pen, who: Who, x: number, y: number, scale: number, pose: Pose) {
  pen.save();
  pen.translate(x, y + Math.sin(pose.time * 1.7 + (who === 'R' ? 0 : 2)) * 1.6 * scale - pose.talk * (who === 'R' ? 3 : 0) * scale);
  pen.scale(scale, scale);
  pen.rotate(pose.lean * 0.05);
  pen.lineJoin = 'round';
  if (who === 'R') rick(pen, pose);
  else if (who === 'B') barb(pen, pose);
  else shadow(pen);
  pen.restore();
}
