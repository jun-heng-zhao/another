# 病历书写系统项目说明文档

## 1. 项目概述

病历书写系统是一个基于 Vue 3 + Electron 的桌面应用，旨在提供高效、便捷的病历创建、编辑和管理功能。系统支持多级分类管理、模板选择、语音输入、信息抽取等功能，为医疗工作者提供专业的病历书写工具。

## 2. 技术栈

- **前端框架**：Vue 3 (Composition API)
- **状态管理**：Pinia
- **UI 组件库**：Element Plus
- **类型系统**：TypeScript
- **构建工具**：Vite
- **桌面应用**：Electron
- **文档导出**：docx.js
- **本地存储**：localStorage (Web) / Electron 文件系统

## 3. 项目结构

```
medical-record-system/
├── src/
│   ├── assets/          # 静态资源
│   ├── components/      # 公共组件
│   ├── router/          # 路由配置
│   ├── stores/          # Pinia 状态管理
│   │   ├── record.ts    # 病历管理
│   │   ├── template.ts  # 模板管理
│   │   ├── settings.ts  # 设置管理
│   │   └── wordLibrary.ts # 词库管理
│   ├── types/           # TypeScript 类型定义
│   ├── views/           # 页面组件
│   │   ├── HomeView.vue       # 首页/病历管理
│   │   ├── RecordEditor.vue   # 病历编辑器
│   │   ├── TemplateManager.vue # 模板管理
│   │   ├── WordLibrary.vue    # 词库管理
│   │   ├── StatisticsView.vue # 统计信息
│   │   └── Settings.vue       # 系统设置
│   ├── App.vue          # 主应用组件
│   └── main.ts          # 应用入口
├── electron/            # Electron 配置
├── package.json         # 项目配置
└── vite.config.ts       # Vite 配置
```

## 4. 核心功能模块

### 4.1 病历管理

**功能说明**：
- 支持创建、编辑、删除病历
- 支持病历分类管理（多级分类）
- 支持病历状态管理（草稿/已完成）
- 支持病历命名和模板选择

**关键组件**：
- `views/HomeView.vue`：病历列表和分类管理
- `stores/record.ts`：病历和分类的数据管理

**核心方法**：
- `createRecord()`：创建新病历
- `saveRecord()`：保存病历
- `deleteRecord()`：删除病历
- `updateRecordCategory()`：更新病历分类

### 4.2 病历编辑器

**功能说明**：
- 支持模板选择和切换
- 支持语音输入和识别
- 支持选择输入（从词库选择）
- 支持门诊信息编辑和模板选择
- 支持病历导出为 Word 文档
- 支持信息抽取

**关键组件**：
- `views/RecordEditor.vue`：病历编辑界面

**核心方法**：
- `onTemplateChange()`：模板切换处理
- `parseVoiceText()`：语音文本解析
- `exportToWord()`：导出为 Word
- `extractInfo()`：信息抽取

### 4.3 分类管理

**功能说明**：
- 支持创建多级分类
- 支持分类重命名和删除
- 支持为分类设置默认模板
- 支持从分类中添加和移动病历

**关键组件**：
- `App.vue`：左侧菜单分类管理
- `stores/record.ts`：分类数据管理

**核心方法**：
- `addCategory()`：添加分类
- `renameCategory()`：重命名分类
- `deleteCategory()`：删除分类
- `setCategoryDefaultTemplate()`：设置分类默认模板

### 4.4 模板管理

**功能说明**：
- 支持创建和编辑模板
- 支持模板分类
- 支持设置默认模板

**关键组件**：
- `views/TemplateManager.vue`：模板管理界面
- `stores/template.ts`：模板数据管理

### 4.5 词库管理

**功能说明**：
- 支持创建词库分类
- 支持添加和管理词条
- 在病历编辑时提供选择输入

**关键组件**：
- `views/WordLibrary.vue`：词库管理界面
- `stores/wordLibrary.ts`：词库数据管理

### 4.6 统计信息

**功能说明**：
- 显示总病历数、草稿数、已完成数
- 显示模板数统计

**关键组件**：
- `views/StatisticsView.vue`：统计信息页面

## 5. 数据结构

### 5.1 分类 (Category)

```typescript
interface Category {
  id: string;
  name: string;
  parentId: string | null;
  children: Category[];
}
```

### 5.2 病历 (MedicalRecord)

```typescript
interface MedicalRecord {
  recordId: string;
  templateId: string;
  templateName: string;
  recordName?: string;
  fields: Record<string, string>;
  status: 'draft' | 'completed';
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  modifiedBy: string;
  category?: string;
}
```

### 5.3 模板 (Template)

```typescript
interface Template {
  templateId: string;
  templateName: string;
  category: string;
  content: TemplateFragment[];
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}
```

### 5.4 模板片段 (TemplateFragment)

```typescript
interface TemplateFragment {
  fragmentId: string;
  type: 'fixed' | 'input';
  text: string;
  wordCategory?: string;
  displayText?: string;
  style?: {
    color?: string;
    fontWeight?: 'normal' | 'bold';
    fontSize?: string;
    backgroundColor?: string;
    textAlign?: 'left' | 'center' | 'right' | 'justify';
  };
  table?: {
    rows: number;
    columns: number;
  };
}
```

### 5.5 词库 (WordLibrary)

