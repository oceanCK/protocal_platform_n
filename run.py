import os
from app import create_app

app = create_app()

if __name__ == "__main__":
    # 通过环境变量控制 debug 模式，生产环境请确保 FLASK_DEBUG 未设置或为 0
    debug_mode = os.environ.get("FLASK_DEBUG", "1").lower() in ("1", "true", "yes")
    app.run(debug=debug_mode, host="0.0.0.0", port=5005)
