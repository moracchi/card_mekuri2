// ===== 設定 =====
// SSS を SSI に変更しました
const allLabels = ['GHS', '新東', '栄久', 'SBLC', 'CSP', 'FSM', 'SHF', '河北', 'SSI', 'シス環'];

const prizeMaster = [
    { type: '1', rankText: '１等', emoji: '', sub: 'おめでとうございます！' },
    { type: '2', rankText: '２等', emoji: '', sub: 'おめでとうございます！' },
    { type: '3', rankText: '３等', emoji: '', sub: 'おめでとうございます！' },
    { type: '4', rankText: '４等', emoji: '', sub: 'おめでとうございます！' },
    { type: '5', rankText: '５等', emoji: '', sub: 'おめでとうございます！' }
];

const losePrize = { type: 'lose', rankText: 'ハズレ', emoji: '', sub: '' };

// ===== グローバル変数 =====
let totalCards = 10;
let clickCount = 0;
let resultsQueue = [];
let isProcessing = false;

// 音声
const clickSound = new Audio('click.mp3');
const drumrollSound = new Audio('drumroll.mp3');
const fanfareSound = new Audio('fanfare.mp3');
const loseSound = new Audio('lose.mp3');

// ===== 背景アニメーション (雪と流れ星) =====
const canvas = document.getElementById('background-canvas');
const ctx = canvas.getContext('2d');
let width, height;
let particles = [];
let shootingStars = [];

