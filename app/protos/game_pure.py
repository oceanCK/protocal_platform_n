from typing import Optional
from pure_protobuf.dataclasses_ import field, message
from pure_protobuf.types import int32

# 纯 Python 定义的 Protocol Buffers 消息
# 使用 pure-protobuf 库，无需 protoc 编译

@message
class LoginRequest:
    username: str = field(1, default="")
    password: str = field(2, default="")
    server_id: int32 = field(3, default=0)
    device_id: str = field(4, default="")

@message
class UserProfile:
    user_id: int32 = field(1, default=0)
    nickname: str = field(2, default="")
    level: int32 = field(3, default=0)
    register_time: int32 = field(4, default=0)  # timestamp

@message
class LoginResponse:
    result_code: int32 = field(1, default=0)
    error_message: str = field(2, default="")
    token: str = field(3, default="")
    profile: Optional[UserProfile] = field(4, default=None)
