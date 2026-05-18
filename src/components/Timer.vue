<template>
  <!-- 计时器卡片容器，根据当前模式(work/break)应用不同的样式类 -->
  <div class="timer-card" :class="mode">
    <!-- 关闭窗口按钮：位于卡片右上角 -->
    <button class="close-btn" @click="closeWindow" title="关闭">
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
      </svg>
    </button>

    <!-- 模式标签：显示"工作中"或"休息中" -->
    <div class="mode-label">{{ modeText }}</div>

    <!-- 环形进度条和时间显示区域 -->
    <div class="circle-wrapper">
      <!-- SVG 环形进度条 -->
      <!-- viewBox="0 0 120 120" 定义了 SVG 的坐标系，宽度高度都是 120 单位 -->
      <svg class="progress-ring" viewBox="0 0 120 120">
        <!-- 背景轨道圆：灰色圆环，作为进度条的底色 -->
        <!-- cx, cy 是圆心坐标，r 是半径(54)，所以圆环位于中心 -->
        <circle class="track" cx="60" cy="60" r="54" />
        <!-- 进度圆环：白色，显示剩余时间的比例 -->
        <!-- stroke-dasharray: 设置虚线总长（即圆的周长） -->
        <!-- stroke-dashoffset: 通过偏移量控制显示多少圆弧，实现进度效果 -->
        <!-- stroke-linecap="round": 线条末端圆角，更美观 -->
        <circle
          class="progress"
          cx="60"
          cy="60"
          r="54"
          :stroke-dasharray="circumference"
          :stroke-dashoffset="strokeDashoffset"
          stroke-linecap="round"
        />
      </svg>
      <!-- 时间文本显示：居中叠加在圆环上 -->
      <div class="time-display">{{ formattedTime }}</div>
    </div>

    <!-- 控制按钮区域：开始/暂停、重置、跳过 -->
    <!-- :class="{ visible: showControls }" 可以控制按钮的显示/隐藏 -->
    <div class="controls" :class="{ visible: showControls }">
      <!-- 开始/暂停按钮：根据 isRunning 状态切换图标和提示文字 -->
      <button class="btn" @click="toggleTimer" :title="isRunning ? '暂停' : '开始'">
        <!-- 暂停状态的图标：三角形播放按钮 -->
        <svg v-if="!isRunning" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
        <!-- 运行状态的图标：两条竖线的暂停按钮 -->
        <svg v-else viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
      </button>
      <!-- 重置按钮：将当前模式的时间重置为初始值 -->
      <button class="btn" @click="resetTimer" title="重置">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg>
      </button>
      <!-- 跳过按钮：跳过当前阶段，切换到另一个模式 -->
      <button class="btn" @click="skipTimer" title="跳过">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
      </button>
    </div>
  </div>
</template>

<script setup>
// 从 Vue 导入所需的组合式 API
// ref: 创建响应式数据
// computed: 创建计算属性
// onUnmounted: 组件卸载时的生命周期钩子
import { ref, computed, onUnmounted } from 'vue'

// ========== 常量定义 ==========
// 工作时长：25 分钟，转换为秒（25 * 60 = 1500 秒）
const WORK_TIME = 25 * 60
// 休息时长：5 分钟，转换为秒（5 * 60 = 300 秒）
const BREAK_TIME = 5 * 60

// ========== 响应式状态 ==========
// 当前模式：'work'(工作) 或 'break'(休息)，默认从工作模式开始
const mode = ref('work')
// 剩余时间（秒），默认设置为工作时长
const timeLeft = ref(WORK_TIME)
// 计时器是否正在运行
const isRunning = ref(false)
// setInterval 返回的定时器 ID，用于后续清除定时器
let timerInterval = null

// ========== 计算属性 ==========

/**
 * 模式文本：根据当前 mode 返回对应的中文描述
 * - 'work' → '工作中'
 * - 'break' → '休息中'
 */
const modeText = computed(() => (mode.value === 'work' ? '工作中' : '休息中'))

/**
 * 格式化时间：将秒数转换为 MM:SS 的字符串格式
 * 例如：1500秒 → "25:00"，65秒 → "01:05"
 */
