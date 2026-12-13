const canvas = document.querySelector("canvas");
const c = canvas.getContext("2d");

canvas.height = 600;
canvas.width = 600;

const FPS = 60; //u 1 sek 60 frame
const FRAME_INTERVAL = 1000 / FPS;

let lastFrameTime = 0;
let maxPoints = 0;
let points = 0;
let hasWon = false;
let isGameRunning = false;

// igrac
const PLAYER_WIDTH = 0.25 * canvas.width;
const PLAYER_HEIGHT = 0.02 * canvas.height;
const PLAYER_COLOR = "white";
const PLAYER_SPEED = canvas.width / 100;

// cigle
let bricks = [];
const BRICK_COLORS = [
  "rgb(153, 51, 0)",
  "rgb(255, 0, 0)",
  "rgb(255, 153, 204)",
  "rgb(0, 255, 0)",
  "rgb(255, 255, 153)",
];
const BRICK_WIDTH = 27;
const BRICK_HEIGHT = 0.03 * canvas.height;

const VERTICAL_SPACING = 50;
const HORIZONTAL_SPACING = 30;

// lopta
const BALL_SIZE = 0.04 * canvas.height;
const BALL_COLOR = "white";
const BALL_INITIAL_SPEED = canvas.height / 180;
const BALL_MIN_SPEED = canvas.height / 230;
const BALL_MAX_SPEED = canvas.height / 110;

function drawStartScreen() {
  c.fillStyle = "black"; //boja pozadine
  c.fillRect(0, 0, canvas.width, canvas.height); //crtanje canvasa

  // pocetni ekran
  c.fillStyle = "white";
  c.font = "bold 36px Verdana";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("BREAKOUT", canvas.width / 2, canvas.height / 2); // sredina ekrana

  c.font = "italic bold 18px Verdana";
  c.fillText(
    "Press SPACE to begin",
    canvas.width / 2,
    canvas.height / 2 + 36 / 2 + 10 + 18 / 2, // razmak 10px
  );
}

drawStartScreen(); // nacrtaj pocetni ekran

function updateGame(timestamp) {
  // beskoncana petlja da se igra stalno crta
  frameId = requestAnimationFrame(updateGame);

  //za fps - ako nije dovoljno vremena proslo od zadnjeg updatea, preskoci update
  if (timestamp - lastFrameTime < FRAME_INTERVAL) return;
  lastFrameTime = timestamp;

  c.fillStyle = "black";
  c.fillRect(0, 0, canvas.width, canvas.height);

  // bodovi i max bodovi
  c.fillStyle = "white";
  c.font = "bold 36px Helvetica";
  c.textAlign = "left";
  c.textBaseline = "top";
  c.fillText(points, 20, 20);

  c.font = "bold 36px Helvetica";
  c.textAlign = "right";
  c.fillText(maxPoints, canvas.width - 100, 20);

  drawPlayer();
  drawBall();
  updatePlayer();
  updateBall();

  // nacrtaj cigle
  for (const brick of bricks) {
    drawBrick(brick);
  }

  // ako vise nema cigli, pobjeda
  if (bricks.length === 0) {
    hasWon = true;
    gameOver();
  }
}

function startGame() {
  initGame();
  updateGame();
}

// pokretanje igre
window.addEventListener("keydown", (event) => {
  if (event.code === "Space" && !isGameRunning) {
    startGame();
  }
});

// pomak igraca lijevo desno
window.addEventListener("keydown", (event) => {
  if (event.code === "ArrowLeft") {
    // pomak u lijevo nekom brzinom
    player.current_speed = -player.speed;
  }
  if (event.code === "ArrowRight") {
    player.current_speed = player.speed;
  }
});

window.addEventListener("keyup", (event) => {
  // kad se otpusti tipka, zaustavi kretanje
  if (event.code === "ArrowLeft" || event.code === "ArrowRight") {
    player.current_speed = 0;
  }
});

function createPlayer(x, y, width, height, color, speed) {
  return { x, y, width, height, color, speed, current_speed: 0 };
}

function drawPlayer() {
  draw3DBox(player.x, player.y, player.width, player.height, player.color);
}

function updatePlayer() {
  // pomak igraca za neku brzinu (pomicemo za piksel po frameu)
  player.x += player.current_speed;

  if (player.x < 0) player.x = 0; // granice canvasa lijevo

  // granice canvasa desno
  if (player.x + player.width > canvas.width) {
    player.x = canvas.width - player.width;
  }
}

