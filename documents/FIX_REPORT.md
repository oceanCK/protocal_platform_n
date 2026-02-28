# 协议测试平台 — 问题修复报告

> 修复日期: 2026-02-28

---

## 修复概览

| # | 问题 | 严重级别 | 涉及文件 | 状态 |
|---|------|---------|---------|------|
| 1 | `battle` 蓝图不存在导致启动崩溃 | **P0** | `app/__init__.py`, `app/blueprints/__init__.py` | ✅ 已修复 |
| 2 | `eval()` 执行用户断言存在代码注入风险 | **P0** | `app/blueprints/api.py` | ✅ 已修复 |
| 3 | `secret_key` 硬编码弱密钥 | **P0** | `app/config.py` | ✅ 已修复 |
| 4 | `debug=True` 硬编码 | **P0** | `run.py` | ✅ 已修复 |
| 5 | 每次请求重复扫描文件系统加载用例 | **P1** | `app/blueprints/api.py` | ✅ 已修复 |
| 6 | 协议 ID 不稳定，增删文件后 ID 全变 | **P1** | `app/blueprints/api.py` | ✅ 已修复 |
| 7 | 并发调用实际为串行执行 | **P1** | `app/blueprints/api.py` | ✅ 已修复 |
| 8 | SQLite 并发写入可能报 "database is locked" | **P1** | `app/database.py` | ✅ 已修复 |
| 9 | Socket 响应大于 4096 字节时数据截断 | **P2** | `app/connect/socket.py` | ✅ 已修复 |

---

## 详细说明

### 1. 移除 `battle` 蓝图引用 (P0)

**问题:** `app/__init__.py` 和 `app/blueprints/__init__.py` 导入了 `battle` 模块，但 `app/blueprints/battle.py` 文件不存在，导致应用无法启动。

**修复:** 从两个文件中删除了所有 `battle` 相关的 import 和注册语句。

---

### 2. 替换 `eval()` 为安全断言引擎 (P0)

**问题:** 原代码使用 `eval()` 执行用户提供的断言规则：
```python
is_pass = bool(eval(str(rule), {"__builtins__": None}, context))
```
虽然设置了 `__builtins__: None`，但攻击者可通过 `().__class__.__bases__[0].__subclasses__()` 等方式逃逸沙箱，执行任意 Python 代码。

**修复:** 实现了一个安全断言引擎 `safe_evaluate_assertion()`，特点：
- **白名单运算符:** 仅支持 `==`, `!=`, `>`, `>=`, `<`, `<=`, `in`, `not in`, `contains`, `is_true`, `is_false`, `is_none`, `is_not_none`, `len_eq`, `len_gt`, `len_lt`
- **安全路径解析:** 通过 `_resolve_path()` 安全地访问嵌套字典/列表，不执行任何代码
- **两种格式支持:**
  - **字典格式 (推荐):** `{"field": "response.code", "op": "==", "expected": 0}`
  - **字符串格式 (向后兼容):** `"response.code == 0"`
- **使用 `ast.literal_eval`** 解析期望值，仅允许字面量

**YAML 断言写法示例:**
```yaml
assertions:
  # 字典格式 (推荐)
  - field: "response.code"
    op: "=="
    expected: 0
  - field: "response.data.items"
    op: "len_gt"
    expected: 0
  - field: "response.message"
    op: "contains"
    expected: "success"
  
  # 字符串格式 (向后兼容)
  - "response.code == 0"
  - "response.status != 'error'"
  
  # 布尔检查
  - "response.success"
```

---

### 3. 修复 `secret_key` 弱密钥 (P0)

**问题:** `config.yaml` 中硬编码 `secret_key: "dev-secret-key"`，攻击者可以伪造 Flask Session。

**修复:** `app/config.py` 中密钥获取逻辑改为三级回退：
1. 环境变量 `FLASK_SECRET_KEY` (最高优先级，推荐生产使用)
2. `config.yaml` 中配置的值 (如果不是默认的 `dev-secret-key`)
3. 自动生成 `secrets.token_hex(32)` 随机密钥

**生产部署时设置环境变量:**
```bash
# Linux
export FLASK_SECRET_KEY="your-strong-random-key-here"

# Windows PowerShell
$env:FLASK_SECRET_KEY="your-strong-random-key-here"
```

