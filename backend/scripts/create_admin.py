"""Create the first admin. Run from the backend folder: python -m scripts.create_admin"""
import sqlite3
from getpass import getpass

from pydantic import ValidationError

from app.db.app_db import create_tables, open_db
from app.employees import NewEmployee, create_employee


def main() -> None:
    create_tables()
    name = input("Name: ").strip()
    email = input("Email: ").strip()
    employee_code = input("Employee ID (for example EMP001): ").strip()
    password = getpass("Password (8 or more characters, stays hidden): ")
    if password != getpass("Password again: "):
        raise SystemExit("The passwords do not match.")

    try:
        admin = NewEmployee(
            name=name, email=email, employee_code=employee_code, password=password, role="admin"
        )
        with open_db() as db:
            create_employee(db, admin)
    except ValidationError as error:
        fields = ", ".join(str(item["loc"][0]) for item in error.errors())
        raise SystemExit(f"Please check: {fields}") from None
    except sqlite3.IntegrityError:
        raise SystemExit("This email or employee ID is already in use.") from None

    print(f"Admin {name} created. You can log in now.")


if __name__ == "__main__":
    main()
