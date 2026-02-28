现有的测试用例格式和protobuf相关的配置：

读取 game_pure.py

proto文件包含多个消息类型，主要涉及玩家基础数据相关操作，如：

设置昵称 (C2G_RenameNickName)
设置生日 (C2G_SetBirthTime)
设置头像 (C2G_InformationAvatarSet)
设置头像框 (C2G_InformationAvatarFrameSet)
设置玩家称号 (C2G_InformationNormalTitleSet)
设置个人背景 (C2G_InformationPersonPageSet)
首先，我需要创建对应的Python protobuf定义，然后创建测试用例yaml文件：

我已经为你创建了两个文件：

1. Protobuf 消息定义
player_basedata.py - 基于 PlayerBasedata_C_10101.proto 的 Python 版本消息定义，包含：

客户端请求消息 (C2G)：

C2G_RenameNickName - 设置新昵称
C2G_SetBirthTime - 设置生日
C2G_InformationAvatarSet - 设置头像
C2G_InformationAvatarFrameSet - 设置头像框
C2G_InformationNormalTitleSet - 设置玩家称号
C2G_InformationPersonPageSet - 设置个人背景
以及对应的清除红点消息
服务器响应消息 (G2C)：

G2C_EtyMessage - 通用响应
G2C_FeatureOpenNotify - 功能开启通知
G2C_RoleLevelNotify - 玩家升级通知

2. 测试用例文件
player_basedata.yaml - 包含 25+ 个测试用例，覆盖：

测试类型	测试内容
昵称测试	正常修改、空昵称、超长昵称、特殊字符
生日测试	正常设置、未来日期、无效时间戳
头像测试	正常设置、未解锁头像、清除红点
头像框测试	正常设置、未解锁头像框、清除红点
称号测试	正常设置、未解锁称号、清除红点
个人背景测试	正常设置、未解锁背景、清除红点
边界测试	并发测试、压力测试
你可以根据实际服务器地址修改 target_config 中的 host 和 port 