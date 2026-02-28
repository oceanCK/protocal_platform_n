# 新协议接口接入指南

本文档以 `player_basedata.py` 为标准示例，详细说明如何在本协议测试平台中接入新的 Protobuf 协议接口。

---

## 一、接入流程概览

接入新协议只需 **2 步**：

| 步骤 | 操作 | 目录位置 |
|------|------|----------|
| 1 | 定义协议消息类 (Python) | `app/protos/` |
| 2 | 创建测试用例配置 (YAML) | `test_cases/` |

完成后重启服务即可在 Web 界面看到新协议。

---

## 二、步骤 1：定义协议消息类

### 2.1 文件位置

在 `app/protos/` 目录下创建新的 Python 文件，命名规范：`模块名.py`

**示例**：`app/protos/player_basedata.py`

### 2.2 必需的导入

```python
from dataclasses import dataclass, field
from typing import List
from pure_protobuf.types import int32, int64
from pure_protobuf.annotations import Field
```

### 2.3 消息类定义规范

每个消息使用 `@dataclass` 装饰器定义，字段使用 `Field(序号, default=默认值)` 注解。

#### 基础数据类型对照表

| Proto 类型 | Python 类型 | 说明 |
|------------|-------------|------|
| int32 | `int32` | 32位整数 |
| int64 | `int64` | 64位整数（时间戳等） |
| string | `str` | 字符串 |
| repeated int32 | `List[int32]` | 整数数组 |
| repeated string | `List[str]` | 字符串数组 |

#### 请求消息示例 (C2G - 客户端到服务器)

```python
@dataclass
class C2G_RenameNickName:
    """设置新昵称"""
    RpcId: int32 = Field(90, default=0)    # RPC请求ID，通常固定为序号90
    NickName: str = Field(1, default="")   # 业务字段从1开始编号
```

#### 带数组字段的请求消息

```python
@dataclass
class C2G_InformationAvatarClearRedPoint:
    """个人信息-消除头像红点
    如果清外部红点，则Ids为空即可
    如果清内部红点，则Ids不为空
    """
    RpcId: int32 = Field(90, default=0)
    AvatarIds: List[int32] = Field(1, default_factory=list)  # 数组使用 default_factory=list
```

#### 响应消息示例 (G2C - 服务器到客户端)

```python
@dataclass
class G2C_EtyMessage:
    """通用响应消息"""
    RpcId: int32 = Field(90, default=0)
    Error: int32 = Field(1, default=0)     # 错误码，0表示成功
    Message: str = Field(2, default="")    # 错误描述
```

#### 服务器推送通知消息

```python
@dataclass
class G2C_RoleLevelNotify:
    """玩家升级通知"""
    OldRoleLevel: int32 = Field(1, default=0)
    NewRoleLevel: int32 = Field(2, default=0)
```

### 2.4 完整的协议文件模板

```python
"""
模块名称 协议定义 (基于 xxx.proto)
模块功能描述
"""
from dataclasses import dataclass, field
from typing import List
from pure_protobuf.types import int32, int64
from pure_protobuf.annotations import Field

# ============================================
# 客户端->服务器 请求消息 (C2G)
# ============================================

@dataclass
class C2G_YourRequest:
    """请求描述"""
    RpcId: int32 = Field(90, default=0)
    # 添加你的业务字段...
    YourField: str = Field(1, default="")

# ============================================
# 服务器->客户端 响应/通知消息 (G2C)
# ============================================

@dataclass
class G2C_YourResponse:
    """响应描述"""
    RpcId: int32 = Field(90, default=0)
    Error: int32 = Field(1, default=0)
    Message: str = Field(2, default="")
    # 添加你的业务字段...
```

### 2.5 关键注意事项

| 注意项 | 说明 |
|--------|------|
| **Field 序号** | 必须与服务端 `.proto` 文件中的序号完全一致！ |
| **RpcId 序号** | 通常固定为 `90`，这是框架约定 |
| **数组默认值** | 必须使用 `default_factory=list`，不能直接写 `default=[]` |
| **字段命名** | 建议与服务端 proto 保持一致（区分大小写） |

---

## 三、步骤 2：创建测试用例配置

### 3.1 文件位置