function createBall(
  x,
  y,
  size,
  color,
  startSpeed,
  startDirectionX,
  minSpeed,
  maxSpeed,
) {
  return {
    x,
    y,
    size,
    color,
    velocity: { x: startSpeed * startDirectionX, y: -startSpeed },
    minSpeed,
    maxSpeed,
  };
}

function drawBall() {
  draw3DBox(ball.x, ball.y, ball.size, ball.size, ball.color);
}

function updateBall() {
  ball.x += ball.velocity.x;
  ball.y += ball.velocity.y;

  checkBallCollision();
}

function checkBallCollision() {
  const ballSize = ball.size;
  // lopta udarila u ciglu
  let hitBrick = null;
  for (const brick of bricks) {
    if (
      !checkOverlap(
        ball.x,
        ball.y,
        ballSize,
        ballSize,
        brick.x,
        brick.y,
        brick.width,
        brick.height,
      )
    ) {
      continue;
    }

    const overlap = getOverlapDimensions(
      ball.x,
      ball.y,
      ballSize,
      ballSize,
      brick.x,
      brick.y,
      brick.width,
      brick.height,
    );

    // odbij se u suprotnom smjeru
    if (overlap.x < overlap.y) ball.velocity.x = -ball.velocity.x;
    else ball.velocity.y = -ball.velocity.y;

    // kut cigle - nasumicna brzina
    const isCornerHit = Math.abs(overlap.x - overlap.y) < 15; // odokativno
    if (isCornerHit) {
      // povecanje brzine
      let speedBonus = 0;
      if (bricks.length < 40) speedBonus = 0.2;
      if (bricks.length < 30) speedBonus = 0.3;
      if (bricks.length < 20) speedBonus = 0.4;
      if (bricks.length < 10) speedBonus = 0.6;
      if (bricks.length < 3) speedBonus = 0.9;

      const newSpeed =
        Math.random() * (ball.maxSpeed - ball.minSpeed) +
        ball.minSpeed +
        speedBonus * ball.maxSpeed;

      const currentSpeed = Math.hypot(ball.velocity.x, ball.velocity.y);
      ball.velocity.x = (ball.velocity.x / currentSpeed) * newSpeed;
      ball.velocity.y = (ball.velocity.y / currentSpeed) * newSpeed;
    }

    hitBrick = brick;
  }

  if (hitBrick) {
    // pogodenu ciglu micemo
    bricks = bricks.filter((brick) => brick !== hitBrick);
    points++;
  }

  // rubovi canvasa
  if (ball.x < 0) {
    ball.x = 0;
    ball.velocity.x = -ball.velocity.x;
  }
  if (ball.x + ballSize > canvas.width) {
    ball.x = canvas.width - ballSize;
    ball.velocity.x = -ball.velocity.x;
  }
  if (ball.y < 0) {
    ball.y = 0;
    ball.velocity.y = -ball.velocity.y;
  }

  // igrac
  if (
    checkOverlap(
      ball.x,
      ball.y,
      ballSize,
      ballSize,
      player.x,
      player.y,
      player.width,
      player.height,
    )
  ) {
    // koliko se preklapaju po x i y osi (da se zna u kojem smjeru odbiti)
    const overlap = getOverlapDimensions(
      ball.x,
      ball.y,
      ballSize,
      ballSize,
      player.x,
      player.y,
      player.width,
      player.height,
    );

    //centar lopte i igraca
    const ballCenterX = ball.x + ballSize / 2;
    const ballCenterY = ball.y + ballSize / 2;
    const playerCenterX = player.x + player.width / 2;
    const playerCenterY = player.y + player.height / 2;

    if (overlap.x < overlap.y) {
      // udarac sa strane, promijeni smjer brzine
      ball.velocity.x = -ball.velocity.x;
      // ako pogodimo palicu
      if (ballCenterX < playerCenterX) ball.x = player.x - ballSize;
      else ball.x = player.x + player.width;
    } else {
      // udarac odozgo
      ball.velocity.y = -ball.velocity.y;
      if (ballCenterY < playerCenterY) ball.y = player.y - ballSize;
      else ball.y = player.y + player.height;
    }
  }

  // dno canvasa
  if (ball.y > canvas.height) gameOver();
}

