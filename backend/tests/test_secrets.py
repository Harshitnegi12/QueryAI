from app.config import BACKEND_DIR


def test_example_file_has_no_keys():
    """.env.example is uploaded to GitHub, so every key in it must stay empty."""
    lines = (BACKEND_DIR / ".env.example").read_text(encoding="utf-8").splitlines()
    filled = [line.split("=")[0] for line in lines if "_KEY=" in line and line.split("=", 1)[1].strip()]
    assert not filled