在 `test_cases/` 目录下创建新的 YAML 文件，命名规范：`模块名.yaml`

**示例**：`test_cases/player_basedata.yaml`

### 3.2 YAML 配置结构

```yaml
# ============================================
# 配置头部 - 必填
# ============================================
name: "协议测试名称"
call_type: "protobuf"          # 固定值，表示使用 Protobuf 协议
target_config:
  host: "127.0.0.1"            # 服务器地址
  port: 9000                   # 服务器端口
  proto_module: "app.protos.player_basedata"  # 指向 Python 模块路径
  request_class: "C2G_RenameNickName"         # 默认请求类名
  response_class: "G2C_EtyMessage"            # 默认响应类名
description: "协议功能描述"

# ============================================
# 参数定义 - Web 表单字段
# ============================================
params:
  RpcId:
    type: "integer"
    default: 1
  NickName:
    type: "string"
    default: "测试玩家"
  # 更多参数...

# ============================================
# 预期返回示例 - 可选，用于文档展示
# ============================================
sample_return:
  RpcId: 1
  Error: 0
  Message: "success"

# ============================================
# 测试用例集合 - 可定义多组预设测试场景
# ============================================
test_cases:
  - name: "测试场景名称"
    description: "场景描述"
    request_class: "C2G_RenameNickName"   # 可覆盖默认请求类
    params:
      RpcId: 1
      NickName: "新昵称"
    expected:
      Error: 0
```

### 3.3 参数类型说明

| type 值 | Python 类型 | 表单展示 |
|---------|-------------|----------|
| `integer` | int | 数字输入框 |
| `string` | str | 文本输入框 |
| `array` | list | JSON 数组输入 |
| `boolean` | bool | 复选框 |

### 3.4 多请求类型测试用例

当一个模块包含多个请求消息时，可在 `test_cases` 中通过 `request_class` 字段指定：

```yaml
test_cases:
  # 昵称相关测试 - 使用 C2G_RenameNickName
  - name: "修改昵称-正常流程"
    request_class: "C2G_RenameNickName"
    params:
      RpcId: 1
      NickName: "新玩家昵称"
    expected:
      Error: 0

  # 生日相关测试 - 使用 C2G_SetBirthTime
  - name: "设置生日-正常流程"
    request_class: "C2G_SetBirthTime"
    params:
      RpcId: 10
      BirthTime: 946656000
    expected:
      Error: 0

  # 头像相关测试 - 使用 C2G_InformationAvatarSet
  - name: "设置头像-正常流程"
    request_class: "C2G_InformationAvatarSet"
    params:
      RpcId: 20
      AvatarId: 1001
    expected:
      Error: 0
```

---

## 四、实战示例：添加新的协议接口

假设需要添加一个「签到系统」协议：

### 4.1 创建协议文件

创建 `app/protos/sign_in.py`：

```python
"""
签到系统 协议定义 (基于 SignIn_C_20001.proto)
玩家签到相关消息
"""
from dataclasses import dataclass
from typing import List
from pure_protobuf.types import int32, int64
from pure_protobuf.annotations import Field

# ============================================
# 客户端->服务器 请求消息 (C2G)
# ============================================

@dataclass
class C2G_SignIn:
    """每日签到请求"""
    RpcId: int32 = Field(90, default=0)

@dataclass
class C2G_GetSignInInfo:
    """获取签到信息"""
    RpcId: int32 = Field(90, default=0)
    Month: int32 = Field(1, default=0)  # 查询月份，0表示当月

@dataclass
class C2G_SignInSupply:
    """补签请求"""
    RpcId: int32 = Field(90, default=0)
    Day: int32 = Field(1, default=0)    # 补签日期

# ============================================
# 服务器->客户端 响应消息 (G2C)
# ============================================

@dataclass
class G2C_SignInResponse:
    """签到响应"""
    RpcId: int32 = Field(90, default=0)
    Error: int32 = Field(1, default=0)
    Message: str = Field(2, default="")
    TodayReward: int32 = Field(3, default=0)   # 今日奖励ID
    ContinueDays: int32 = Field(4, default=0)  # 连续签到天数

@dataclass
class G2C_SignInInfo:
    """签到信息响应"""
    RpcId: int32 = Field(90, default=0)
    Error: int32 = Field(1, default=0)
    SignedDays: List[int32] = Field(3, default_factory=list)  # 已签到的日期列表
    CanSupplyDays: List[int32] = Field(4, default_factory=list)  # 可补签的日期
```