```typescript
interface WordCategory {
  categoryId: string;
  categoryName: string;
  items: WordItem[];
}

interface WordItem {
  itemId: string;
  itemName: string;
}

interface WordLibrary {
  categories: WordCategory[];
}
```

### 5.6 用户设置 (UserSettings)

```typescript
interface UserSettings {
  userId: string;
  userName: string;
  department: string;
  defaultTemplateId: string | null;
  defaultInputMode: 'voice' | 'selection';
  autoSave: boolean;
  autoSaveInterval: number;
  savePath: string;
}
```

## 6. 系统流程

### 6.1 病历创建流程

1. 用户在左侧菜单点击"新建病历"
2. 系统根据分类参数或默认设置选择模板
3. 进入病历编辑器，显示模板内容
4. 用户编辑病历内容（可使用语音输入或选择输入）
5. 用户保存病历（自动保存或手动保存）
6. 病历状态为"草稿"，可继续编辑

### 6.2 病历编辑流程

1. 用户在左侧菜单选择要编辑的病历
2. 进入病历编辑器，加载病历数据
3. 用户修改病历内容
4. 用户保存修改或标记为"已完成"

### 6.3 分类管理流程

1. 用户在左侧菜单右键点击分类
2. 选择"创建子分类"、"重命名"或"删除"
3. 系统执行相应操作并更新分类结构
4. 分类变更自动保存

### 6.4 模板使用流程

1. 用户在病历编辑器选择模板
2. 系统加载模板内容并初始化表单
3. 用户根据模板填写病历内容
4. 保存病历时记录使用的模板信息

## 7. 技术特点

### 7.1 响应式设计

- 使用 Element Plus 组件库实现响应式界面
- 适配不同屏幕尺寸，支持桌面和平板设备
- 左侧菜单在小屏幕下自动折叠

### 7.2 数据持久化

- Web 环境下使用 localStorage 存储数据
- Electron 环境下可选择使用文件系统存储
- 支持数据导入导出

### 7.3 模块化设计

- 组件化开发，提高代码复用性
- Pinia 状态管理，集中管理应用状态
- 路由懒加载，提高应用加载速度

### 7.4 语音识别

- 集成 Web Speech API 实现语音输入
- 支持语音文本解析和自动填充
- 提供语音提示词，提高识别准确性

### 7.5 导出功能

- 支持导出为 Word 文档
- 支持导出病历信息为 JSON 格式
- 可指定导出路径

## 8. 常见问题及解决方案

### 8.1 分类丢失问题

**问题**：分类数据在刷新后丢失
**解决方案**：修复 `loadCategories` 方法，确保分类数据正确加载和保存

### 8.2 新建病历功能不可用

**问题**：点击新建病历显示"病历不存在"
**解决方案**：修改 `isNewRecord` 判断逻辑，使用 `route.path === '/record/new'` 替代 `route.params.id`

### 8.3 可选项选择功能失效

**问题**：词库选择输入无法使用
**解决方案**：在 `onMounted` 中添加 `await wordLibraryStore.loadWordLibrary()`，确保词库数据加载

### 8.4 日期显示问题

**问题**：日期显示仅月/日，缺少年份
**解决方案**：修改 `formatDate` 函数，显示完整日期 `YYYY-MM-DD`

### 8.5 删除病历功能不可用

**问题**：删除病历无响应
**解决方案**：添加 `await` 调用异步 `deleteRecord` 方法，并检查返回值

### 8.6 左侧菜单图标丢失

**问题**：左侧菜单中"全部病历"、"未分类"等项目缺少图标
**解决方案**：为菜单项目添加相应的 Element Plus 图标

## 9. 开发与部署

### 9.1 开发环境

- Node.js >= 20.19.0
- npm 或 yarn 包管理器
- VS Code 编辑器（推荐）

### 9.2 开发命令

- `npm run dev`：启动 Web 开发服务器
- `npm run dev:electron`：启动 Electron 开发模式
- `npm run build`：构建 Web 版本
- `npm run electron:build`：构建 Electron 版本

### 9.3 部署方式

- Web 版本：部署到静态网站服务器
- Electron 版本：生成可执行文件，支持 Windows、Mac 和 Linux

## 10. 未来优化方向

1. **数据备份与恢复**：实现自动备份和手动恢复功能
2. **多用户支持**：添加用户认证和权限管理
3. **云存储**：支持将数据存储到云端
4. **智能辅助**：集成 AI 辅助诊断和病历生成
5. **数据统计分析**：提供更详细的病历数据分析功能
6. **移动端适配**：开发移动应用版本
7. **多语言支持**：添加国际化功能
8. **与医院系统集成**：支持与医院 HIS 系统对接

## 11. 总结

病历书写系统是一个功能完整、界面友好的医疗辅助工具，通过现代化的前端技术栈实现了高效的病历管理和编辑功能。系统支持多级分类、模板选择、语音输入等特性，为医疗工作者提供了便捷的病历书写解决方案。

系统采用模块化设计，代码结构清晰，易于维护和扩展。通过 Electron 技术，既可以作为桌面应用使用，也可以作为 Web 应用部署，满足不同场景的需求。

未来，系统可以通过持续优化和功能扩展，进一步提高医疗工作效率，为医疗信息化建设做出贡献。