function createBrick(x, y, width, height, color) {
  return { x, y, width, height, color };
}
function drawBrick(brick) {
  draw3DBox(brick.x, brick.y, brick.width, brick.height, brick.color);
}
function fillQuad(x1, y1, x2, y2, x3, y3, x4, y4, fillColor) {
  c.fillStyle = fillColor;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.lineTo(x3, y3);
  c.lineTo(x4, y4);
  c.closePath();
  c.fill();
}

// 3d efekt
function draw3DBox(x, y, width, height, color) {
  const bevel = Math.min(4, width / 4, height / 4);

  const right = x + width;
  const bottom = y + height;

  c.fillStyle = color;
  c.fillRect(x, y, width, height);

  fillQuad(
    x,
    y,
    right,
    y,
    right - bevel,
    y + bevel,
    x + bevel,
    y + bevel,
    "rgba(255, 255, 255, 0.7)",
  );

  fillQuad(
    x,
    y,
    x + bevel,
    y + bevel,
    x + bevel,
    bottom - bevel,
    x,
    bottom,
    "rgba(255, 255, 255, 0.4)",
  );

  fillQuad(
    right,
    y,
    right,
    bottom,
    right - bevel,
    bottom - bevel,
    right - bevel,
    y + bevel,
    "rgba(0, 0, 0, 0.3)",
  );

  fillQuad(
    x,
    bottom,
    x + bevel,
    bottom - bevel,
    right - bevel,
    bottom - bevel,
    right,
    bottom,
    "rgba(0, 0, 0, 0.5)",
  );
}

function checkOverlap(x1, y1, width1, height1, x2, y2, width2, height2) {
  return (
    x1 + width1 > x2 &&
    x1 < x2 + width2 &&
    y1 + height1 > y2 &&
    y1 < y2 + height2
  );
}

function getOverlapDimensions(
  x1,
  y1,
  width1,
  height1,
  x2,
  y2,
  width2,
  height2,
) {
  return {
    x: Math.min(x1 + width1 - x2, x2 + width2 - x1),
    y: Math.min(y1 + height1 - y2, y2 + height2 - y1),
  };
}

// funkcija za inicijalizaciju igre
function initGame() {
  frameId = null;
  maxPoints = window.localStorage.getItem("points") || 0;
  points = 0;
  hasWon = false;
  bricks = [];

  player = createPlayer(
    canvas.width / 2 - PLAYER_WIDTH / 2,
    canvas.height - VERTICAL_SPACING,
    PLAYER_WIDTH,
    PLAYER_HEIGHT,
    PLAYER_COLOR,
    PLAYER_SPEED,
  );

  ball = createBall(
    canvas.width / 2 - BALL_SIZE / 2,
    canvas.height - VERTICAL_SPACING - BALL_SIZE,
    BALL_SIZE,
    BALL_COLOR,
    BALL_INITIAL_SPEED,
    Math.random() < 0.5 ? -1 : 1,
    BALL_MIN_SPEED,
    BALL_MAX_SPEED,
  );

  const BRICK_ROWS = 5;
  const BRICK_COLUMNS = 10;
  const BRICKS_START_X = 30;

  for (let row = 0; row < BRICK_ROWS; row++) {
    for (let column = 0; column < BRICK_COLUMNS; column++) {
      bricks.push(
        createBrick(
          BRICKS_START_X + column * (BRICK_WIDTH + HORIZONTAL_SPACING),
          VERTICAL_SPACING * row + 100 - BRICK_HEIGHT,
          BRICK_WIDTH,
          BRICK_HEIGHT,
          BRICK_COLORS[row],
        ),
      );
    }
  }
}

function gameOver() {
  cancelAnimationFrame(frameId);
  isGameRunning = false;
  if (hasWon) points++;
  if (points > maxPoints) window.localStorage.setItem("points", points);

  if (hasWon) {
    c.fillStyle = "yellow";
    c.font = "bold 40px Helvetica";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("YOU WON!", canvas.width / 2, canvas.height / 2);
  } else {
    c.fillStyle = "yellow";
    c.font = "bold 40px Helvetica";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("GAME OVER", canvas.width / 2, canvas.height / 2);
  }

  c.font = "italic bold 18px Helvetica";
  c.fillText(
    "Press SPACE to restart",
    canvas.width / 2,
    canvas.height / 2 + 40 / 2 + 10 + 18 / 2,
  );
}
