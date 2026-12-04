"""Apply a car change requested through a GitHub issue.

The issue text is untrusted: it is only parsed as JSON and strictly validated,
never executed or passed to a shell.
"""
import json
import os
import re
import subprocess
import sys


class Rejected(Exception):
    pass


def check_editor(event):
    login = event["issue"]["user"]["login"]
    with open(".github/editors.json", encoding="utf-8") as f:
        allowed = {name.lower() for name in json.load(f)["editors"]}
    if login.lower() not in allowed:
        raise Rejected(f"`{login}` is not on the list of allowed editors.")
    return login


def parse_changes(body):
    match = re.search(r"```json\s*(\{.*?\})\s*```", body or "", re.DOTALL)
    if not match or len(match.group(1)) > 20000:
        raise Rejected("No readable change block was found in the request.")
    try:
        changes = json.loads(match.group(1))["changes"]
        assert isinstance(changes, list) and changes
        for change in changes:
            assert set(change) == {"id", "colour", "price", "was"}
            assert set(change["was"]) == {"colour", "price"}
    except (ValueError, KeyError, TypeError, AssertionError, RecursionError):
        raise Rejected("The change block is not in the expected format.")
    return changes


def apply(db, changes):
    cars = {car["id"]: car for car in db["cars"]}
    done = []
    for change in changes:
        car = cars.get(change["id"]) if type(change["id"]) is int else None
        if car is None:
            raise Rejected("The request refers to a car that does not exist.")
        if change["was"] != {"colour": car["colour"], "price": car["price"]}:
            raise Rejected("The data changed after the page was loaded. Reload the edit page and try again.")
        if change["colour"] not in db["colours"]:
            raise Rejected("The requested colour is not in the colour list.")
        price = change["price"]
        if type(price) is not int or not 0 <= price <= 10_000_000:
            raise Rejected("The price must be a whole number from 0 to 10000000.")
        car["colour"], car["price"] = change["colour"], price
        done.append(f"{car['make']} {car['model']}: {car['colour']}, {price} EUR")
    return done


def git(*args, check=True):
    return subprocess.run(["git", *args], check=check)


def save(event, login):
    changes = parse_changes(event["issue"]["body"])
    number = int(event["issue"]["number"])
    git("config", "user.name", "github-actions[bot]")
    git("config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com")
    for _ in range(5):  # retry if another change was pushed at the same moment
        git("fetch", "origin", "main")
        git("reset", "--hard", "origin/main")
        with open("cars.json", encoding="utf-8") as f:
            db = json.load(f)
        done = apply(db, changes)
        with open("cars.json", "w", encoding="utf-8", newline="\n") as f:
            json.dump(db, f, indent=2, ensure_ascii=False)
            f.write("\n")
        git("add", "cars.json")
        if git("diff", "--cached", "--quiet", check=False).returncode == 0:
            raise Rejected("Nothing to change.")
        git("commit", "-m", f"Update car data (issue #{number}, requested by {login})")
        if git("push", "origin", "HEAD:main", check=False).returncode == 0:
            return done
    raise RuntimeError("Could not push after 5 attempts")


def main():
    with open(os.environ["GITHUB_EVENT_PATH"], encoding="utf-8") as f:
        event = json.load(f)
    try:
        login = check_editor(event)
        done = save(event, login)
        result, text = "applied", "Saved:\n" + "\n".join(f"- {line}" for line in done)
    except Rejected as reason:
        result, text = "rejected", f"Not applied. {reason}"
    with open("result.md", "w", encoding="utf-8") as f:
        f.write(text + "\n")
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as f:
        f.write(f"result={result}\n")


if __name__ == "__main__":
    sys.exit(main())
