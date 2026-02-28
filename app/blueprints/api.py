import json
import random
import os
import re
import time
import hashlib
import operator
import yaml
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor, as_completed
from flask import Blueprint, jsonify, request, session, current_app
from loguru import logger
from app.database import db
from app.connect import execute_protocol, log_protocol_history
from app.config import GAME_SERVER, TEST_CASES_PATH

# 创建 API 蓝图
bp = Blueprint('api', __name__, url_prefix='/api')

# ========== 安全断言引擎 ==========

# 支持的比较运算符白名单
_SAFE_OPS = {
    "==": operator.eq,
    "!=": operator.ne,
    ">": operator.gt,
    ">=": operator.ge,
    "<": operator.lt,
    "<=": operator.le,
    "in": lambda a, b: a in b,
    "not in": lambda a, b: a not in b,
    "contains": lambda a, b: b in a,
    "is_true": lambda a, _: bool(a),
    "is_false": lambda a, _: not bool(a),
    "is_none": lambda a, _: a is None,
    "is_not_none": lambda a, _: a is not None,
    "len_eq": lambda a, b: len(a) == b,
    "len_gt": lambda a, b: len(a) > b,
    "len_lt": lambda a, b: len(a) < b,
}

def _resolve_path(data, path: str):
    """安全地按路径从嵌套字典/列表中取值，如 'response.data.items[0].name'"""
    current = data
    for part in re.split(r'\.|(?=\[)', path):
        if not part:
            continue
        # 处理数组索引 [0]
        idx_match = re.match(r'\[(\d+)\]', part)
        if idx_match:
            index = int(idx_match.group(1))
            if not isinstance(current, (list, tuple)) or index >= len(current):
                raise KeyError(f"Index {index} out of range")
            current = current[index]
        else:
            if isinstance(current, dict):
                if part not in current:
                    raise KeyError(f"Key '{part}' not found")
                current = current[part]
            else:
                raise KeyError(f"Cannot access '{part}' on {type(current).__name__}")
    return current

def safe_evaluate_assertion(rule, response_data, request_params):
    """
    安全断言引擎，替代 eval()。
    
    支持两种格式:
    1. 字典格式: {"field": "response.status", "op": "==", "expected": "ok"}
    2. 简单字符串格式 (向后兼容): "response.status == 'ok'"
    
    可用的根变量: response, params
    """
    context_root = {
        "response": response_data,
        "params": request_params,
    }
    
    if isinstance(rule, dict):
        # 字典格式断言
        field_path = rule.get("field", "")
        op_name = rule.get("op", "==")
        expected = rule.get("expected")
        
        op_func = _SAFE_OPS.get(op_name)
        if not op_func:
            return {"rule": str(rule), "status": "error", "message": f"Unsupported operator: {op_name}"}
        
        # 解析字段路径的根变量
        parts = field_path.split(".", 1)
        root_key = parts[0]
        sub_path = parts[1] if len(parts) > 1 else None
        
        if root_key not in context_root:
            return {"rule": str(rule), "status": "error", "message": f"Unknown variable: {root_key}"}
        
        actual = context_root[root_key]
        if sub_path:
            actual = _resolve_path(actual, sub_path)
        
        is_pass = op_func(actual, expected)
        return {"rule": str(rule), "status": "pass" if is_pass else "fail"}
    
    elif isinstance(rule, str):
        # 向后兼容：简单字符串格式，如 "response.code == 0"
        # 支持的模式: <path> <op> <value>
        pattern = r'^([\w.\[\]]+)\s+(==|!=|>=?|<=?|in|not\s+in|contains)\s+(.+)$'
        m = re.match(pattern, rule.strip())
        if not m:
            # 尝试作为布尔检查: "response.success"
            bool_pattern = r'^([\w.\[\]]+)$'
            bm = re.match(bool_pattern, rule.strip())
            if bm:
                field_path = bm.group(1)
                parts = field_path.split(".", 1)
                root_key = parts[0]
                sub_path = parts[1] if len(parts) > 1 else None
                if root_key not in context_root:
                    return {"rule": rule, "status": "error", "message": f"Unknown variable: {root_key}"}
                actual = context_root[root_key]
                if sub_path:
                    actual = _resolve_path(actual, sub_path)
                return {"rule": rule, "status": "pass" if bool(actual) else "fail"}
            return {"rule": rule, "status": "error", "message": "Unrecognized assertion format"}
        
        field_path = m.group(1)
        op_name = m.group(2).strip()
        raw_expected = m.group(3).strip()
        
        # 解析期望值 (安全的字面量解析)
        try:
            import ast
            expected = ast.literal_eval(raw_expected)
        except (ValueError, SyntaxError):
            expected = raw_expected  # 当作字符串
        
        op_func = _SAFE_OPS.get(op_name)
        if not op_func:
            return {"rule": rule, "status": "error", "message": f"Unsupported operator: {op_name}"}
        
        parts = field_path.split(".", 1)
        root_key = parts[0]
        sub_path = parts[1] if len(parts) > 1 else None
        
        if root_key not in context_root:
            return {"rule": rule, "status": "error", "message": f"Unknown variable: {root_key}"}
        
        actual = context_root[root_key]
        if sub_path:
            actual = _resolve_path(actual, sub_path)
        
        is_pass = op_func(actual, expected)
        return {"rule": rule, "status": "pass" if is_pass else "fail"}
    else:
        return {"rule": str(rule), "status": "error", "message": "Invalid rule type"}


