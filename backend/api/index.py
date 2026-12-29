import os
import sys

# Ensure the backend root (where main.py lives) is importable on Vercel.
_BACKEND_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if _BACKEND_ROOT not in sys.path:
    sys.path.insert(0, _BACKEND_ROOT)

from main import app  # noqa: E402

__all__ = ["app"]
