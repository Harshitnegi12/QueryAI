from app.config import BACKEND_DIR


def test_host_file_has_no_secrets():
    """render.yaml is on GitHub too, so Render has to ask for every secret."""
    lines = (BACKEND_DIR.parent / "render.yaml").read_text(encoding="utf-8").splitlines()
    for name, value in zip(lines, lines[1:]):
        if any(word in name for word in ("_KEY", "TOKEN", "PASSWORD", "EMAIL")) and "key:" in name:
            assert value.strip() == "sync: false"


def test_example_file_has_no_keys():
    """.env.example is uploaded to GitHub, so every key in it must stay empty."""
    lines = (BACKEND_DIR / ".env.example").read_text(encoding="utf-8").splitlines()
    filled = [line.split("=")[0] for line in lines if "_KEY=" in line and line.split("=", 1)[1].strip()]
    assert not filled
