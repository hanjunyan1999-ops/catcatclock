/**
 * 猫猫钟 (Neko Clock) - 核心逻辑与音效引擎
 * @author Antigravity Pair-Programmer
 */

// ==========================================
// 1. Web Audio API 音效合成引擎
// ==========================================
class CatAudioEngine {
  constructor() {
    this.ctx = null;
  }

  // 延迟初始化 AudioContext，以符合浏览器的交互安全政策
  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    // 如果处于被挂起状态，则激活它
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  /**
   * 采用扫频合成算法生成高逼真可爱的“喵呜~”叫声
   */
  playMeow() {
    this.init();
    const now = this.ctx.currentTime;

    // 1. 创建核心振荡器（模拟猫咪声带的三角形波）
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';

    // 2. 创建谐波振荡器（增加质感和喉音）
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sawtooth';

    // 3. 创建增益（音量）控制器与包络线
    const mainGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    
    // 配置低通滤波器以让声音更柔和可爱
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.Q.setValueAtTime(1, now);

    // 4. 设计“喵”字特有的频率扫频曲线 (向上扬起，随后平滑滑下)
    const baseFreq = 420; // 较高亢可爱的基准音调
    osc1.frequency.setValueAtTime(baseFreq, now);
    osc2.frequency.setValueAtTime(baseFreq * 1.5, now);
    
    // 快速上扬
    osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.6, now + 0.12);
    osc2.frequency.exponentialRampToValueAtTime(baseFreq * 1.5 * 1.6, now + 0.12);
    
    // 渐慢滑下 (猫咪叫声的后半段“呜~”音)
    osc1.frequency.exponentialRampToValueAtTime(baseFreq * 0.85, now + 0.58);
    osc2.frequency.exponentialRampToValueAtTime(baseFreq * 1.5 * 0.85, now + 0.58);

    // 5. 振幅包络（渐入 -> 极速达到顶点 -> 渐出）
    mainGain.gain.setValueAtTime(0, now);
    mainGain.gain.linearRampToValueAtTime(0.28, now + 0.08); // 快速渐入
    mainGain.gain.exponentialRampToValueAtTime(0.24, now + 0.22); // 维持声音
    mainGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58); // 渐弱淡出

    // 6. 拓扑连接
    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.03, now); // 谐波增益不要太大，起到润色作用即可

    osc1.connect(mainGain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(mainGain);

    mainGain.connect(filter);
    filter.connect(this.ctx.destination);

    // 7. 启动并销毁
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.6);
    osc2.stop(now + 0.6);
  }

  /**
   * 合成温和的猫咪“咕噜咕噜”呼噜声 (Purr)
   */
  playPurr() {
    this.init();
    const now = this.ctx.currentTime;
    const duration = 0.8;

    // 低频振荡器模拟震动音
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(45, now);

    // 颤音（用 LFO 调节音量，形成咕噜咕噜的间歇感）
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(15, now);

    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(0.06, now);

    const mainGain = this.ctx.createGain();
    mainGain.gain.setValueAtTime(0.12, now);
    mainGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    // 连接
    lfo.connect(lfoGain);
    lfoGain.connect(mainGain.gain); // 调制音量
    osc.connect(mainGain);
    mainGain.connect(this.ctx.destination);

    lfo.start(now);
    osc.start(now);
    lfo.stop(now + duration);
    osc.stop(now + duration);
  }

  /**
   * 番茄钟完成时的提示音 (连续清脆的双喵声)
   */
  playAlert() {
    this.playMeow();
    setTimeout(() => {
      this.playMeow();
    }, 450);
  }
}

