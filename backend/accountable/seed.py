"""`python -m accountable.seed [--reset]`: recreate the tables and load each area's sample data (R1.5).

Without --reset it only seeds an empty database.
"""

import sys

from sqlalchemy import Engine, func, select

from accountable import clock, db
from accountable.crm import sample_data as crm_sample
from accountable.crm.tables import contacts, deals, organizations


def is_empty(engine: Engine) -> bool:
    with engine.connect() as conn:
        return all(
            conn.execute(select(func.count()).select_from(t)).scalar_one() == 0
            for t in (organizations, contacts, deals)
        )


def load(engine: Engine) -> None:
    with engine.begin() as conn:
        crm_sample.load(conn, clock.now())


def seed_if_empty(engine: Engine) -> bool:
    """Called on startup (R1.3). Returns True if it loaded the sample data."""
    db.metadata.create_all(engine)
    if not is_empty(engine):
        return False
    load(engine)
    return True


def reset(engine: Engine) -> None:
    """Drop every table, create them again and load the sample data."""
    db.metadata.drop_all(engine)
    db.metadata.create_all(engine)
    load(engine)


def main(argv: list[str]) -> None:
    engine = db.make_engine()
    try:
        if "--reset" in argv:
            reset(engine)
            print(f"Database reset to the sample data: {engine.url.database}")
        elif seed_if_empty(engine):
            print(f"Sample data loaded: {engine.url.database}")
        else:
            print("Database already has data. Use --reset to start again from the sample data.")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main(sys.argv[1:])
