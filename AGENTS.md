# AGENTS.md - Mission Control 代码库指南

## 项目概述

- **技术栈**: Next.js 14 (App Router)、TypeScript、Tailwind CSS、SQLite (better-sqlite3)、Zustand、Zod
- **包管理器**: npm
- **端口**: 默认 4000 (通过 `PORT` 环境变量配置)

---

## 开发命令

### 核心命令

```bash
# 开发模式 (带 Turbo)
npm run dev

# 构建生产版本
npm run build

# 生产环境启动
npm start

# 代码检查 (ESLint)
npm run lint
```

### 测试

```bash
# 运行所有测试 (Node.js 内置测试框架)
npm test

# 运行单个测试文件
NODE_ENV=test DATABASE_PATH=.tmp/mission-control-test.db npx tsx --test src/lib/task-governance.test.ts

# 运行单个测试用例
NODE_ENV=test DATABASE_PATH=.tmp/mission-control-test.db npx tsx --test --test-name-pattern="evidence gate" src/lib/task-governance.test.ts
```

### 数据库命令

```bash
# 初始化数据库并填充种子数据
npm run db:seed

# 备份数据库
npm run db:backup

# 恢复数据库
npm run db:restore

# 重置数据库
npm run db:reset
```

---

## 代码风格规范

### 导入规范

- **路径别名**: 使用 `@/` 指向 `src/` 目录
  ```typescript
  import { getDb } from '@/lib/db';
  import type { Task } from '@/lib/types';
  ```
- **内置模块**: 使用 `node:` 前缀
  ```typescript
  import test from 'node:test';
  import assert from 'node:assert/strict';
  ```
- **React 组件**: 必须添加 `'use client'` 指令
  ```typescript
  'use client';
  import { useState } from 'react';
  ```

### TypeScript 类型

- **严格模式**: `tsconfig.json` 已启用 `strict: true`
- **接口 vs 类型别名**: 使用 `type` 定义简单类型别名，使用 `interface` 定义对象结构
- **导出类型**: 使用 `export type` 导出联合类型和字面量类型
  ```typescript
  export type TaskStatus = 'pending_dispatch' | 'planning' | 'inbox' | 'assigned' | ...;
  export interface Task { ... }
  ```
- **数据库查询**: 使用泛型指定返回类型
  ```typescript
  const row = queryOne<{ id: string; count: number }>('SELECT id, COUNT(*) as count FROM tasks');
  ```

### 命名约定

| 类型 | 约定 | 示例 |
|------|------|------|
| 组件 | PascalCase (导出函数) | `WorkspaceDashboard`, `TaskModal` |
| Hooks | camelCase (以 use 开头) | `useErrorReport`, `useSSE` |
| 类型/接口 | PascalCase | `Task`, `WorkspaceStats` |
| 数据库表字段 | snake_case | `workspace_id`, `created_at` |
| API 路由 | 小写 + route.ts | `/api/workspaces/route.ts` |
| 常量 | UPPER_SNAKE_CASE | `DB_PATH`, `PORT` |
| 函数 | camelCase | `getHealthSummary`, `checkDb` |

### 错误处理

- **同步错误**: 使用 `try/catch`，捕获错误时转换为字符串或提取 message
  ```typescript
  try {
    // 操作
  } catch (err) {
    return { status: 'error', error: err instanceof Error ? err.message : String(err) };
  }
  ```
- **空值处理**: 使用 `??` 和 `?.` 操作符
  ```typescript
  const schemaVersion = sv?.user_version ?? 0;
  const error = err instanceof Error ? err.message : String(err);
  ```
- **非致命错误**: 使用 `console.warn` 记录而非抛出
  ```typescript
  } catch {
    // agent_health table may not exist yet — non-fatal
  }
  ```

### 组件规范

- **客户端组件**: 页面组件必须添加 `'use client'`
- **Props 类型**: 在组件上方定义接口
  ```typescript
  interface MissionQueueProps {
    workspaceId: string;
    tasks: Task[];
  }
  export function MissionQueue({ workspaceId, tasks }: MissionQueueProps) { ... }
  ```
- **状态管理**: 使用 Zustand store，hooks 放在 `src/hooks/` 目录

