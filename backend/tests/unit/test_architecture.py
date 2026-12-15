"""Hexagonal architecture boundary test (ISO/IEC 25010 Maintainability):
ensures app/domain never depends on web frameworks, pydantic or outbound/inbound adapters."""
import ast
from pathlib import Path

DOMAIN_DIR = Path(__file__).resolve().parents[2] / "app" / "domain"
FORBIDDEN_PREFIXES = ("fastapi", "starlette", "pydantic", "httpx", "app.adapters", "app.application")


def test_domain_has_no_framework_or_adapter_imports():
    violations = []
    for py_file in sorted(DOMAIN_DIR.glob("*.py")):
        tree = ast.parse(py_file.read_text(encoding="utf-8"), filename=str(py_file))
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for alias in node.names:
                    if alias.name.startswith(FORBIDDEN_PREFIXES):
                        violations.append(f"{py_file.name}: import {alias.name}")
            elif isinstance(node, ast.ImportFrom) and node.module:
                if node.module.startswith(FORBIDDEN_PREFIXES):
                    violations.append(f"{py_file.name}: from {node.module} import ...")
    assert violations == [], f"Domain layer leaked dependencies: {violations}"