# ========== Test Cases 缓存 ==========

_test_cases_cache = {
    "data": None,
    "timestamp": 0,
    "dir_mtime": 0,
}
_CACHE_TTL = 30  # 缓存有效期(秒)

def _get_dir_mtime(directory):
    """获取目录树的最新修改时间(用于缓存失效检测)"""
    latest = 0
    try:
        for root, dirs, files in os.walk(directory):
            for f in files:
                if f.endswith(('.yaml', '.yml')):
                    mtime = os.path.getmtime(os.path.join(root, f))
                    if mtime > latest:
                        latest = mtime
    except OSError:
        pass
    return latest

def get_test_cases_dir():
    return str(TEST_CASES_PATH)

def _generate_stable_id(module_name, filename):
    """根据模块名+文件名生成稳定的数字 ID (不随文件增删变化)"""
    key = f"{module_name}/{filename}"
    # 取 hash 前8位转为整数, 确保唯一且稳定
    return int(hashlib.md5(key.encode()).hexdigest()[:8], 16)

def load_all_test_cases():
    """从 test_cases 目录加载所有 yaml 配置（带缓存，递归扫描子目录）"""
    directory = get_test_cases_dir()
    
    if not os.path.exists(directory):
        logger.warning(f"Test cases directory not found: {directory}")
        return []

    # 检查缓存是否仍然有效
    now = time.time()
    if (_test_cases_cache["data"] is not None 
            and now - _test_cases_cache["timestamp"] < _CACHE_TTL):
        return _test_cases_cache["data"]
    
    # 检查文件是否有变更
    dir_mtime = _get_dir_mtime(directory)
    if (_test_cases_cache["data"] is not None 
            and dir_mtime == _test_cases_cache["dir_mtime"]):
        _test_cases_cache["timestamp"] = now
        return _test_cases_cache["data"]

    cases = []
    # 遍历 test_cases 下的子目录作为模块分类
    for entry in sorted(os.listdir(directory)):
        subdir = os.path.join(directory, entry)
        if not os.path.isdir(subdir):
            continue
        
        module_name = entry
        files = sorted([f for f in os.listdir(subdir) if f.endswith('.yaml') or f.endswith('.yml')])
        
        for filename in files:
            filepath = os.path.join(subdir, filename)
            try:
                with open(filepath, 'r', encoding='utf-8') as f:
                    content = yaml.safe_load(f)
                    if not isinstance(content, dict):
                        continue
                    
                    # 使用基于 模块名/文件名 的稳定 ID
                    stable_id = _generate_stable_id(module_name, filename)
                    cases.append({
                        "id": stable_id,
                        "module": module_name,
                        "name": content.get("name", filename),
                        "description": content.get("description", ""),
                        "params": content.get("params", {}),
                        "sample_return": content.get("sample_return", {}),
                        "assertions": content.get("assertions", []),
                        "call_type": content.get("call_type", "http"),
                        "target_config": content.get("target_config", {}),
                        "test_cases": content.get("test_cases", []),
                        "file_source": filename 
                    })
            except Exception as e:
                logger.error(f"Failed to load test case {module_name}/{filename}: {e}")
    
    # 更新缓存
    _test_cases_cache["data"] = cases
    _test_cases_cache["timestamp"] = now
    _test_cases_cache["dir_mtime"] = dir_mtime
    logger.debug(f"Test cases cache refreshed: {len(cases)} cases loaded")
    
    return cases