### 样式规范

- **Tailwind**: 使用自定义设计令牌 (mc-* 前缀)
  ```tsx
  <div className="bg-mc-bg text-mc-text border-mc-border" />
  ```
- **自定义颜色**: 定义在 `tailwind.config.ts` 的 `colors` 部分
- **字体**: monospace 使用 JetBrains Mono

### API 路由规范

- 使用 Next.js App Router 的 `route.ts` 文件
- 显式设置 `dynamic = 'force-dynamic'` 禁用静态优化
- 返回值使用 `NextResponse.json()`
- 错误时返回适当的 HTTP 状态码
  ```typescript
  return NextResponse.json({ error: 'Not found' }, { status: 404 });
  ```

---

## 目录结构

```
src/
├── app/                    # Next.js App Router 页面和 API 路由
│   ├── api/               # API 端点
│   └── page.tsx           # 首页
├── components/            # React 组件 (UI 层)
├── hooks/                 # 自定义 React hooks
├── i18n/                  # 国际化 (i18n) 模块
│   ├── index.ts          # 语言加载器和工具函数
│   └── locales/          # 语言包目录
│       ├── zh.json       # 中文语言包
│       └── en.json       # 英文语言包
├── lib/                   # 核心业务逻辑和工具函数
│   ├── db/               # 数据库相关 (better-sqlite3)
│   ├── autopilot/         # Autopilot 功能
│   ├── costs/            # 成本追踪
│   └── types.ts          # 共享类型定义
├── stores/                # Zustand 状态管理
│   └── i18n.ts          # i18n 状态管理
└── middleware.ts         # Next.js 中间件
```

---

## 国际化 (i18n)

### 概述

系统支持多语言功能，语言包位于 `src/i18n/locales/` 目录。支持的语言由目录中的语言包自动发现。

### 添加新语言

1. 在 `src/i18n/locales/` 目录创建新的语言包文件 (如 `ja.json`)
2. 在 `src/i18n/index.ts` 中更新 `REGISTERED_LOCALES` 数组
3. 在 `LANGUAGE_META` 中添加语言元数据

```typescript
// src/i18n/index.ts
export const REGISTERED_LOCALES: SupportedLanguages[] = ['zh', 'en', 'ja'];
// 添加: ja: { name: 'Japanese', nativeName: '日本語' }
```

### 使用翻译

```typescript
import { useTranslation } from '@/hooks/useTranslation';

// 在组件中使用
function MyComponent() {
  const { t, language, setLanguage, languages } = useTranslation();
  
  return (
    <>
      <h1>{t('workspace.title')}</h1>
      <select onChange={e => setLanguage(e.target.value as 'zh' | 'en')}>
        {languages.map(lang => (
          <option key={lang.code} value={lang.code}>{lang.nativeName}</option>
        ))}
      </select>
    </>
  );
}
```

### 语言优先级

1. 用户在设置中保存的语言偏好
2. 浏览器语言设置
3. 默认语言 (中文)

---

## 测试规范

- **框架**: Node.js 内置测试 (`node:test`)
- **断言**: 使用 `node:assert/strict`
- **测试文件**: `*.test.ts` 后缀，与源文件同目录
- **数据库测试**: 使用 `:memory:` 数据库隔离测试
  ```typescript
  const Database = (await import('better-sqlite3')).default;
  const db = new Database(':memory:');
  ```
- **环境变量**: 测试时设置 `DATABASE_PATH=.tmp/mission-control-test.db`

---

## Lint 规则

项目使用 ESLint (基于 `next/core-web-vitals` + `next/typescript`)：

- **已禁用规则**:
  - `@typescript-eslint/no-unused-vars` (关闭)
  - `@typescript-eslint/no-explicit-any` (关闭)

---

## 常见陷阱

1. **数据库连接**: 在 Node.js 环境中确保调用 `getDb()` 获取连接
2. **异步处理**: API 路由必须是 `async` 函数
3. **类型推断**: 数据库查询结果需要显式类型标注
4. **Zod 验证**: 使用 Zod 进行运行时数据验证
5. **SSE 连接**: 实时功能使用 Server-Sent Events，确保正确处理连接生命周期