// ==========================================
// 2. 交互控制与主程序
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  
  // 初始化核心音效引擎
  const audio = new CatAudioEngine();

  // --- DOM 节点获取 ---
  const htmlEl = document.documentElement;
  const themeButtons = document.querySelectorAll('.theme-btn');
  const clockCard = document.getElementById('clock-card');
  const catBodyHitbox = document.getElementById('cat-body-hitbox');
  const dialogText = document.getElementById('dialog-text');
  
  // 钟表指针
  const hourHand = document.getElementById('hour-hand');
  const minuteHand = document.getElementById('minute-hand');
  
  // 数字时钟与日期
  const digitalTime = document.getElementById('digital-time');
  const digitalDate = document.getElementById('digital-date');

  // 猫眼球与眼睑
  const leftEyeball = document.getElementById('left-eyeball');
  const rightEyeball = document.getElementById('right-eyeball');
  const leftEyelid = document.getElementById('left-eyelid');
  const rightEyelid = document.getElementById('right-eyelid');
  const graduationCap = document.getElementById('graduation-cap');

  // 番茄钟核心元素
  const pomodoroTime = document.getElementById('pomodoro-time');
  const pomodoroProgress = document.getElementById('pomodoro-progress-circle');
  const pomodoroBadge = document.getElementById('pomodoro-badge');
  const startBtn = document.getElementById('start-btn');
  const resetBtn = document.getElementById('reset-btn');
  const focusSlider = document.getElementById('focus-slider');
  const breakSlider = document.getElementById('break-slider');
  const focusVal = document.getElementById('focus-val');
  const breakVal = document.getElementById('break-val');

  // --- 猫咪的语录库 ---
  const catQuotesIdle = [
    "摸我一下，我就喵喵叫给你听喵 (=^･ω･^=)",
    "咕噜咕噜... 主人，今天有什么我可以帮你的吗？",
    "你知道吗？猫咪一天要睡 16 个小时呢，但我一直在陪你！",
    "专注累了吗？记得休息一下，去喝口水吧喵~",
    "时间过得好快呀，让喵陪着你一起度过这美好的一天吧！",
    "喵~ 别总盯着屏幕看，要多眨眨眼睛哦！"
  ];

  const catQuotesFocus = [
    "猫猫教授正在严格监督你学习！不要摸鱼喵 (｀・ω・´)",
    "你正在进行高质量的专注，加油，胜利在望！",
    "别东张西望，和喵一起完成这节专注吧！",
    "专心致志的人最帅气/漂亮了喵！加油！",
    "滴答滴答，每一秒专注都让你变得更优秀喵~"
  ];

  const catQuotesBreak = [
    "呼哈！专注时间结束，来块小鱼干犒劳一下自己吧 (✧ω✧)",
    "现在是猫咪打盹时间，伸个大懒腰放松一下~",
    "去眺望一下远方的绿色吧，或者摸摸喵的脑袋~",
    "呼噜呼噜... 休息一下真舒服..."
  ];

  // ==========================================
  // A. 主题切换与存储
  // ==========================================
  themeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      themeButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const themeName = btn.getAttribute('data-select');
      htmlEl.setAttribute('data-theme', themeName);
      
      // 切换主题时，猫猫用呼噜声回应
      audio.playPurr();
      updateDialogBalloon("喵！喜欢我的新毛色吗？ (=`ω´=)");
    });
  });

  // ==========================================
  // B. 交互式猫眼球平滑跟随鼠标算法
  // ==========================================
  // 两个眼球的初始中心坐标（基于 SVG viewBox 380x380）
  const leftEyeCenter = { x: 145, y: 175 };
  const rightEyeCenter = { x: 235, y: 175 };
  const maxPupilOffset = 4.2; // 瞳孔最大偏移半径 (像素)

  document.addEventListener('mousemove', (e) => {
    if (!clockCard) return;

    // 获取 SVG 钟盘卡片的位置和尺寸
    const rect = clockCard.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // 将屏幕坐标映射到 380x380 的 SVG viewBox 坐标空间中
    const svgWidth = rect.width;
    const svgHeight = rect.height;
    const mappedX = (mouseX / svgWidth) * 380;
    const mappedY = (mouseY / svgHeight) * 380;

    // 计算左眼倾角和偏移量
    const dxL = mappedX - leftEyeCenter.x;
    const dyL = mappedY - leftEyeCenter.y;
    const distL = Math.sqrt(dxL * dxL + dyL * dyL);
    // 平滑限定在最大半径内
    const offsetL = Math.min(distL * 0.08, maxPupilOffset);
    const angleL = Math.atan2(dyL, dxL);
    const pupilXL = Math.cos(angleL) * offsetL;
    const pupilYL = Math.sin(angleL) * offsetL;

    // 计算右眼倾角和偏移量
    const dxR = mappedX - rightEyeCenter.x;
    const dyR = mappedY - rightEyeCenter.y;
    const distR = Math.sqrt(dxR * dxR + dyR * dyR);
    const offsetR = Math.min(distR * 0.08, maxPupilOffset);
    const angleR = Math.atan2(dyR, dxR);
    const pupilXR = Math.cos(angleR) * offsetR;
    const pupilYR = Math.sin(angleR) * offsetR;

    // 应用 transform 进行平滑的 2D 瞳孔平移
    leftEyeball.style.transform = `translate(${pupilXL}px, ${pupilYL}px)`;
    rightEyeball.style.transform = `translate(${pupilXR}px, ${pupilYR}px)`;
  });

  // ==========================================
  // C. 定时猫咪眨眼算法与深度眯眼状态
  // ==========================================
  function triggerBlink() {
    // 如果当前猫咪处于眯眼睡觉状态，则跳过眨眼
    if (leftEyelid.dataset.sleeping === "true") return;

    // 眨眼动画：上下眼皮快速拉伸
    leftEyelid.style.transform = "scaleY(1)";
    rightEyelid.style.transform = "scaleY(1)";

    setTimeout(() => {
      leftEyelid.style.transform = "scaleY(0)";
      rightEyelid.style.transform = "scaleY(0)";
    }, 140);
  }

  // 每隔 6 秒自动俏皮眨眼一次
  setInterval(triggerBlink, 6000);

  // 根据当前系统时间自动控制猫猫表情 (22:00 ~ 06:00 深夜进入瞌睡迷糊眼)
  function updateCatEyeExpression() {
    const hours = new Date().getHours();
    const isNight = hours >= 22 || hours < 6;

    if (isNight && pomodoroState !== 'focus') {
      // 开启半闭眼（眯眼状态）
      leftEyelid.style.transform = "scaleY(0.72)";
      rightEyelid.style.transform = "scaleY(0.72)";
      leftEyelid.dataset.sleeping = "true";
      rightEyelid.dataset.sleeping = "true";
    } else {
      // 睁开眼
      if (leftEyelid.dataset.sleeping === "true") {
        leftEyelid.style.transform = "scaleY(0)";
        rightEyelid.style.transform = "scaleY(0)";
        leftEyelid.dataset.sleeping = "false";
        rightEyelid.dataset.sleeping = "false";
      }
    }
  }

  // ==========================================
  // D. 摸摸猫猫与气泡语录刷新
  // ==========================================
  function updateDialogBalloon(text) {
    dialogText.textContent = text;
  }

  catBodyHitbox.addEventListener('click', () => {
    // 播放可爱的合成喵呜声
    audio.playMeow();

    // 眨眼两下以示互动友好
    triggerBlink();
    setTimeout(triggerBlink, 200);

    // 刷新随机摸摸语录
    const randomQuote = catQuotesIdle[Math.floor(Math.random() * catQuotesIdle.length)];
    updateDialogBalloon(randomQuote);
  });

  // ==========================================
  // E. 传统机械指针时钟逻辑与数字时钟同步
  // ==========================================
  function updateTime() {
    const now = new Date();
    
    // 1. 获取时间数值
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();

    // 2. 机械时钟指针角度计算 (平滑滑动过渡)
    const hourAngle = (hours % 12) * 30 + minutes * 0.5;
    const minuteAngle = minutes * 6;

    // 应用旋转属性给 SVG 时针分针 (基准中心 190px, 225px)
    hourHand.setAttribute('transform', `rotate(${hourAngle} 190 225)`);
    minuteHand.setAttribute('transform', `rotate(${minuteAngle} 190 225)`);

    // 3. 数字时钟刷新
    const formatPad = (num) => String(num).padStart(2, '0');
    digitalTime.textContent = `${formatPad(hours)}:${formatPad(minutes)}:${formatPad(seconds)}`;

    // 4. 日期刷新
    const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
    digitalDate.textContent = now.toLocaleDateString('zh-CN', options);

    // 5. 刷新猫咪深夜表情状态
    updateCatEyeExpression();
  }

  // 每秒更新一次时间
  setInterval(updateTime, 1000);
  updateTime();

  // ==========================================
  // F. 极美番茄工作专注器状态机与逻辑驱动
  // ==========================================
  let pomodoroState = 'idle'; // 'idle' | 'focus' | 'break' | 'paused'
  let timeLeft = 25 * 60; // 默认 25 分钟，单位秒
  let currentTotalTime = 25 * 60;
  let timerInterval = null;

  // SVG 进度条环参数
  const ringCircumference = 477.52; // 2 * Math.PI * 76

  function updateProgressBar() {
    const ratio = Math.max(0, Math.min(1, timeLeft / currentTotalTime));
    const offset = ringCircumference - ratio * ringCircumference;
    pomodoroProgress.style.strokeDashoffset = offset;

    // 计算分秒显示
    const mins = Math.floor(timeLeft / 60);
    const secs = timeLeft % 60;
    pomodoroTime.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function setPomodoroState(newState) {
    pomodoroState = newState;

    if (newState === 'idle') {
      timeLeft = parseInt(focusSlider.value) * 60;
      currentTotalTime = timeLeft;
      pomodoroBadge.textContent = "点击开启专注";
      pomodoroBadge.style.color = "var(--accent-color)";
      pomodoroBadge.style.background = "rgba(var(--accent-rgb), 0.15)";
      pomodoroBadge.style.borderColor = "rgba(var(--accent-rgb), 0.3)";
      startBtn.querySelector('span').textContent = "开始";
      startBtn.querySelector('svg').innerHTML = '<path d="M8 5v14l11-7z"/>';
      resetBtn.disabled = true;
      graduationCap.style.opacity = "0"; // 取下博士帽
      updateDialogBalloon("喵呜，点击下方“开始”按钮，我们就可以一起高效专注了哦！");
      
      focusSlider.disabled = false;
      breakSlider.disabled = false;
    } 
    else if (newState === 'focus') {
      pomodoroBadge.textContent = "专注进行中 ✍️";
      pomodoroBadge.style.color = "#fbbf24"; // 金黄色
      pomodoroBadge.style.background = "rgba(251, 191, 36, 0.15)";
      pomodoroBadge.style.borderColor = "rgba(251, 191, 36, 0.3)";
      startBtn.querySelector('span').textContent = "暂停";
      startBtn.querySelector('svg').innerHTML = '<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>';
      resetBtn.disabled = false;
      graduationCap.style.opacity = "1"; // 戴上帅气的猫咪学士帽！
      
      focusSlider.disabled = true;
      breakSlider.disabled = true;

      // 自动展示一句专注严肃语录
      const quote = catQuotesFocus[Math.floor(Math.random() * catQuotesFocus.length)];
      updateDialogBalloon(quote);
    } 
    else if (newState === 'paused') {
      pomodoroBadge.textContent = "专注已暂停 ⏸️";
      pomodoroBadge.style.color = "var(--text-secondary)";
      pomodoroBadge.style.background = "rgba(148, 163, 184, 0.15)";
      pomodoroBadge.style.borderColor = "rgba(148, 163, 184, 0.3)";
      startBtn.querySelector('span').textContent = "继续";
      startBtn.querySelector('svg').innerHTML = '<path d="M8 5v14l11-7z"/>';
      updateDialogBalloon("哎呀，怎么暂停了喵？继续加油完成它吧！ (=`ω´=)");
    } 
    else if (newState === 'break') {
      timeLeft = parseInt(breakSlider.value) * 60;
      currentTotalTime = timeLeft;
      pomodoroBadge.textContent = "打盹休整中 ☕";
      pomodoroBadge.style.color = "#10b981"; // 治愈绿
      pomodoroBadge.style.background = "rgba(16, 185, 129, 0.15)";
      pomodoroBadge.style.borderColor = "rgba(16, 185, 129, 0.3)";
      startBtn.querySelector('span').textContent = "跳过";
      startBtn.querySelector('svg').innerHTML = '<path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z"/>';
      resetBtn.disabled = false;
      graduationCap.style.opacity = "0"; // 取下帽子去休息

      focusSlider.disabled = true;
      breakSlider.disabled = true;

      const quote = catQuotesBreak[Math.floor(Math.random() * catQuotesBreak.length)];
      updateDialogBalloon(quote);
    }

    updateProgressBar();
  }

  function handleStartBtn() {
    // 激活 Web Audio
    audio.init();

    if (pomodoroState === 'idle' || pomodoroState === 'paused') {
      // 开启计时器
      setPomodoroState('focus');
      timerInterval = setInterval(tick, 1000);
    } 
    else if (pomodoroState === 'focus') {
      // 暂停计时器
      clearInterval(timerInterval);
      setPomodoroState('paused');
    } 
    else if (pomodoroState === 'break') {
      // 在休息阶段点击跳过，直接重置回到空闲
      clearInterval(timerInterval);
      setPomodoroState('idle');
    }
  }

  function handleResetBtn() {
    clearInterval(timerInterval);
    audio.playPurr(); // 用呼噜声确认重置
    setPomodoroState('idle');
  }

  function tick() {
    if (timeLeft > 0) {
      timeLeft--;
      updateProgressBar();

      // 每分钟猫猫随机换一句督促语录
      if (timeLeft % 60 === 0 && timeLeft > 0 && pomodoroState === 'focus') {
        const quote = catQuotesFocus[Math.floor(Math.random() * catQuotesFocus.length)];
        updateDialogBalloon(quote);
      }
    } else {
      // 倒计时彻底归零
      clearInterval(timerInterval);
      
      if (pomodoroState === 'focus') {
        // 专注完美结束，进入休息阶段
        audio.playAlert(); // 连续双喵叫提醒！
        setPomodoroState('break');
        timerInterval = setInterval(tick, 1000); // 自动开启休息倒计时
      } else {
        // 休息阶段完美结束，重新回到空闲状态
        audio.playAlert();
        setPomodoroState('idle');
      }
    }
  }

  // --- 绑定设置面板滑块事件 ---
  focusSlider.addEventListener('input', () => {
    focusVal.textContent = focusSlider.value;
    if (pomodoroState === 'idle') {
      timeLeft = parseInt(focusSlider.value) * 60;
      currentTotalTime = timeLeft;
      updateProgressBar();
    }
  });

  breakSlider.addEventListener('input', () => {
    breakVal.textContent = breakSlider.value;
    if (pomodoroState === 'break') {
      timeLeft = parseInt(breakSlider.value) * 60;
      currentTotalTime = timeLeft;
      updateProgressBar();
    }
  });

  // --- 按钮事件绑定 ---
  startBtn.addEventListener('click', handleStartBtn);
  resetBtn.addEventListener('click', handleResetBtn);

  // 初始化进度条
  setPomodoroState('idle');
  
  // 打印成功就绪日志
  console.log("🐱 Neko Clock (猫猫钟) fully initialized and ready! Purr~~");
});
