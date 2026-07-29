# Crystal Lab · 立体晶体结构

交互式 3D 晶体结构可视化（WebGL），包含：

| 结构 | 空间群 | 说明 |
|------|--------|------|
| **Mn₂FeNbO₆** | R3c | LiNbO₃ 型极性结构 |
| **La₃Ni₂O₇** | I4/mmm（理想化） | RP n=2 双层镍酸盐 |
| **MgAl₂O₄** | Fd-3m | 尖晶石 |
| **ReO₃** | Pm-3m | 角顶共享八面体骨架 |

## 功能

- 拖拽旋转 / 滚轮缩放 / 右键平移
- **扩胞** 1–4 沿 a/b/c
- **隐藏原子**（按元素）
- **化学键**（共价半径判据，金属–氧）
- **配位多面体**（可选中心阳离子）
- **原子比例**滑条、多面体透明度
- 晶胞边框

## 本地运行

```bash
npm install
npm run dev
```

## 构建

```bash
npm run build
npm run preview
```

## GitHub Pages

推送到 `main` 后，Actions 自动部署：

```text
https://<user>.github.io/crystal-structures/
```

仓库 **Settings → Pages → Source** 选 **GitHub Actions**。

## 技术栈

Vite · React 19 · TypeScript · Three.js · React Three Fiber · Zustand

## 说明

- 原子球半径按离子半径视觉比例缩放，非严格 van der Waals。
- La₃Ni₂O₇ 使用教学用 I4/mmm 理想坐标（双层 RP 拓扑）；真实样品常为正交畸变。
- Mn₂FeNbO₆ 的 Fe/Nb 在 B 位可视化为交替占位，突出两种阳离子。
