(function () {
  var canvas = document.getElementById('gameCanvas');
  var ctx = canvas.getContext('2d');
  var W = canvas.width;
  var H = canvas.height;

  var scoreEl = document.getElementById('score');
  var timerEl = document.getElementById('timer');
  var livesEl = document.getElementById('lives');
  var overlay = document.getElementById('overlay');
  var overlayTitle = document.getElementById('overlay-title');
  var overlayMsg = document.getElementById('overlay-msg');
  var overlayBest = document.getElementById('overlay-best');
  var overlayBtn = document.getElementById('overlay-btn');

  var OBSTACLE_COLORS = ['#ff00aa', '#00ffe0', '#ffcc00', '#ff4444', '#44ff44', '#4488ff'];
  var OBSTACLE_RADIUS = 28;
  var BALL_RADIUS = 8;
  var BALL_SPEED = 5;
  var PADDLE_W = 120;
  var PADDLE_H = 14;
  var PADDLE_Y = H - 40;
  var MAX_LIVES = 3;

  var ball, paddle, obstacles, gameState, animId;

  function initGame() {
    ball = {
      x: W / 2,
      y: PADDLE_Y - BALL_RADIUS - 2,
      dx: 0,
      dy: 0,
      radius: BALL_RADIUS,
      speed: BALL_SPEED,
      stuck: true
    };

    paddle = {
      x: (W - PADDLE_W) / 2,
      y: PADDLE_Y,
      w: PADDLE_W,
      h: PADDLE_H
    };

    obstacles = [];
    var cols = 3;
    var rows = 2;
    var startX = W / (cols + 1);
    var startY = 120;
    var gapY = 80;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        obstacles.push({
          x: startX * (c + 1),
          y: startY + r * gapY,
          radius: OBSTACLE_RADIUS,
          alive: true,
          color: OBSTACLE_COLORS[r * cols + c]
        });
      }
    }

    gameState = {
      lives: MAX_LIVES,
      score: 0,
      startTime: null,
      elapsedTime: 0,
      phase: 'idle'
    };

    overlay.classList.add('hidden');
    updateHUD();
  }

  function updateHUD() {
    scoreEl.textContent = gameState.score;
    timerEl.textContent = (gameState.elapsedTime / 1000).toFixed(2);

    var hearts = '';
    for (var i = 0; i < MAX_LIVES; i++) {
      if (i < gameState.lives) {
        hearts += '<span class="heart">\u2665</span> ';
      } else {
        hearts += '<span style="opacity:0.2">\u2665</span> ';
      }
    }
    livesEl.innerHTML = hearts;
  }

  function launchBall() {
    if (!ball.stuck) return;
    ball.stuck = false;
    var angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.6;
    ball.dx = ball.speed * Math.cos(angle);
    ball.dy = ball.speed * Math.sin(angle);
    if (gameState.startTime === null) {
      gameState.startTime = Date.now();
    }
    gameState.phase = 'playing';
  }

  function resetBall() {
    ball.x = paddle.x + paddle.w / 2;
    ball.y = PADDLE_Y - ball.radius - 2;
    ball.dx = 0;
    ball.dy = 0;
    ball.stuck = true;
    gameState.phase = 'idle';
  }

  function update() {
    if (ball.stuck) {
      ball.x = paddle.x + paddle.w / 2;
      ball.y = PADDLE_Y - ball.radius - 2;
      return;
    }

    ball.x += ball.dx;
    ball.y += ball.dy;

    if (ball.x - ball.radius <= 0) {
      ball.x = ball.radius;
      ball.dx = Math.abs(ball.dx);
    }
    if (ball.x + ball.radius >= W) {
      ball.x = W - ball.radius;
      ball.dx = -Math.abs(ball.dx);
    }
    if (ball.y - ball.radius <= 0) {
      ball.y = ball.radius;
      ball.dy = Math.abs(ball.dy);
    }

    if (ball.y + ball.radius >= H) {
      gameState.lives--;
      if (gameState.lives <= 0) {
        gameState.phase = 'lose';
        showOverlay('游戏失败', '最终得分: ' + gameState.score);
        return;
      }
      resetBall();
      updateHUD();
      return;
    }

    if (
      ball.dy > 0 &&
      ball.y + ball.radius >= paddle.y &&
      ball.y - ball.radius <= paddle.y + paddle.h &&
      ball.x + ball.radius > paddle.x &&
      ball.x - ball.radius < paddle.x + paddle.w
    ) {
      ball.y = paddle.y - ball.radius;
      ball.dy = -Math.abs(ball.dy);
      var hitOffset = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
      hitOffset = Math.max(-1, Math.min(1, hitOffset));
      ball.dx += hitOffset * 3.5;
      var currentSpeed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy);
      if (currentSpeed > 0) {
        ball.dx = (ball.dx / currentSpeed) * ball.speed;
        ball.dy = (ball.dy / currentSpeed) * ball.speed;
      }
      if (ball.dy > -1) ball.dy = -1;
    }

    for (var i = 0; i < obstacles.length; i++) {
      var ob = obstacles[i];
      if (!ob.alive) continue;

      var distX = ball.x - ob.x;
      var distY = ball.y - ob.y;
      var dist = Math.sqrt(distX * distX + distY * distY);
      var minDist = ball.radius + ob.radius;

      if (dist < minDist) {
        ob.alive = false;
        gameState.score += 100;

        var nx = distX / dist;
        var ny = distY / dist;
        var dot = ball.dx * nx + ball.dy * ny;
        ball.dx = ball.dx - 2 * dot * nx;
        ball.dy = ball.dy - 2 * dot * ny;

        var overlap = minDist - dist;
        ball.x += nx * overlap;
        ball.y += ny * overlap;

        var allDead = true;
        for (var j = 0; j < obstacles.length; j++) {
          if (obstacles[j].alive) { allDead = false; break; }
        }
        if (allDead) {
          gameState.phase = 'win';
          gameState.elapsedTime = Date.now() - gameState.startTime;
          var bestTime = getBestTime();
          var isNewBest = false;
          if (bestTime === null || gameState.elapsedTime < bestTime) {
            setBestTime(gameState.elapsedTime);
            isNewBest = true;
            bestTime = gameState.elapsedTime;
          }
          showOverlayWin(gameState.elapsedTime, bestTime, isNewBest);
          return;
        }
        break;
      }
    }

    if (gameState.startTime !== null && gameState.phase === 'playing') {
      gameState.elapsedTime = Date.now() - gameState.startTime;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    drawBackground();
    drawObstacles();
    drawPaddle();
    drawBall();

    if (gameState.phase === 'idle' && ball.stuck) {
      drawPrompt();
    }

    updateHUD();
  }

  function drawBackground() {
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0a0a1a');
    grad.addColorStop(1, '#050510');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(0,255,224,0.04)';
    ctx.lineWidth = 1;
    for (var x = 0; x < W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (var y = 0; y < H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }

  function drawBall() {
    ctx.save();
    ctx.shadowColor = '#00ffe0';
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.shadowBlur = 0;

    var ballGrad = ctx.createRadialGradient(
      ball.x - 2, ball.y - 2, 1,
      ball.x, ball.y, ball.radius
    );
    ballGrad.addColorStop(0, '#ffffff');
    ballGrad.addColorStop(1, '#00ffe0');
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = ballGrad;
    ctx.fill();

    ctx.restore();
  }

  function drawPaddle() {
    ctx.save();
    ctx.shadowColor = '#00ffe0';
    ctx.shadowBlur = 16;

    var pGrad = ctx.createLinearGradient(paddle.x, paddle.y, paddle.x + paddle.w, paddle.y);
    pGrad.addColorStop(0, '#00ffe0');
    pGrad.addColorStop(0.5, '#00ccbb');
    pGrad.addColorStop(1, '#00ffe0');

    roundRect(ctx, paddle.x, paddle.y, paddle.w, paddle.h, 7);
    ctx.fillStyle = pGrad;
    ctx.fill();

    ctx.restore();
  }

  function drawObstacles() {
    for (var i = 0; i < obstacles.length; i++) {
      var ob = obstacles[i];
      if (!ob.alive) continue;

      ctx.save();
      ctx.shadowColor = ob.color;
      ctx.shadowBlur = 24;

      var oGrad = ctx.createRadialGradient(
        ob.x - ob.radius * 0.3, ob.y - ob.radius * 0.3, ob.radius * 0.1,
        ob.x, ob.y, ob.radius
      );
      oGrad.addColorStop(0, '#ffffff');
      oGrad.addColorStop(0.3, ob.color);
      oGrad.addColorStop(1, darkenColor(ob.color, 0.5));

      ctx.beginPath();
      ctx.arc(ob.x, ob.y, ob.radius, 0, Math.PI * 2);
      ctx.fillStyle = oGrad;
      ctx.fill();

      ctx.lineWidth = 2;
      ctx.strokeStyle = ob.color;
      ctx.stroke();

      ctx.restore();
    }
  }

  function drawPrompt() {
    var alpha = 0.5 + 0.5 * Math.sin(Date.now() / 400);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '16px "Press Start 2P", monospace';
    ctx.fillStyle = '#00ffe0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#00ffe0';
    ctx.shadowBlur = 12;
    ctx.fillText('按空格键发球', W / 2, H / 2 + 80);
    ctx.restore();
  }

  function roundRect(context, x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.lineTo(x + w - r, y);
    context.quadraticCurveTo(x + w, y, x + w, y + r);
    context.lineTo(x + w, y + h - r);
    context.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    context.lineTo(x + r, y + h);
    context.quadraticCurveTo(x, y + h, x, y + h - r);
    context.lineTo(x, y + r);
    context.quadraticCurveTo(x, y, x + r, y);
    context.closePath();
  }

  function darkenColor(hex, factor) {
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    r = Math.floor(r * factor);
    g = Math.floor(g * factor);
    b = Math.floor(b * factor);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function getBestTime() {
    var v = localStorage.getItem('pinball_best_time');
    return v !== null ? parseInt(v, 10) : null;
  }

  function setBestTime(t) {
    localStorage.setItem('pinball_best_time', t.toString());
  }

  function showOverlay(title, msg) {
    overlayTitle.textContent = title;
    overlayMsg.textContent = msg;
    overlayBest.classList.add('hidden');
    overlay.classList.remove('hidden');
  }

  function showOverlayWin(time, best, isNew) {
    overlayTitle.textContent = '胜利！';
    overlayMsg.textContent = '通关时间: ' + (time / 1000).toFixed(2) + 's';
    overlayBest.classList.remove('hidden');
    if (isNew) {
      overlayBest.textContent = '新纪录！';
    } else {
      overlayBest.textContent = '历史最快: ' + (best / 1000).toFixed(2) + 's';
    }
    overlay.classList.remove('hidden');
  }

  function gameLoop() {
    if (gameState.phase === 'playing' || gameState.phase === 'idle') {
      update();
    }
    draw();
    animId = requestAnimationFrame(gameLoop);
  }

  canvas.addEventListener('mousemove', function (e) {
    var rect = canvas.getBoundingClientRect();
    var mx = e.clientX - rect.left;
    paddle.x = mx - paddle.w / 2;
    if (paddle.x < 0) paddle.x = 0;
    if (paddle.x + paddle.w > W) paddle.x = W - paddle.w;
  });

  document.addEventListener('keydown', function (e) {
    if (e.code === 'Space') {
      e.preventDefault();
      if (gameState.phase === 'idle' && ball.stuck) {
        launchBall();
      }
    }
  });

  overlayBtn.addEventListener('click', function () {
    if (animId) cancelAnimationFrame(animId);
    initGame();
    gameLoop();
  });

  initGame();
  gameLoop();
})();
