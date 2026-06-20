## 1. 架构设计

```mermaid
flowchart TD
    A["index.html 入口"] --> B["style.css 样式"]
    A --> C["game.js 游戏逻辑"]
    C --> D["Canvas 渲染层"]
    C --> E["碰撞检测模块"]
    C --> F["游戏状态管理"]
    C --> G["localStorage 存取"]
    F --> H["计时器 (Date.now)"]
    G --> I["历史最快通关时间"]
```

## 2. 技术说明

- 前端：纯原生 HTML5 Canvas + CSS3 + Vanilla JavaScript（无任何库）
- 初始化工具：无，手写文件
- 后端：无
- 数据库：无，使用 localStorage 存储历史最快通关时间

## 3. 文件结构

| 文件 | 职责 |
|------|------|
| index.html | 页面入口，Canvas 容器，HUD 区域 |
| style.css | 全局样式、Canvas 样式、HUD 样式、弹层样式 |
| game.js | 游戏核心逻辑（球、挡板、障碍物、碰撞、计时、状态管理） |

## 4. 核心数据结构

### 4.1 游戏对象

```
ball = {
  x, y,          // 球心坐标
  radius,        // 半径
  dx, dy,        // 速度分量
  speed          // 基础速率
}

paddle = {
  x, y,          // 左上角坐标
  width, height  // 尺寸
}

obstacle = {
  x, y,          // 圆心坐标
  radius,        // 半径
  alive,         // 是否存活
  color          // 颜色
}
```

### 4.2 游戏状态

```
gameState = {
  lives: 3,
  score: 0,
  startTime: null,     // Date.now() 首次空格键时间
  elapsedTime: 0,
  bestTime: localStorage.getItem('bestTime'),
  phase: 'idle' | 'playing' | 'win' | 'lose'
}
```

## 5. 碰撞检测逻辑

### 5.1 球与边界

- 左/右边界：反转 dx
- 上边界：反转 dy
- 下边界：失去一条命

### 5.2 球与挡板

- 检测球底部是否接触挡板顶部
- 反弹角度根据碰撞点相对挡板中心的偏移计算：偏移越大，反弹角度越大
- 反转 dy，调整 dx = speed * sin(角度)

### 5.3 球与圆形障碍物

- 检测球心与障碍物圆心距离 < 球半径 + 障碍物半径
- 根据碰撞法线方向反弹
- 障碍物标记为 alive = false，得分 +1
