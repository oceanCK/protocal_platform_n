"""
简单的 TCP Socket 服务器
监听 127.0.0.1:8888，接收 JSON 消息并返回 JSON 响应
"""
import json
import socket
import threading
from datetime import datetime

HOST = '127.0.0.1'
PORT = 8888

def handle_client(conn, addr):
    """处理客户端连接"""
    print(f"[{datetime.now()}] 新连接: {addr}")
    try:
        while True:
            data = conn.recv(4096)
            if not data:
                break
            
            try:
                # 解析 JSON 消息
                message = json.loads(data.decode('utf-8'))
                print(f"[{datetime.now()}] 收到消息: {message}")
                
                # 根据消息内容生成响应
                msg_content = message.get('msg', '')
                
                if msg_content == 'ping':
                    response = {"response": "pong", "status": "ok"}
                elif msg_content == 'hello':
                    response = {"response": "world", "status": "ok"}
                elif msg_content == 'time':
                    response = {"response": datetime.now().isoformat(), "status": "ok"}
                elif msg_content == 'echo':
                    response = {"response": message, "status": "ok"}
                else:
                    response = {
                        "response": f"收到: {msg_content}",
                        "original": message,
                        "status": "ok"
                    }
                
                print(f"[{datetime.now()}] 发送响应: {response}")
                conn.sendall(json.dumps(response, ensure_ascii=False).encode('utf-8'))
                
            except json.JSONDecodeError as e:
                error_response = {"error": f"JSON解析错误: {str(e)}", "status": "error"}
                conn.sendall(json.dumps(error_response).encode('utf-8'))
                
    except Exception as e:
        print(f"[{datetime.now()}] 错误: {e}")
    finally:
        conn.close()
        print(f"[{datetime.now()}] 连接关闭: {addr}")

def main():
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as server:
        server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        server.bind((HOST, PORT))
        server.listen(5)
        print(f"=" * 50)
        print(f"TCP 服务器已启动")
        print(f"监听地址: {HOST}:{PORT}")
        print(f"按 Ctrl+C 停止服务器")
        print(f"=" * 50)
        
        try:
            while True:
                conn, addr = server.accept()
                # 为每个客户端创建新线程
                thread = threading.Thread(target=handle_client, args=(conn, addr))
                thread.daemon = True
                thread.start()
        except KeyboardInterrupt:
            print("\n服务器已停止")

if __name__ == '__main__':
    main()