const formattedTime = computed(() => {
  // 计算分钟数：总秒数除以60，向下取整
  const m = Math.floor(timeLeft.value / 60)
  // 计算剩余秒数：总秒数对60取余
  const s = timeLeft.value % 60
  // 用 padStart(2, '0') 确保分钟和秒都是两位数，不足两位前面补0
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
})

/**
 * 圆环周长：用于 SVG stroke-dasharray
 * 公式：2 * π * r，其中 r = 54（与 SVG 中圆的半径一致）
 * 结果约为 339.292 像素
 */
const circumference = 2 * Math.PI * 54

/**
 * 圆环进度条的偏移量
 * 原理：stroke-dashoffset 控制虚线偏移，值越大显示越少
 * - 当 timeLeft = total（满值）时，offset = 0，圆环完整显示
 * - 当 timeLeft = 0 时，offset = circumference，圆环完全隐藏
 * 这样就实现了随时间减少的进度条效果
 */
const strokeDashoffset = computed(() => {
  // 根据当前模式获取总时长
  const total = mode.value === 'work' ? WORK_TIME : BREAK_TIME
  // 计算剩余时间占比（0 ~ 1）
  const progress = timeLeft.value / total
  // 偏移量 = 周长 * (1 - 进度)，进度越少偏移越大
  return circumference * (1 - progress)
})

/**
 * 控制按钮是否显示
 * 当前始终返回 true，按钮一直可见
 * 可以改为根据鼠标悬停等条件动态控制
 */
const showControls = computed(() => true)

// ========== 计时器控制方法 ==========

/**
 * 切换计时器状态：运行中则暂停，暂停中则开始
 */
function toggleTimer() {
  if (isRunning.value) {
    pauseTimer() // 如果正在运行，点击后暂停
  } else {
    startTimer() // 如果已暂停，点击后开始
  }
}

/**
 * 开始计时
 * 每秒减少一次 timeLeft，直到时间为0
 */
function startTimer() {
  // 防止重复启动多个定时器
  if (isRunning.value) return
  // 设置运行状态为 true
  isRunning.value = true
  // 创建每秒执行一次的定时器
  timerInterval = setInterval(() => {
    if (timeLeft.value > 0) {
      // 还有剩余时间，减1秒
      timeLeft.value--
    } else {
      // 时间耗尽，计时完成
      completeTimer()
    }
  }, 1000) // 1000毫秒 = 1秒
}

/**
 * 暂停计时
 * 清除定时器并更新运行状态
 */
function pauseTimer() {
  isRunning.value = false
  clearInterval(timerInterval)
}

/**
 * 重置计时器
 * 暂停当前计时，并将时间重置为当前模式的初始时长
 */
function resetTimer() {
  pauseTimer() // 先暂停
  // 根据当前模式重置为对应的时长
  timeLeft.value = mode.value === 'work' ? WORK_TIME : BREAK_TIME
}

/**
 * 跳过当前阶段
 * 暂停计时并切换到另一个模式
 */
function skipTimer() {
  pauseTimer() // 先暂停
  switchMode() // 切换模式
}

/**
 * 计时完成时的处理
 * 发送桌面通知，然后自动切换到下一个模式
 */
function completeTimer() {
  pauseTimer() // 停止计时
  // 发送桌面通知：通过 Electron 的 IPC 与主进程通信
  // window.electronAPI 是在 Electron 预加载脚本中注入的 API
  if (window.electronAPI) {
    window.electronAPI.sendNotification(mode.value)
  }
  // 自动切换模式（工作→休息 或 休息→工作）
  switchMode()
}

/**
 * 关闭窗口
 * 优先使用 Electron 预加载脚本提供的 IPC 接口，
 * 如果不存在则直接调用 window.close()
 */
function closeWindow() {
  if (window.electronAPI && window.electronAPI.closeWindow) {
    window.electronAPI.closeWindow()
  } else {
    window.close()
  }
}

/**
 * 切换模式
 * - 工作模式 → 休息模式
 * - 休息模式 → 工作模式
 * 切换后重置时间，但不自动开始（需要用户手动点击）
 */
function switchMode() {
  // 使用三元表达式切换模式
  mode.value = mode.value === 'work' ? 'break' : 'work'
  // 根据新模式设置对应的时长
  timeLeft.value = mode.value === 'work' ? WORK_TIME : BREAK_TIME
  // 注意：不自动开始，让用户手动点击开始按钮
}