### 4.2 创建测试用例配置

创建 `test_cases/sign_in.yaml`：

```yaml
name: "签到系统协议测试"
call_type: "protobuf"
target_config:
  host: "127.0.0.1"
  port: 9000
  proto_module: "app.protos.sign_in"
  request_class: "C2G_SignIn"
  response_class: "G2C_SignInResponse"
description: "签到系统相关协议测试"

params:
  RpcId:
    type: "integer"
    default: 1
  Month:
    type: "integer"
    default: 0
  Day:
    type: "integer"
    default: 1

sample_return:
  RpcId: 1
  Error: 0
  Message: "签到成功"
  TodayReward: 10001
  ContinueDays: 7

test_cases:
  - name: "每日签到"
    description: "正常签到流程"
    request_class: "C2G_SignIn"
    params:
      RpcId: 1
    expected:
      Error: 0

  - name: "获取当月签到信息"
    description: "查询当月签到记录"
    request_class: "C2G_GetSignInInfo"
    response_class: "G2C_SignInInfo"
    params:
      RpcId: 2
      Month: 0
    expected:
      Error: 0

  - name: "补签第5天"
    description: "补签某一天"
    request_class: "C2G_SignInSupply"
    params:
      RpcId: 3
      Day: 5
    expected:
      Error: 0
```

### 4.3 重启服务

```bash
python run.py
```

访问 Web 界面即可看到新的「签到系统协议测试」选项。

---

## 五、常见问题 FAQ

### Q1: 字段序号从哪里获取？

从服务端提供的 `.proto` 文件中获取。例如：

```protobuf
message C2G_RenameNickName {
    string NickName = 1;   // 序号为 1
    int32 RpcId = 90;      // 序号为 90
}
```

### Q2: 如何处理嵌套消息？

定义子消息类，然后在父消息中引用：

```python
@dataclass
class ItemInfo:
    """物品信息"""
    ItemId: int32 = Field(1, default=0)
    Count: int32 = Field(2, default=0)

@dataclass
class C2G_UseItem:
    """使用物品请求"""
    RpcId: int32 = Field(90, default=0)
    Item: ItemInfo = Field(1, default_factory=ItemInfo)  # 嵌套消息
```

### Q3: 如何测试不同的响应类？

在测试用例中指定 `response_class`：

```yaml
test_cases:
  - name: "获取签到信息"
    request_class: "C2G_GetSignInInfo"
    response_class: "G2C_SignInInfo"   # 覆盖默认响应类
    params:
      RpcId: 1
```

### Q4: 数组字段如何传参？

YAML 中使用列表语法：

```yaml
params:
  AvatarIds: [1001, 1002, 1003]
```

或者：

```yaml
params:
  AvatarIds:
    - 1001
    - 1002
    - 1003
```

---

## 六、文件结构速查

```
app/protos/
├── __init__.py
├── game_pure.py          # 游戏登录协议
├── player_basedata.py    # 玩家基础数据协议 ← 参考示例
└── sign_in.py            # 签到系统协议 (新增)

test_cases/
├── player_basedata.yaml  # 玩家基础数据测试用例 ← 参考示例
├── sign_in.yaml          # 签到系统测试用例 (新增)
└── ...
```

---

## 七、底层原理（可选阅读）

当你点击 Web 界面的"执行"按钮时，框架执行以下流程：

1. **动态加载模块**：根据 `proto_module` 配置导入 Python 模块
2. **实例化请求对象**：用表单参数创建 `@dataclass` 对象
3. **序列化**：调用 `req_obj.dumps()` 转为二进制
4. **TCP 发送**：Length-Prefixed 格式（4字节长度头 + 数据体）
5. **接收响应**：读取 4 字节长度 + 对应长度的数据
6. **反序列化**：调用 `ResClass.loads()` 还原对象
7. **展示结果**：转为 JSON 在界面显示

---

**文档版本**：v1.0  
**最后更新**：2026-01-27