@bp.route("/protocols", methods=["GET"])
def get_protocols():
    """获取所有协议列表"""
    cases = load_all_test_cases()
    module_filter = request.args.get("module", "").strip()
    if module_filter:
        cases = [c for c in cases if c["module"] == module_filter]
    # 返回 ID、Name 和 Module 给下拉列表使用
    return jsonify([{"id": c["id"], "name": c["name"], "module": c["module"]} for c in cases])


@bp.route("/modules", methods=["GET"])
def get_modules():
    """获取所有模块（test_cases 下的子目录）列表"""
    directory = get_test_cases_dir()
    modules = []
    if os.path.exists(directory):
        for entry in sorted(os.listdir(directory)):
            if os.path.isdir(os.path.join(directory, entry)):
                modules.append(entry)
    return jsonify(modules)

@bp.route("/doc", methods=["GET"])
def get_doc():
    """获取所有协议的清单列表"""
    cases = load_all_test_cases()
    return jsonify(cases)

@bp.route("/protocol/<int:protocol_id>", methods=["GET"])
def get_protocol_detail(protocol_id: int):
    """获取单个协议详细信息"""
    cases = load_all_test_cases()
    # 查找匹配 ID 的 case
    case = next((c for c in cases if c["id"] == protocol_id), None)
    
    if not case:
        return jsonify({"error": "protocol not found"}), 404
        
    return jsonify(case)


@bp.route("/protocol/<int:protocol_id>/call", methods=["POST"])
def call_protocol(protocol_id: int):
    """发起协议调用"""
    cases = load_all_test_cases()
    # 查找匹配 ID 的 case
    case = next((c for c in cases if c["id"] == protocol_id), None)
    
    if not case:
        return jsonify({"error": "protocol not found"}), 404

    payload = request.get_json(silent=True) or {}
    params = payload.get("params", {})
    # 优先使用 api 传入的断言，没传则使用配置中默认的
    assertions = payload.get("assertions")
    concurrency = int(payload.get("concurrency", 1))
    with_random = bool(payload.get("with_random", False))

    if assertions is None:
        assertions = case.get("assertions", [])

    base_return = case.get("sample_return", {})
    protocol_name = case.get("name", "Unknown Protocol")

    # 并发模拟函数
    def build_response(index: int):
        # 尝试调用后端具体逻辑
        # execute_protocol 现在支持传入 dict 类型的 target_config
        real_response = execute_protocol(case, params)
        final_data = real_response if real_response else base_return
        
        # 执行自定义断言 (使用安全断言引擎，不再使用 eval)
        assertion_results = []
        if assertions:
            for rule in assertions:
                try:
                    result = safe_evaluate_assertion(rule, final_data, params)
                    assertion_results.append(result)
                except Exception as e:
                    assertion_results.append({"rule": str(rule), "status": "error", "message": str(e)})

        resp = {
            "index": index,
            "request_params": params,
            "response": final_data,
            "assertions": assertion_results,
            "timestamp": datetime.utcnow().isoformat() + "Z",
        }
        if with_random:
            resp["random"] = {
                "seed": random.randint(1, 999999),
                "value": random.random(),
            }
        return resp

    # 使用线程池实现真正的并发调用
    actual_concurrency = max(concurrency, 1)
    if actual_concurrency == 1:
        results = [build_response(1)]
    else:
        results = []
        with ThreadPoolExecutor(max_workers=min(actual_concurrency, 20)) as executor:
            futures = {executor.submit(build_response, i + 1): i for i in range(actual_concurrency)}
            for future in as_completed(futures):
                try:
                    results.append(future.result())
                except Exception as e:
                    results.append({"index": futures[future] + 1, "error": str(e)})
        results.sort(key=lambda r: r.get("index", 0))

    # 尝试记录历史
    if session.get("username"):
        try:
             # 解析目标地址用于记录
            target_config = case.get("target_config", {})
            call_type = (case.get("call_type") or "socket").lower()
            if call_type == "http":
                # 再次获取 global setting 以拼凑完整 URL (仅做展示用)
                global_url = db.get_setting("global_target_url", GAME_SERVER)
                rel_url = target_config.get("url", "")
                from urllib.parse import urljoin
                target_info = urljoin(global_url, rel_url) if not rel_url.startswith("http") else rel_url
            else:
                target_info = f"{target_config.get('host')}:{target_config.get('port')}"
            
            # 记录所有结果（如果需要详细记录每一条，这里简化为只记录第一条的参数，但 result 放列表）
            # 或者按照原逻辑，这里将 results 作为 response_body 存入
            log_protocol_history(
                session.get("username"),
                protocol_name,
                target_info,
                params, 
                results if len(results) > 1 else results[0],
                assertions
            )
        except Exception as e:
            logger.error(f"Failed to log history: {e}")

    if concurrency == 1:
        return jsonify(results[0])
    else:
        return jsonify(results)