---

### 4. Debug 模式改为环境变量控制 (P0)

**问题:** `run.py` 中 `debug=True` 硬编码，生产环境暴露 Werkzeug debugger 可执行任意代码。

**修复:** 改为通过环境变量 `FLASK_DEBUG` 控制，默认开发模式 `1`。

```bash
# 生产环境
export FLASK_DEBUG=0
python run.py

# 或使用 Gunicorn (推荐)
gunicorn -w 4 -b 0.0.0.0:5005 "run:app"
```

---

### 5. Test Cases 加载缓存 (P1)

**问题:** `load_all_test_cases()` 在每个 API 请求中都会遍历 `test_cases/` 目录并解析所有 YAML 文件，多用户场景下造成大量重复 I/O。

**修复:** 实现了双层缓存机制：
- **时间缓存 (TTL):** 30 秒内直接返回缓存数据，不做任何 I/O
- **文件变更检测:** TTL 过期后检查 YAML 文件的最新修改时间，如果没变则刷新 TTL 继续使用缓存

新增/修改 YAML 文件后，最多 30 秒自动生效。

---

### 6. 协议 ID 改为稳定标识 (P1)

**问题:** 原来 ID 是遍历时自增的 `idx++`，如果 `test_cases/` 中增删文件，所有协议的 ID 都会变化，导致前端缓存的链接/ID 指向错误的协议。

**修复:** 使用 `_generate_stable_id(module_name, filename)` 基于 `模块名/文件名` 的 MD5 哈希生成稳定数字 ID。同一个 YAML 文件无论何时加载，ID 始终不变。

---

### 7. 并发调用改用线程池 (P1)

**问题:** 原来的"并发"调用实际是串行列表推导：
```python
results = [build_response(i + 1) for i in range(concurrency)]
```
50 个请求会串行执行，每个超时 5 秒最差阻塞 250 秒，且会卡死 Flask 单线程。

**修复:** 使用 `concurrent.futures.ThreadPoolExecutor`：
- 单次请求仍走简单路径（无线程池开销）
- 多并发时使用线程池，最大 20 线程
- 结果按 index 排序后返回
- 单个线程失败不影响其他请求

---

### 8. SQLite 并发写入优化 (P1)

**问题:** SQLite 默认 journal 模式为 DELETE，多用户同时写入（如保存历史记录）时会相互阻塞，可能抛出 `database is locked` 错误。

**修复:**
- 连接时设置 `timeout=10`（等待锁释放最长 10 秒）
- 启用 `PRAGMA journal_mode=WAL`（Write-Ahead Logging），允许并发读写

---

### 9. Socket 循环读取完整响应 (P2)

**问题:** 原来只调用一次 `s.recv(4096)`，如果响应大于 4096 字节会导致 JSON 不完整，解析失败。

**修复:** 改为循环读取，直到连接关闭或超时，拼接所有数据块后再解析 JSON。

---

## 文件变更清单

| 文件 | 变更类型 | 说明 |
|------|---------|------|
| `app/__init__.py` | 修改 | 移除 battle 蓝图导入和注册 |
| `app/blueprints/__init__.py` | 修改 | 移除 battle 导入和导出 |
| `app/blueprints/api.py` | **重构** | 安全断言引擎、缓存、稳定ID、线程池并发 |
| `app/config.py` | 修改 | secret_key 三级回退逻辑 |
| `app/database.py` | 修改 | SQLite WAL 模式 + 连接超时 |
| `app/connect/socket.py` | 修改 | 循环读取完整 TCP 响应 |
| `run.py` | 修改 | debug 模式改为环境变量控制 |

---

## 仍建议后续改进（未在本次修复中处理）

| 项目 | 建议 |
|------|------|
| 身份认证 | 当前无密码验证，建议加入 flask-login 或 JWT |
| 权限控制 | 删除/清空历史记录应校验用户身份 |
| CSRF 保护 | POST 请求应加 CSRF token (flask-wtf) |
| HTTPS | 生产部署应在 Nginx 层配置 TLS 证书 |
| 数据库 | 高并发场景建议迁移到 PostgreSQL |
| WSGI 服务器 | 生产环境使用 Gunicorn/Waitress 替代 Flask 内建服务器 |
