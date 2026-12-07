"""`python -m accountable.export_openapi <file>`: write the API schema for the frontend's generated types."""

import json
import sys
from pathlib import Path

from sqlalchemy import create_engine


def schema_json() -> str:
    from accountable.main import create_app

    app = create_app(engine=create_engine("sqlite://"), seed_if_empty=False)
    return json.dumps(app.openapi(), indent=2, sort_keys=True) + "\n"


def main(argv: list[str]) -> None:
    target = Path(argv[0] if argv else "frontend/openapi.json")
    target.write_text(schema_json(), encoding="utf-8", newline="\n")
    print(f"Wrote {target}")


if __name__ == "__main__":
    main(sys.argv[1:])