// ========== 生命周期钩子 ==========

/**
 * 组件卸载时清理定时器
 * 防止组件销毁后定时器仍在后台运行，造成内存泄漏
 */
onUnmounted(() => {
  clearInterval(timerInterval)
})
</script>

<style scoped>
/* ========== 关闭按钮 ========== */

/* 关闭按钮：位于卡片右上角 */
.close-btn {
  position: absolute;
  top: 8px;               /* 距离顶部 8px */
  right: 8px;             /* 距离右侧 8px */
  width: 28px;
  height: 28px;
  border-radius: 50%;     /* 圆形 */
  border: none;
  background: rgba(255, 255, 255, 0.2); /* 半透明背景 */
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s;
  -webkit-app-region: no-drag; /* 在 Electron 中允许点击 */
  padding: 0;             /* 去除默认内边距 */
}

/* 关闭按钮悬停：背景变亮，略微放大 */
.close-btn:hover {
  background: rgba(255, 255, 255, 0.4);
  transform: scale(1.1);
}

/* 关闭按钮内的 X 图标 */
.close-btn svg {
  width: 16px;
  height: 16px;
}

/* ========== 计时器卡片样式 ========== */

/* 卡片基础样式 */
.timer-card {
  width: 320px;           /* 卡片宽度 */
  height: 240px;          /* 卡片高度 */
  border-radius: 20px;    /* 圆角 */
  display: flex;
  flex-direction: column; /* 垂直排列子元素 */
  align-items: center;    /* 水平居中 */
  justify-content: center;/* 垂直居中 */
  color: white;           /* 文字颜色 */
  position: relative;
  transition: background 0.3s;  /* 背景色渐变过渡 */
  backdrop-filter: blur(20px);  /* 毛玻璃背景模糊效果 */
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2); /* 阴影效果 */
}

/* 工作模式：红色调背景 */
.timer-card.work {
  background: rgba(255, 107, 107, 0.9);
}

/* 休息模式：青绿色调背景 */
.timer-card.break {
  background: rgba(78, 205, 196, 0.9);
}

/* 模式标签样式 */
.mode-label {
  font-size: 14px;
  font-weight: 500;
  opacity: 0.9;           /* 轻微透明 */
  margin-bottom: 8px;     /* 与下方圆环的间距 */
  letter-spacing: 2px;    /* 字间距 */
}

/* ========== 圆环和时间显示 ========== */

/* 圆环容器：相对定位，作为时间文本的参考 */
.circle-wrapper {
  position: relative;
  width: 120px;
  height: 120px;
}

/* SVG 圆环 */
.progress-ring {
  width: 120px;
  height: 120px;
  transform: rotate(-90deg); /* 旋转-90度，让圆环从顶部开始 */
}

/* 背景轨道：灰色半透明圆环 */
.track {
  fill: none;             /* 不填充 */
  stroke: rgba(255, 255, 255, 0.2); /* 半透明白色线条 */
  stroke-width: 6;        /* 线条粗细 */
}

/* 进度圆环：白色 */
.progress {
  fill: none;
  stroke: white;          /* 白色进度条 */
  stroke-width: 6;
  transition: stroke-dashoffset 1s linear; /* 平滑的进度变化动画 */
}

/* 时间文本：绝对定位在圆环中心 */
.time-display {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%); /* 精确居中 */
  font-size: 28px;
  font-weight: 700;
  font-variant-numeric: tabular-nums; /* 等宽数字，防止跳动 */
}

/* ========== 控制按钮样式 ========== */

.controls {
  display: flex;
  gap: 16px;              /* 按钮之间的间距 */
  margin-top: 16px;
  opacity: 0.9;
}

/* 圆形按钮 */
.btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;     /* 圆形 */
  border: none;           /* 无边框 */
  background: rgba(255, 255, 255, 0.25); /* 半透明白色背景 */
  color: white;
  cursor: pointer;        /* 鼠标手型 */
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s; /* 背景色过渡 */
  -webkit-app-region: no-drag; /* 在 Electron 中允许点击（不是拖拽区域） */
}

/* 按钮悬停效果 */
.btn:hover {
  background: rgba(255, 255, 255, 0.4); /* 悬停时更亮 */
}

/* SVG 图标大小 */
.btn svg {
  width: 18px;
  height: 18px;
}
</style>
