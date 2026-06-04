# import eventlet
# eventlet.monkey_patch()
import sys
import os

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))



from flask import Flask
from flask_cors import CORS

from flask_socketio import SocketIO
from backend.routes.stream_ws import socketio


app = Flask(__name__)
CORS(app)


from backend.routes.voice import voice_bp
from backend.routes.chat import chat_bp

app.register_blueprint(voice_bp)
app.register_blueprint(chat_bp)

from backend.services.vscode_automation import set_project_root
import os
default_root = os.environ.get("PROJECT_ROOT", os.path.expanduser("~"))
set_project_root(default_root)


socketio.init_app(app, async_mode="threading", cors_allowed_origins="http://localhost:5173")

if __name__ == "__main__":
    socketio.run(app, host="0.0.0.0", port=8000, debug=True)

    # app.run(host="0.0.0.0", port=8000, debug=True)