@bp.route("/login", methods=["POST"])
def login():
    """模拟登录"""
    payload = request.get_json(silent=True) or {}
    username = (payload.get("username") or "").strip()
    
    if not username:
        return jsonify({"error": "username required"}), 400
        
    session["username"] = username
    logger.info(f"User login: {username}")
    return jsonify({"ok": True, "username": username})


@bp.route("/logout", methods=["POST"])
def logout():
    """退出登录"""
    username = session.pop("username", None)
    if username:
        logger.info(f"User logout: {username}")
    return jsonify({"ok": True})


@bp.route("/history", methods=["GET"])
def get_history():
    """获取历史测试记录"""
    limit = request.args.get("limit", 50, type=int)
    offset = request.args.get("offset", 0, type=int)
    username = request.args.get("username", "").strip()
    
    conn = db.connection
    
    if username:
        rows = conn.execute(
            """SELECT id, username, protocol_name, target_url, request_body, 
               response_body, assertions, created_at 
               FROM history WHERE username = ? ORDER BY created_at DESC LIMIT ? OFFSET ?""",
            (username, limit, offset)
        ).fetchall()
    else:
        rows = conn.execute(
            """SELECT id, username, protocol_name, target_url, request_body, 
               response_body, assertions, created_at 
               FROM history ORDER BY created_at DESC LIMIT ? OFFSET ?""",
            (limit, offset)
        ).fetchall()
    
    result = []
    for row in rows:
        result.append({
            "id": row["id"],
            "username": row["username"],
            "protocol_name": row["protocol_name"],
            "target_url": row["target_url"],
            "request_body": json.loads(row["request_body"]) if row["request_body"] else {},
            "response_body": json.loads(row["response_body"]) if row["response_body"] else {},
            "assertions": json.loads(row["assertions"]) if row["assertions"] else [],
            "created_at": row["created_at"]
        })
    
    return jsonify(result)


@bp.route("/history/<int:history_id>", methods=["GET"])
def get_history_detail(history_id: int):
    """获取单条历史记录详情"""
    conn = db.connection
    row = conn.execute(
        """SELECT id, username, protocol_name, target_url, request_body, 
           response_body, assertions, created_at 
           FROM history WHERE id = ?""",
        (history_id,)
    ).fetchone()
    
    if not row:
        return jsonify({"error": "record not found"}), 404
    
    return jsonify({
        "id": row["id"],
        "username": row["username"],
        "protocol_name": row["protocol_name"],
        "target_url": row["target_url"],
        "request_body": json.loads(row["request_body"]) if row["request_body"] else {},
        "response_body": json.loads(row["response_body"]) if row["response_body"] else {},
        "assertions": json.loads(row["assertions"]) if row["assertions"] else [],
        "created_at": row["created_at"]
    })


@bp.route("/history/<int:history_id>", methods=["DELETE"])
def delete_history(history_id: int):
    """删除单条历史记录"""
    conn = db.connection
    conn.execute("DELETE FROM history WHERE id = ?", (history_id,))
    conn.commit()
    return jsonify({"ok": True})


@bp.route("/history/clear", methods=["POST"])
def clear_history():
    """清空所有历史记录"""
    conn = db.connection
    conn.execute("DELETE FROM history")
    conn.commit()
    return jsonify({"ok": True})
