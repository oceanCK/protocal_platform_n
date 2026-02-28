# 协议测试平台 - 使用说明指南

## 目录

1. [平台简介](#1-平台简介)
2. [快速开始](#2-快速开始)
3. [功能模块详解](#3-功能模块详解)
4. [协议配置指南](#4-协议配置指南)
5. [API 接口文档](#5-api-接口文档)
6. [断言系统](#6-断言系统)
7. [部署指南](#7-部署指南)
8. [常见问题 FAQ](#8-常见问题-faq)

---

## 1. 平台简介

### 1.1 概述

**协议测试平台** 是一个基于 Flask + SQLite3 构建的轻量级协议调试工具。它提供了一个可视化的 Web 界面，帮助开发和测试人员快速验证各类网络协议接口。

### 1.2 核心特性

| 特性 | 说明 |
|------|------|
| 🌐 **多协议支持** | 支持 HTTP、Socket（TCP）、Protobuf 三种协议类型 |
| 📝 **YAML 配置** | 通过 YAML 文件定义协议，无需修改代码即可扩展 |
| 🔄 **热加载** | 新增/修改协议配置后无需重启，刷新页面即可生效 |
| ✅ **断言验证** | 支持自定义 Python 表达式进行响应断言 |
| 📊 **并发测试** | 支持设置并发数进行批量调用 |
| 📜 **历史记录** | 自动记录用户操作历史，便于追溯 |
| 🎯 **预设用例** | 每个协议可配置多组测试用例，一键切换参数 |

### 1.3 技术栈

- **后端框架**: Flask (Python 3.10+)
- **数据库**: SQLite3
- **日志系统**: Loguru
- **前端**: 原生 HTML/CSS/JavaScript + Font Awesome 图标
- **协议支持**: HTTP (requests)、Socket (原生 TCP)、Protobuf (pure-protobuf)

---

## 2. 快速开始

### 2.1 环境要求

- Python 3.10 或更高版本
- 支持 Windows / Linux / macOS

### 2.2 安装步骤

#### 方式一：使用 Conda（推荐）

```bash
# 进入项目目录
cd /path/to/protocal_platform

# 一键创建环境并安装依赖
conda env create -f environment.yml

# 激活环境
conda activate protocol-demo
```

#### 方式二：使用 venv

**Windows (PowerShell):**
```powershell
cd .\protocal_platform
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

**macOS / Linux:**
```bash
cd ./protocal_platform
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 2.3 启动服务

```bash
python run.py
```

启动成功后，访问 [http://127.0.0.1:5000](http://127.0.0.1:5000) 即可进入平台。

### 2.4 目录结构

```text
protocal_platform/
├── run.py                 # 启动入口
├── config.yaml            # 全局配置文件
├── requirements.txt       # Python 依赖
├── environment.yml        # Conda 环境配置
│
├── app/                   # 应用主目录
│   ├── __init__.py        # App Factory
│   ├── config.py          # 配置加载逻辑
│   ├── database.py        # 数据库模型
│   ├── blueprints/        # Flask 路由蓝图
│   │   ├── api.py         # API 接口
│   │   └── main.py        # 页面路由
│   ├── connect/           # 协议连接适配器
│   │   ├── base.py        # 基础类
│   │   ├── http.py        # HTTP 连接器
│   │   ├── socket.py      # Socket 连接器
│   │   └── protobuf.py    # Protobuf 连接器
│   └── protos/            # Protobuf 协议定义
│       └── game_pure.py   # 示例协议
│
├── test_cases/            # 协议配置目录（YAML）
│   ├── game_login.yaml    # Protobuf 协议示例
│   ├── http_test.yaml     # HTTP 协议示例
│   └── socket_test.yaml   # Socket 协议示例
│
├── documents/             # 文档目录
├── templates/             # HTML 模板
├── static/                # 静态资源
└── logs/                  # 日志文件目录
```

---

## 3. 功能模块详解

### 3.1 协议测试

这是平台的核心功能模块，用于调试和测试各类协议接口。

#### 操作步骤：

1. **选择协议** - 从下拉列表中选择要测试的协议
2. **配置参数** - 系统自动生成参数表单，填写测试数据
3. **选择预设用例**（可选）- 点击预设用例按钮快速填充参数
4. **设置高级选项**（可选）
   - 调用并发数：设置同时发起的请求数量（1-50）
   - 启用随机参数：在响应中附加随机数信息
5. **发起调用** - 点击按钮执行测试
6. **查看结果** - 响应结果会以 JSON 格式展示

#### 界面说明：

| 区域 | 说明 |
|------|------|
| 选择协议 | 下拉选择已配置的协议 |
| 请求参数 | 动态生成的参数输入表单 |
| 预设用例 | 配置文件中定义的测试用例快捷按钮 |
| 响应结果 | 显示调用返回的 JSON 数据 |
| 协议说明 | 显示协议的描述信息 |

### 3.2 协议清单

以表格形式展示系统中所有已配置的协议信息。

| 列名 | 说明 |
|------|------|
| ID | 协议的唯一标识（自动生成） |
| 协议名称 | 配置中定义的 `name` 字段 |
| 类型 | 协议类型（HTTP/Socket/Protobuf） |
| 说明 | 协议的描述信息 |
| 服务器信息 | 目标服务器地址 |
---

## 4. 协议配置指南

### 4.1 配置文件位置

所有协议配置文件存放在 `test_cases/` 目录下，每个 `.yaml` 文件代表一个协议。

### 4.2 配置字段说明

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `name` | String | ✅ | 协议名称，显示在列表中 |
| `call_type` | String | ✅ | 调用类型：`http`、`socket`、`protobuf` |
| `target_config` | Object | ✅ | 目标服务器配置 |
| `description` | String | ❌ | 协议描述说明 |
| `params` | Object | ❌ | 参数定义，用于生成输入表单 |
| `assertions` | Array | ❌ | 默认断言规则列表 |
| `sample_return` | Object | ❌ | 示例返回值 |
| `test_cases` | Array | ❌ | 预设测试用例列表 |

### 4.3 HTTP 协议配置

```yaml
name: "用户信息接口"
call_type: "http"
description: "获取用户详细信息"

target_config:
  url: "/api/user/info"          # 相对路径（会拼接全局 URL）或完整 URL
  method: "POST"                  # HTTP 方法：GET、POST、PUT、DELETE

params:
  user_id:
    type: "integer"
    default: 10001
  include_profile:
    type: "boolean"
    default: true

assertions:
  - "response['code'] == 0"
  - "response['data']['user_id'] == params['user_id']"

sample_return:
  code: 0
  message: "success"
  data:
    user_id: 10001
    username: "test_user"

test_cases:
  - name: "普通用户"
    params:
      user_id: 10001
      include_profile: true
  - name: "VIP用户"
    params:
      user_id: 88888
      include_profile: true
```

### 4.4 Socket 协议配置

```yaml
name: "TCP Echo 测试"
call_type: "socket"
description: "TCP Socket 回显测试"

target_config:
  host: "127.0.0.1"              # 服务器 IP
  port: 8888                      # 服务器端口

params:
  msg:
    type: "string"
    default: "ping"

sample_return:
  response: "pong"

test_cases:
  - name: "Ping 测试"
    params:
      msg: "ping"
```

### 4.5 Protobuf 协议配置

> 详细说明请参阅 [PROTO_GUIDE.md](./PROTO_GUIDE.md)

```yaml
name: "游戏登录协议"
call_type: "protobuf"
description: "模拟游戏客户端登录请求"

target_config:
  host: "127.0.0.1"
  port: 9000
  proto_module: "app.protos.game_pure"    # Python 模块路径
  request_class: "LoginRequest"            # 请求类名
  response_class: "LoginResponse"          # 响应类名

params:
  username:
    type: "string"
    default: "test_user"
  password:
    type: "string"
    default: "password123"
  server_id:
    type: "integer"
    default: 1001

sample_return:
  result_code: 0
  token: "abcdef-123456"

test_cases:
  - name: "常规登录"
    params:
      username: "player1"
      password: "123456"
      server_id: 1001
  - name: "密码错误测试"
    params:
      username: "player1"
      password: "wrong_password"
      server_id: 1001
```

### 4.6 参数类型

`params` 中支持以下类型：

| 类型 | 说明 | 示例 |
|------|------|------|
| `string` | 字符串 | `"hello"` |
| `integer` / `number` | 整数 | `100` |
| `boolean` | 布尔值 | `true` / `false` |

---

## 5. API 接口文档

### 5.1 接口列表

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/protocols` | 获取协议列表 |
| GET | `/api/doc` | 获取所有协议详情 |
| GET | `/api/protocol/<id>` | 获取单个协议详情 |
| POST | `/api/protocol/<id>/call` | 发起协议调用 |
| POST | `/api/login` | 用户登录 |

### 5.2 协议调用接口详解

**请求地址：** `POST /api/protocol/<protocol_id>/call`

**请求体（JSON）：**

```json
{
  "params": {
    "user_id": 12345,
    "type": "vip"
  },
  "concurrency": 1,
  "with_random": false,
  "assertions": [
    "response['code'] == 0",
    "len(response['data']) > 0"
  ]
}
```

**请求字段说明：**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `params` | Object | ❌ | 协议请求参数 |
| `concurrency` | Integer | ❌ | 并发数，默认 1 |
| `with_random` | Boolean | ❌ | 是否在响应中包含随机数 |
| `assertions` | Array | ❌ | 自定义断言列表（覆盖默认断言） |

**响应示例：**

```json
{
  "index": 1,
  "request_params": {
    "user_id": 12345,
    "type": "vip"
  },
  "response": {
    "code": 0,
    "message": "success",
    "data": { ... }
  },
  "assertions": [
    { "rule": "response['code'] == 0", "status": "pass" },
    { "rule": "len(response['data']) > 0", "status": "pass" }
  ],
  "timestamp": "2026-01-19T10:00:00Z"
}
```

---

## 6. 断言系统

### 6.1 断言语法

断言使用 **Python 表达式** 编写，支持以下内置变量：

| 变量 | 说明 |
|------|------|
| `response` | 协议响应数据（字典格式） |
| `params` | 请求参数（字典格式） |

### 6.2 可用函数

| 函数 | 说明 |
|------|------|
| `len()` | 获取长度 |
| `str()` | 转为字符串 |
| `int()` | 转为整数 |
| `float()` | 转为浮点数 |
| `bool()` | 转为布尔值 |
| `list()` | 转为列表 |
| `dict()` | 转为字典 |

### 6.3 断言示例

```yaml
assertions:
  # 检查返回码
  - "response['code'] == 0"
  
  # 检查数据不为空
  - "len(response['data']['items']) > 0"
  
  # 验证返回的用户 ID 与请求参数一致
  - "response['data']['user_id'] == params['user_id']"
  
  # 检查字符串包含
  - "'success' in response['message']"
  
  # 检查数值范围
  - "response['data']['level'] >= 1 and response['data']['level'] <= 100"
```

### 6.4 断言结果状态

| 状态 | 说明 |
|------|------|
| `pass` | 断言通过 |
| `fail` | 断言失败（表达式结果为 False） |
| `error` | 断言执行出错（语法错误或字段不存在） |

---

## 7. 部署指南

### 7.1 开发模式

```bash
python run.py
```

### 7.2 生产部署 - Windows（Waitress）

```bash
# 安装 Waitress
pip install waitress

# 启动服务
waitress-serve --listen=0.0.0.0:5000 run:app
```

### 7.3 生产部署 - Linux（Gunicorn）

```bash
# 安装 Gunicorn
pip install gunicorn

# 启动服务（2 个 worker 进程）
gunicorn -w 2 -b 0.0.0.0:5000 run:app
```

### 7.4 全局配置

编辑 `config.yaml` 文件：

```yaml
app:
  title: "协议测试平台"              # 页面标题
  secret_key: "your-secret-key"     # Flask 密钥（生产环境请更换）
  db_path: "app.db"                  # 数据库文件路径
  log_file: "logs/app.log"           # 日志文件路径
  test_cases_path: "test_cases"      # 协议配置目录
  game_server: "http://your-server.com"  # 默认服务器地址
```

---

## 8. 常见问题 FAQ

### Q1: 如何新增一个协议？

1. 在 `test_cases/` 目录下创建新的 `.yaml` 文件
2. 按照配置格式编写协议定义
3. 保存文件，刷新页面即可看到新协议

### Q2: 协议配置修改后需要重启吗？

不需要。协议配置是**实时读取**的，修改后刷新页面即可生效。

### Q3: 如何使用 Protobuf 协议？

1. 在 `app/protos/` 目录下创建 Python 文件定义数据结构
2. 在 `test_cases/` 目录下创建 YAML 配置
3. 详细步骤请参阅 [PROTO_GUIDE.md](./PROTO_GUIDE.md)

### Q4: 协议 ID 是如何生成的？

协议 ID 根据 `test_cases/` 目录下的文件名**按字母顺序排序**后自动生成。如果需要固定 ID，建议给文件名添加数字前缀（如 `01_login.yaml`）。

### Q5: 数据库存储了什么？

- `settings` 表：全局设置（如默认服务器地址）
- `history` 表：用户操作历史记录
- **注意**：协议定义不存储在数据库中，而是实时读取自 YAML 文件

### Q6: 日志文件在哪里？

默认在 `logs/app.log`，可通过 `config.yaml` 中的 `log_file` 配置修改路径。

### Q7: 如何批量测试？

设置"调用并发数"大于 1，即可同时发起多个请求。所有请求使用相同的参数，适合压力测试场景。

### Q8: 断言执行报错 "error" 怎么办？

检查以下几点：
1. 断言表达式语法是否正确
2. 访问的字段在响应中是否存在
3. 数据类型是否匹配

---

## 版本信息

- **当前版本**：1.0.0
- **最后更新**：2026年1月

---

## 相关文档

- [Protobuf 协议指南](./PROTO_GUIDE.md) - Protobuf 协议的详细使用说明
- [README.md](../README.md) - 项目自述文件

