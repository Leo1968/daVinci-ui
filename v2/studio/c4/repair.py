"""Bounded workflow for trusted local repair and check adapters."""

from dataclasses import asdict, dataclass
from pathlib import Path
import hashlib
import json
import time

MAX_ROUNDS = 5


@dataclass(frozen=True)
class Check:
    status: str
    root_cause: str
    report: str


@dataclass(frozen=True)
class Edit:
    content: str
    cost_micros: int | None = 0
    input_tokens: int | None = None
    cached_tokens: int | None = None
    output_tokens: int | None = None
    operator: str = "local-css"


class Cancelled(Exception):
    pass


class Superseded(Exception):
    pass


def sha(content: str) -> str:
    return hashlib.sha256(content.encode("utf-8")).hexdigest()


def save(path: Path, value) -> None:
    with path.open("x", encoding="utf-8") as stream:
        json.dump(value, stream, indent=2, ensure_ascii=False)
        stream.write("\n")


def nonnegative(value) -> bool:
    return type(value) is int and value >= 0


def bounded_repair(content, initial, out, propose, verify, quote,
                   *, max_cost_micros=0, cancelled=lambda: False,
                   current=lambda: True):
    """Check adapters run the pinned gate. Only its passing result can end a repair."""
    if not nonnegative(max_cost_micros):
        raise ValueError("Invalid cost ceiling")
    out.mkdir(parents=True, exist_ok=False)
    spent = 0
    history = []
    original = sha(content)
    prior = initial
    unresolved = {}
    report = {
        "initial": asdict(initial),
        "originalHtmlSha256": original,
        "maxRounds": MAX_ROUNDS,
        "maxCostMicros": max_cost_micros,
    }

    def check_stop():
        if cancelled():
            raise Cancelled
        if not current():
            raise Superseded

    def finish(status):
        report.update(status=status, spentMicros=spent, rounds=history,
                      finalHtmlSha256=sha(content), lastCheck=asdict(prior),
                      exportApproved=False)
        return report

    try:
        check_stop()
        if prior.status in {"passed", "style_only"}:
            return finish("no_repair")
        for number in range(1, MAX_ROUNDS + 1):
            check_stop()
            if prior.status != "failed" or not prior.root_cause:
                return finish("evidence_incomplete")
            cause = prior.root_cause
            strategy = "fallback" if unresolved.get(cause, 0) >= 2 else "primary"
            reserved = quote(cause, strategy)
            if not nonnegative(reserved) or spent + reserved > max_cost_micros:
                return finish("budget_exhausted")

            folder = out / f"round-{number:02}"
            folder.mkdir()
            entry = dict(number=number, strategy=strategy, rootCause=cause,
                         inputSha256=sha(content), reservedCostMicros=reserved,
                         inputCheck=asdict(prior))
            history.append(entry)
            save(folder / "request.json", entry)
            start = time.monotonic()
            try:
                edit = propose(content, cause, strategy)
                if edit is None:
                    # Unsupported or unchanged strategies still take a recorded attempt.
                    edit = Edit(content)
                amount = edit.cost_micros
                entry.update(costMicros=amount, toolMs=0,
                             inputTokens=edit.input_tokens, cachedTokens=edit.cached_tokens,
                             outputTokens=edit.output_tokens, operator=edit.operator,
                             changed=content != edit.content, candidateSha256=sha(edit.content))
                if nonnegative(amount):
                    spent += amount
                else:
                    spent = None
                check_stop()
                if spent is None or amount > reserved:
                    entry["status"] = "unverified_cost"
                    return finish("budget_exhausted")
                if edit.content == content:
                    entry["status"] = "no_change"
                    unresolved[cause] = unresolved.get(cause, 0) + 1
                    continue
                content = edit.content
                start_verify = time.monotonic()
                try:
                    prior = verify(content, folder, check_stop)
                finally:
                    entry["toolMs"] = round((time.monotonic() - start_verify) * 1000)
                entry["check"] = asdict(prior)
                check_stop()
                entry["status"] = prior.status
                if prior.status == "passed":
                    return finish("repaired")
                if prior.root_cause == cause:
                    unresolved[cause] = unresolved.get(cause, 0) + 1
                else:
                    unresolved.clear()
            except (Cancelled, Superseded):
                entry["status"] = "cancelled" if cancelled() else "superseded"
                raise
            except Exception as error:
                entry["status"] = "tool_failure"
                entry["error"] = type(error).__name__
                return finish("tool_failure")
            finally:
                entry["elapsedMs"] = round((time.monotonic() - start) * 1000)
                save(folder / "round.json", entry)
        return finish("round_limit")
    except Cancelled:
        return finish("cancelled")
    except Superseded:
        return finish("superseded")
    finally:
        if "status" in report:
            save(out / "summary.json", report)