function resizeCanvas() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// 雪クラス
class Snow {
    constructor() {
        this.init();
    }
    init() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.size = Math.random() * 3 + 1; // 少し大きめ
        this.speedY = Math.random() * 1 + 0.5;
        this.speedX = Math.random() * 1 - 0.5;
        this.opacity = Math.random() * 0.5 + 0.3;
    }
    update() {
        this.y += this.speedY;
        this.x += this.speedX;
        if (this.y > height) {
            this.y = 0;
            this.x = Math.random() * width;
        }
    }
    draw() {
        ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

// 流れ星クラス
class ShootingStar {
    constructor() {
        this.reset();
    }
    reset() {
        this.x = Math.random() * width;
        this.y = Math.random() * height * 0.5; // 上半分に出現
        this.length = Math.random() * 80 + 10;
        this.speed = Math.random() * 10 + 6;
        this.angle = Math.PI / 4; // 45度
        this.opacity = 0;
        this.active = false;
        this.wait = Math.random() * 200; // 出現待ち
    }
    update() {
        if (this.wait > 0) {
            this.wait--;
            return;
        }
        if (!this.active) {
            this.active = true;
            this.opacity = 1;
        }
        this.x -= this.speed * Math.cos(this.angle);
        this.y += this.speed * Math.sin(this.angle);
        this.opacity -= 0.01;

        if (this.opacity <= 0 || this.x < 0 || this.y > height) {
            this.reset();
        }
    }
    draw() {
        if (!this.active) return;
        ctx.strokeStyle = `rgba(255, 255, 255, ${this.opacity})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x + this.length * Math.cos(this.angle), this.y - this.length * Math.sin(this.angle));
        ctx.stroke();
    }
}

// アニメーション初期化
for (let i = 0; i < 100; i++) particles.push(new Snow()); // 雪の量を増やす
for (let i = 0; i < 3; i++) shootingStars.push(new ShootingStar()); // 流れ星

function animateBackground() {
    ctx.clearRect(0, 0, width, height);

    particles.forEach(p => {
        p.update();
        p.draw();
    });

    shootingStars.forEach(s => {
        s.update();
        s.draw();
    });

    requestAnimationFrame(animateBackground);
}
animateBackground();


// ===== ゲームロジック =====
function startGame(selectedCount) {
    totalCards = selectedCount;
    document.getElementById('start-screen').classList.remove('active');
    document.getElementById('game-screen').classList.add('active');

    generateRiggedQueue(totalCards);
    generateCards(totalCards);
}

function generateRiggedQueue(count) {
    // 1. 確定で最後の2枚にするペアを作成 (1等 & ハズレ)
    const finalPair = [prizeMaster[0], losePrize];
    shuffleArray(finalPair);

    // 2. それ以外のプールを作成 (2等〜5等 + 残りのハズレ)
    let earlyPool = [];
    // 2等〜5等を追加
    for (let i = 1; i < 5; i++) earlyPool.push(prizeMaster[i]);
    // 残りのハズレを追加 (総数 - 最後の2枚 - 2等〜5等の4枚)
    const remainingLoses = count - 2 - 4;
    for (let i = 0; i < remainingLoses; i++) earlyPool.push(losePrize);

    // 3. 前半プールをシャッフル
    shuffleArray(earlyPool);

    // 4. 結合 (前半プール + 最後の2枚)
    resultsQueue = [...earlyPool, ...finalPair];
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

function generateCards(count) {
    const grid = document.getElementById('card-grid');
    grid.innerHTML = '';
    grid.className = 'card-grid';
    grid.classList.add(`grid-${count}`);

    const currentLabels = [...allLabels];
    shuffleArray(currentLabels);

    for (let i = 0; i < count; i++) {
        const card = document.createElement('div');
        card.className = 'card';
        card.dataset.index = i;
        card.onclick = () => handleCardClick(card);

        card.innerHTML = `
            <div class="card-face card-front">
                <div class="card-label">${currentLabels[i] || i + 1}</div>
            </div>
            <div class="card-face card-back"></div>
        `;
        grid.appendChild(card);
    }
}

function handleCardClick(card) {
    if (card.classList.contains('flipped') || isProcessing) return;

    isProcessing = true;
    clickSound.currentTime = 0; clickSound.play();

    const currentPrize = resultsQueue[clickCount];

    const overlay = document.getElementById('drumroll-overlay');
    overlay.style.display = 'flex';
    drumrollSound.currentTime = 0; drumrollSound.play();

    const backFace = card.querySelector('.card-back');
    let textClass = `on-card-${currentPrize.type}`;
    backFace.innerHTML = `<div class="card-rank-text ${textClass}">${currentPrize.rankText}</div>`;

    if (currentPrize.type === 'lose') {
        backFace.classList.add('rank-lose');
    } else {
        backFace.classList.add('rank-win');
    }

    setTimeout(() => {
        drumrollSound.pause();
        overlay.style.display = 'none';

        card.classList.add('flipped');
        showResult(currentPrize);

        clickCount++;
        isProcessing = false;
    }, 3000);
}

function showResult(prize) {
    const modal = document.getElementById('result-modal');
    const rankDiv = document.getElementById('result-rank');
    const subDiv = document.getElementById('result-subtext');
    const burstBg = document.querySelector('.burst-bg');
    const flashOverlay = document.getElementById('flash-overlay');

    rankDiv.innerText = prize.rankText;
    subDiv.innerText = prize.sub;
    rankDiv.className = '';

    if (prize.type !== 'lose') {
        fanfareSound.currentTime = 0; fanfareSound.play();
        burstBg.style.opacity = '1';

        flashOverlay.style.opacity = '1';
        setTimeout(() => { flashOverlay.style.opacity = '0'; }, 100);

        if (prize.type === '1') {
            rankDiv.classList.add('rank-1-text');
            fireConfetti(0.3, 500);
            setTimeout(() => fireConfetti(0.7, 500), 400);
        } else {
            rankDiv.classList.add('rank-win-text');
            fireConfetti(0.5, 200);
        }

    } else {
        loseSound.currentTime = 0; loseSound.play();
        rankDiv.classList.add('rank-lose-text');
        burstBg.style.opacity = '0';
    }

    modal.style.display = 'block';
    modal.onclick = () => modal.style.display = 'none';
}

function fireConfetti(yOrigin = 0.7, count = 200) {
    const defaults = { origin: { y: yOrigin } };
    function fire(particleRatio, opts) {
        confetti(Object.assign({}, defaults, opts, { particleCount: Math.floor(count * particleRatio) }));
    }
    fire(0.25, { spread: 26, startVelocity: 55 });
    fire(0.2, { spread: 60 });
    fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
    fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
    fire(0.1, { spread: 120, startVelocity: 45 });
}
