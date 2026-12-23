import { COLS, Game, MAZE, ROWS, VECTORS, tileAt, type Ghost } from './engine';

const TILE = 16;
const HUD = 24;
export const WIDTH = COLS * TILE;
export const HEIGHT = ROWS * TILE + HUD;

const FONT = '8px "Press Start 2P", monospace';
const COLORS = {
  screen: '#050507',
  wall: '#2f6bff',
  wallWon: '#fff6dc',
  door: '#ff9d8a',
  dot: '#ffe9bd',
  player: '#ffd21f',
  ghosts: ['#ff4b33', '#35d0ba', '#ff9f1c'],
  scared: '#3350e8',
  text: '#fff6dc',
};

type Ctx = CanvasRenderingContext2D;
const center = (n: number) => n * TILE + TILE / 2;

export function draw(ctx: Ctx, game: Game, time: number) {
  ctx.fillStyle = COLORS.screen;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawHud(ctx, game);

  ctx.save();
  ctx.translate(0, HUD);
  drawMaze(ctx, game);
  drawDots(ctx, game, time);
  if (game.phase !== 'won') {
    if (game.phase !== 'dying') game.ghosts.forEach((g) => drawGhost(ctx, g, game, time));
    if (game.phase !== 'over') drawPlayer(ctx, game, time);
  }
  drawMessage(ctx, game, time);
  ctx.restore();
}

function drawHud(ctx: Ctx, game: Game) {
  ctx.font = FONT;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'left';
  ctx.fillText(String(game.score).padStart(5, '0'), 6, HUD / 2 + 2);
  ctx.fillStyle = COLORS.player;
  for (let i = 0; i < game.lives; i++) {
    ctx.beginPath();
    const x = WIDTH - 12 - i * 14;
    ctx.moveTo(x, HUD / 2);
    ctx.arc(x, HUD / 2, 5, Math.PI * 1.2, Math.PI * 0.8);
    ctx.fill();
  }
}

function drawMaze(ctx: Ctx, game: Game) {
  const blink = game.phase === 'won' && Math.floor(game.phaseTime * 6) % 2 === 0;
  const path = new Path2D();
  const solid = new Path2D();
  const isWall = (x: number, y: number) => x < COLS && y < ROWS && tileAt(x, y) === '#';
  MAZE.forEach((row, y) =>
    [...row].forEach((tile, x) => {
      if (tile !== '#') return;
      path.moveTo(center(x), center(y));
      path.lineTo(center(x), center(y));
      if (isWall(x + 1, y)) {
        path.moveTo(center(x), center(y));
        path.lineTo(center(x + 1), center(y));
      }
      if (isWall(x, y + 1)) {
        path.moveTo(center(x), center(y));
        path.lineTo(center(x), center(y + 1));
      }
      if (isWall(x + 1, y) && isWall(x, y + 1) && isWall(x + 1, y + 1)) {
        solid.rect(center(x), center(y), TILE, TILE);
      }
    }),
  );
  // A thick line with a thinner dark one on top gives the double outline.
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = blink ? COLORS.wallWon : COLORS.wall;
  ctx.lineWidth = 8;
  ctx.stroke(path);
  ctx.strokeStyle = COLORS.screen;
  ctx.lineWidth = 5;
  ctx.stroke(path);
  ctx.fillStyle = COLORS.screen;
  ctx.fill(solid);

  const doorY = MAZE.findIndex((row) => row.includes('-'));
  const doorX = MAZE[doorY].indexOf('-');
  ctx.fillStyle = COLORS.door;
  ctx.fillRect(doorX * TILE - 3, center(doorY) - 1, TILE + 6, 2);
}

function drawDots(ctx: Ctx, game: Game, time: number) {
  ctx.fillStyle = COLORS.dot;
  for (const [key, kind] of game.dots) {
    const pulse = 4 + Math.sin(time * 6);
    ctx.beginPath();
    ctx.arc(center(key % COLS), center(Math.floor(key / COLS)), kind === 'power' ? pulse : 1.6, 0, 7);
    ctx.fill();
  }
}

function drawPlayer(ctx: Ctx, game: Game, time: number) {
  const { x, y } = Game.position(game.player);
  const [dx, dy] = VECTORS[game.player.dir];
  let mouth = game.player.moving ? Math.abs(Math.sin(time * 14)) * 0.9 : 0.45;
  if (game.phase === 'dying') mouth = Math.min(Math.PI, 0.4 + game.phaseTime * 3.2);
  if (mouth >= Math.PI) return;
  ctx.save();
  ctx.translate(center(x), center(y));
  ctx.rotate(Math.atan2(dy, dx));
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(-1.5, 0);
  ctx.arc(0, 0, 6.8, mouth, Math.PI * 2 - mouth);
  ctx.fill();
  ctx.restore();
}

function drawGhost(ctx: Ctx, ghost: Ghost, game: Game, time: number) {
  const { x, y } = Game.position(ghost);
  const ending = game.scaredTime < 1.8 && Math.floor(time * 7) % 2 === 0;
  ctx.save();
  ctx.translate(center(x), center(y));
  ctx.fillStyle = ghost.scared ? (ending ? COLORS.text : COLORS.scared) : COLORS.ghosts[ghost.id];
  ctx.beginPath();
  ctx.arc(0, -0.5, 6.5, Math.PI, 0);
  ctx.lineTo(6.5, 6.5);
  const sway = Math.sin(time * 10) * 0.8;
  for (let i = 0; i < 3; i++) {
    const right = 6.5 - (i * 13) / 3;
    ctx.quadraticCurveTo(right - 13 / 6 + sway, 3, right - 13 / 3, 6.5);
  }
  ctx.fill();

  const [dx, dy] = VECTORS[ghost.dir];
  for (const side of [-2.7, 2.7]) {
    ctx.fillStyle = ghost.scared ? COLORS.dot : '#fff';
    ctx.beginPath();
    ctx.arc(side, -1.5, ghost.scared ? 1.1 : 2.2, 0, 7);
    ctx.fill();
    if (ghost.scared) continue;
    ctx.fillStyle = '#10153a';
    ctx.beginPath();
    ctx.arc(side + dx, -1.5 + dy, 1.1, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

function drawMessage(ctx: Ctx, game: Game, time: number) {
  const lines: Partial<Record<Game['phase'], string[]>> = {
    attract: ['MANGE TOUT', 'POUR ENTRER', '', 'APPUIE POUR JOUER'],
    ready: ['GO !'],
    over: ['GAME OVER', '', 'APPUIE POUR REJOUER'],
    won: ['BIENVENUE !'],
  };
  const text = lines[game.phase];
  if (!text) return;
  const height = text.length * 14 + 16;
  const top = (ROWS * TILE - height) / 2;
  const width = Math.max(...text.map((line) => line.length)) * 8 + 22;
  ctx.fillStyle = COLORS.screen;
  ctx.strokeStyle = COLORS.player;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect((WIDTH - width) / 2, top, width, height, 5);
  ctx.fill();
  ctx.stroke();
  ctx.font = FONT;
  ctx.textAlign = 'center';
  text.forEach((line, i) => {
    const prompt = line.startsWith('APPUIE');
    if (prompt && Math.floor(time * 2) % 2) return;
    ctx.fillStyle = prompt ? COLORS.player : COLORS.text;
    ctx.fillText(line, WIDTH / 2, top + 16 + i * 14);
  });
}
