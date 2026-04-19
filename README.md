# 病历书写系统

基于 Vue 3 + Electron + Element Plus + Pinia 的病历书写桌面应用。

本分支已将“本地 JSON 文件/浏览器 localStorage”的数据持久化改为：Electron 主进程（Node.js）直连 MySQL。

## 功能特性

### 用户管理模块
- 首次启动引导用户设置基本信息
- 用户信息本地存储
- 系统设置管理

### 模板管理模块
- 病历模板的增删改查
- 模板标记功能（固定文本/填写项）
- 填写项关联词库分类
- 默认模板设置
- 模板导出为新模板

### 词库管理模块
- 分类管理（新增、删除、重命名）
- 词库内容管理（新增、删除）
- 预置常用分类（症状、性别、民族、药品、诊断等）

### 输入管理模块
- 语音输入（支持麦克风录音）
- 选择输入（点击填写项弹出词库选择）
- 手动输入
- 语音文本解析（以提示词为界分割填充）

### 本地存储模块
- 病历文件本地保存
- 自动保存功能（可配置间隔）
- 修改记录（修改人、修改日期）
- 病历状态管理（草稿/已完成）

### 输出管理模块
- 病历文本生成
- Word 文档导出
- 格式化输出

### 病历管理模块
- 病历分类管理（新增、重命名、删除）
- 分类默认模板设置
- 病历状态显示（已完成/未完成）
- 病历删除功能

### 门诊系统模块
- 门诊记录管理
- 模板选择和使用
- 门诊信息录入和保存

## 技术栈

- **前端框架**: Vue 3
- **桌面应用**: Electron 28
- **UI 组件库**: Element Plus
- **状态管理**: Pinia
- **构建工具**: Vite
- **Word 导出**: docx.js
- **数据库**: MySQL（主进程通过 mysql2 连接）

## 项目结构

```
medical-record-system/
├── electron/              # Electron 主进程
│   ├── main.ts           # 主进程入口
│   └── preload.ts        # 预加载脚本
├── src/
│   ├── assets/           # 静态资源
│   ├── components/       # 公共组件
│   ├── router/           # 路由配置
│   ├── stores/           # Pinia 状态管理
│   │   ├── settings.ts   # 用户设置
│   │   ├── template.ts   # 模板管理
│   │   ├── wordLibrary.ts # 词库管理
│   │   └── record.ts     # 病历管理
│   ├── types/            # TypeScript 类型定义
│   ├── views/            # 页面视图
│   │   ├── HomeView.vue      # 首页
│   │   ├── UserSetup.vue     # 用户初始化
│   │   ├── Settings.vue      # 系统设置
│   │   ├── TemplateManager.vue # 模板管理
│   │   ├── WordLibrary.vue   # 词库管理
│   │   └── RecordEditor.vue  # 病历编辑
│   ├── App.vue           # 根组件
│   └── main.ts           # 应用入口
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## 开发环境

### 安装依赖

```bash
cd medical-record-system
npm install
```

### MySQL 配置

应用启动时会自动连接 MySQL，并自动创建数据库与表结构（如果不存在）。

通过环境变量配置连接信息：

```bash
export MYSQL_HOST=127.0.0.1
export MYSQL_PORT=3306
export MYSQL_USER=root
export MYSQL_PASSWORD=你的密码
export MYSQL_DATABASE=medical_record_system
```

说明：
- `MYSQL_DATABASE` 不存在时会自动创建
- 表结构会自动创建：records、templates、app_kv

### 开发模式

```bash
npm run dev
```

### 构建应用

```bash
# 仅构建前端
npm run build-only

# 完整构建（包含 Electron）
npm run dist
```

## 使用说明

### 首次使用

1. 启动应用后，进入用户初始化页面
2. 填写用户ID、姓名、科室等基本信息
3. 选择默认输入方式（语音/选择）
4. 设置自动保存选项
5. 点击"开始使用"

### 创建病历

1. 在首页点击"新建病历"或快捷操作中的"新建病历"
2. 选择病历模板
3. 使用语音输入或选择输入填写内容
4. 保存或完成病历

### 分类默认模板

1. 在"病历管理"页面，右键点击分类，选择"设置默认模板"
2. 在弹出的对话框中选择该分类的默认模板
3. 当从该分类下点击"新建病历"时，系统会自动使用该分类的默认模板

### 门诊系统

1. 进入"门诊系统"页面
2. 点击"新增门诊记录"按钮
3. 选择门诊模板
4. 填写门诊信息
5. 保存或完成门诊记录

### 语音输入

1. 点击"开始录音"按钮
2. 根据提示词说出内容，如"主诉 头痛头晕一天"
3. 点击"结束录音"
4. 查看识别结果，点击"解析并填充"

### 模板管理

1. 进入"模板管理"页面
2. 可以新增、编辑、删除模板
3. 编辑模板时可插入固定文本和填写项
4. 填写项可关联词库分类
5. 可设置默认模板

### 词库管理

1. 进入"词库管理"页面
2. 可以新增、删除分类
3. 在每个分类下添加具体内容
4. 词库内容用于选择输入时的选项

## 数据存储

所有数据存储在 MySQL 中：

- `records`：病历（按 recordId 主键）
- `templates`：模板（按 templateId 主键）
- `app_kv`：词库、设置、分类等 KV 数据

## 注意事项

1. 语音输入功能需要连接语音识别服务器
2. 数据保存在 MySQL，请自行做备份与权限控制

## License

MIT
