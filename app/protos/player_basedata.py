"""
PlayerBasedata 协议定义 (基于 PlayerBasedata_C_10101.proto)
玩家基础数据相关消息
"""
from typing import List
from pure_protobuf.dataclasses_ import field, message
from pure_protobuf.types import int32, int64

# ============================================
# 客户端->服务器 请求消息 (C2G)
# ============================================

@message
class C2G_RenameNickName:
    """设置新昵称"""
    RpcId: int32 = field(90, default=0)
    NickName: str = field(1, default="")

@message
class C2G_SetBirthTime:
    """设置新生日(仅年月日有效)"""
    RpcId: int32 = field(90, default=0)
    BirthTime: int64 = field(1, default=0)

@message
class C2G_InformationAvatarClearRedPoint:
    """个人信息-消除头像红点
    如果清外部红点，则Ids为空即可
    如果清内部红点，则Ids不为空
    """
    RpcId: int32 = field(90, default=0)
    AvatarIds: List[int32] = field(1, default_factory=list)

@message
class C2G_InformationAvatarSet:
    """个人信息-设置头像"""
    RpcId: int32 = field(90, default=0)
    AvatarId: int32 = field(1, default=0)

@message
class C2G_InformationAvatarFrameClearRedPoint:
    """个人信息-消除头像框红点
    如果清外部红点，则Ids为空即可
    如果清内部红点，则Ids不为空
    """
    RpcId: int32 = field(90, default=0)
    AvatarFrameIds: List[int32] = field(1, default_factory=list)

@message
class C2G_InformationAvatarFrameSet:
    """个人信息-设置头像框"""
    RpcId: int32 = field(90, default=0)
    AvatarFrameId: int32 = field(1, default=0)

@message
class C2G_InformationNormalTitleClearRedPoint:
    """个人信息-消除玩家称号红点
    如果清外部红点，则Ids为空即可
    如果清内部红点，则Ids不为空
    """
    RpcId: int32 = field(90, default=0)
    NormalTitleIds: List[int32] = field(1, default_factory=list)

@message
class C2G_InformationNormalTitleSet:
    """个人信息-设置玩家称号"""
    RpcId: int32 = field(90, default=0)
    NormalTitleId: int32 = field(1, default=0)

@message
class C2G_InformationPersonPageClearRedPoint:
    """个人信息-消除个人背景红点
    如果清外部红点，则Ids为空即可
    如果清内部红点，则Ids不为空
    """
    RpcId: int32 = field(90, default=0)
    PersonPageIds: List[int32] = field(1, default_factory=list)

@message
class C2G_InformationPersonPageSet:
    """个人信息-设置个人背景"""
    RpcId: int32 = field(90, default=0)
    PersonPageId: int32 = field(1, default=0)

# ============================================
# 服务器->客户端 通知/响应消息 (G2C)
# ============================================

@message
class G2C_FeatureOpenNotify:
    """功能开启通知"""
    FeatureIds: List[int32] = field(1, default_factory=list)

@message
class G2C_RoleLevelNotify:
    """玩家升级通知"""
    OldRoleLevel: int32 = field(1, default=0)
    NewRoleLevel: int32 = field(2, default=0)

@message
class G2C_EtyMessage:
    """通用响应消息"""
    RpcId: int32 = field(90, default=0)
    Error: int32 = field(1, default=0)
    Message: str = field(2, default="")
