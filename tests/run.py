#!/usr/bin/env python3
"""
Unified test runner for Alternative Language (Linux, Windows, macOS).

Examples:
    python3 tests/run.py --profile fast
    python3 tests/run.py --profile full --jobs 4
    python3 tests/run.py --filter 03_memory --mem own
    python3 tests/run.py --tag regression --json report.json --junit report.xml
    python3 tests/run.py --target linux-arm64 --profile fast
"""
from __future__ import annotations

import argparse
import concurrent.futures
import json
import os
import platform
import re
import shlex
import shutil
import subprocess
import sys
import tempfile
import time
import xml.etree.ElementTree as ET
from dataclasses import dataclass, field
from pathlib import Path

DIRECTIVE_RE = re.compile(r"^\s*#\s*@([a-zA-Z0-9_]+)\s+(.*?)\s*#?\s*$")


def host_os() -> str:
    s = platform.system().lower()
    if s.startswith("win"):
        return "windows"
    if s == "darwin":
        return "macos"
    return "linux"


def find_compiler(explicit: str | None, repo_root: Path) -> Path:
    if explicit:
        p = Path(explicit).resolve()
        if not p.exists():
            raise SystemExit(f"Compiler not found: {p}")
        return p
    cands = [
        repo_root / ".bin/alc",
        repo_root.parent / ".bin/alc",
        repo_root / ".bin/alc.exe",
        repo_root.parent / ".bin/alc.exe",
        repo_root / "alc",
        repo_root / "alc.exe",
    ]
    for c in cands:
        if c.exists():
            return c.resolve()
    which = shutil.which("alc")
    if which:
        return Path(which).resolve()
    raise SystemExit("Could not find 'alc' compiler. Pass --alc PATH.")


@dataclass
class TestSpec:
    path: Path
    rel: str
    expect: str = "pass"
    modes: list[str] = field(default_factory=lambda: ["gc"])
    flags: list[str] = field(default_factory=lambda: ["default"])
    timeout: int = 15
    tags: set[str] = field(default_factory=set)
    args: list[str] = field(default_factory=list)
    stdin: str = ""
    stdout_contains: list[str] = field(default_factory=list)
    err_contains: list[str] = field(default_factory=list)
    oses: set[str] = field(default_factory=lambda: {"linux", "windows", "macos"})


@dataclass
class TestCase:
    spec: TestSpec
    mode: str
    flag: str

    @property
    def name(self) -> str:
        return f"{self.spec.rel} [{self.mode}, {self.flag}]"


@dataclass
class TestResult:
    case: TestCase
    status: str  # PASS, FAIL, SKIP, CRASH, TIMEOUT
    duration_ms: int
    message: str = ""
    output: str = ""


def parse_spec(path: Path, tests_root: Path) -> TestSpec | None:
    text = path.read_text(encoding="utf-8", errors="replace")
    meta: dict[str, list[str]] = {}
    for line in text.splitlines()[:40]:
        m = DIRECTIVE_RE.match(line)
        if not m:
            if line.strip() and not line.strip().startswith("#"):
                break
            continue
        k, v = m.group(1).strip().lower(), m.group(2).strip()
        if v.endswith("#"):
            v = v[:-1].strip()
        meta.setdefault(k, []).append(v)
    if "expect" not in meta:
        return None
    rel = path.relative_to(tests_root).as_posix()
    spec = TestSpec(path=path, rel=rel, expect=meta["expect"][0].lower())
    if "modes" in meta:
        spec.modes = [x.strip() for x in meta["modes"][0].split(",") if x.strip()]
    if "flags" in meta:
        spec.flags = [x.strip() for x in meta["flags"][0].split(",") if x.strip()]
    if "timeout" in meta:
        spec.timeout = int(meta["timeout"][0])
    if "tags" in meta:
        spec.tags = {x.strip().lower() for v in meta["tags"] for x in v.split(",") if x.strip()}
    if "args" in meta:
        spec.args = shlex.split(meta["args"][0])
    if "stdin" in meta:
        spec.stdin = meta["stdin"][0].encode("utf-8").decode("unicode_escape")
    if "stdout_contains" in meta:
        spec.stdout_contains = meta["stdout_contains"]
    if "err_contains" in meta:
        spec.err_contains = meta["err_contains"]
    if "os" in meta:
        spec.oses = {x.strip().lower() for x in meta["os"][0].split(",") if x.strip()}
    return spec


def discover_tests(tests_root: Path) -> list[TestSpec]:
    specs: list[TestSpec] = []
    for p in sorted(tests_root.rglob("*.alc")):
        rel_parts = p.relative_to(tests_root).parts
        if rel_parts[0] in ("common", "fixtures"):
            continue
        spec = parse_spec(p, tests_root)
        if spec is not None:
            specs.append(spec)
    return specs


def build_cases(specs: list[TestSpec], args: argparse.Namespace) -> list[TestCase]:
    cases: list[TestCase] = []
    cur_os = host_os()
    for s in specs:
        if args.filter and args.filter.lower() not in s.rel.lower():
            continue
        if args.tag and args.tag.lower() not in s.tags:
            continue
        if args.profile == "stress":
            if "stress" not in s.tags:
                continue
        else:
            if "stress" in s.tags and not args.include_stress:
                continue
        if cur_os not in s.oses and not args.target:
            continue

        if args.profile == "fast":
            modes = ["gc"] if "gc" in s.modes else [s.modes[0]]
            flags = ["default"] if "default" in s.flags else [s.flags[0]]
        else:
            modes = list(s.modes)
            flags = list(s.flags)

        if args.mem:
            modes = [m for m in modes if m == args.mem]
        if args.flag:
            flags = [f for f in flags if f == args.flag]

        for m in modes:
            for fl in flags:
                cases.append(TestCase(spec=s, mode=m, flag=fl))
    return cases


def run_one(case: TestCase, alc: Path, repo_root: Path, tests_root: Path, target: str | None, no_cache: bool) -> TestResult:
    t0 = time.monotonic()
    s = case.spec
    common_dir = tests_root / "common"
    compile_only = bool(target)

    with tempfile.TemporaryDirectory(prefix="altest_") as td:
        td_path = Path(td)
        exe_name = "test_bin.exe" if (host_os() == "windows" or (target and target.startswith("windows"))) else "test_bin"
        out_bin = td_path / exe_name

        cmd = [str(alc), str(s.path)]
        if s.expect == "compile_err":
            cmd.append("--check")
        else:
            cmd.append(str(out_bin))
        cmd += ["--mem", case.mode, "--no-color", "-L", str(common_dir)]
        if case.flag != "default":
            cmd.append(case.flag)
        if target:
            cmd += ["--target", target]
        if no_cache:
            cmd.append("--no-cache")

        try:
            comp = subprocess.run(
                cmd,
                cwd=str(repo_root),
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=max(20, s.timeout * 2),
            )
        except subprocess.TimeoutExpired:
            return TestResult(case, "TIMEOUT", int((time.monotonic() - t0) * 1000), "compile timeout")

        comp_out = (comp.stdout + "\n" + comp.stderr).strip()
        if comp.returncode < 0 or comp.returncode in (134, 139):
            return TestResult(case, "CRASH", int((time.monotonic() - t0) * 1000), f"compiler crashed rc={comp.returncode}", comp_out)

        if s.expect == "compile_err":
            if comp.returncode == 0:
                return TestResult(case, "FAIL", int((time.monotonic() - t0) * 1000), "expected compile error, but succeeded", comp_out)
            for needle in s.err_contains:
                if needle.lower() not in comp_out.lower():
                    return TestResult(case, "FAIL", int((time.monotonic() - t0) * 1000), f"missing expected error text: {needle!r}", comp_out)
            return TestResult(case, "PASS", int((time.monotonic() - t0) * 1000), output=comp_out)

        if comp.returncode != 0:
            return TestResult(case, "FAIL", int((time.monotonic() - t0) * 1000), f"compile failed rc={comp.returncode}", comp_out)

        if compile_only:
            return TestResult(case, "PASS", int((time.monotonic() - t0) * 1000), "cross-compiled")

        run_env = os.environ.copy()
        run_env["AL_TEST_TMP"] = td
        run_env["AL_TEST_FIXTURES"] = str(tests_root / "fixtures")

        try:
            proc = subprocess.run(
                [str(out_bin)] + s.args,
                cwd=str(td_path),
                input=s.stdin,
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=s.timeout,
                env=run_env,
            )
        except subprocess.TimeoutExpired:
            return TestResult(case, "TIMEOUT", int((time.monotonic() - t0) * 1000), f"runtime timeout ({s.timeout}s)")

        run_out = (proc.stdout + ("\n--- stderr ---\n" + proc.stderr if proc.stderr else "")).strip()
        dur = int((time.monotonic() - t0) * 1000)

        if proc.returncode < 0 or proc.returncode in (134, 139):
            return TestResult(case, "CRASH", dur, f"runtime crashed rc={proc.returncode}", run_out)

        if s.expect == "runtime_err":
            if proc.returncode == 0:
                return TestResult(case, "FAIL", dur, "expected runtime error, but exited 0", run_out)
            for needle in s.err_contains:
                if needle.lower() not in run_out.lower():
                    return TestResult(case, "FAIL", dur, f"missing expected runtime error: {needle!r}", run_out)
            return TestResult(case, "PASS", dur, output=run_out)

        if proc.returncode != 0:
            return TestResult(case, "FAIL", dur, f"runtime failed rc={proc.returncode}", run_out)
        for needle in s.stdout_contains:
            if needle not in proc.stdout:
                return TestResult(case, "FAIL", dur, f"stdout missing: {needle!r}", run_out)
        return TestResult(case, "PASS", dur, output=run_out)


def write_junit(path: Path, results: list[TestResult]) -> None:
    suite = ET.Element(
        "testsuite",
        name="al-tests",
        tests=str(len(results)),
        failures=str(sum(1 for r in results if r.status != "PASS")),
        time=f"{sum(r.duration_ms for r in results) / 1000.0:.3f}",
    )
    for r in results:
        tc = ET.SubElement(suite, "testcase", name=r.case.name, time=f"{r.duration_ms / 1000.0:.3f}")
        if r.status != "PASS":
            f = ET.SubElement(tc, "failure", message=f"{r.status}: {r.message}")
            f.text = r.output
    ET.ElementTree(suite).write(path, encoding="utf-8", xml_declaration=True)


def write_json(path: Path, results: list[TestResult]) -> None:
    payload = {
        "total": len(results),
        "passed": sum(1 for r in results if r.status == "PASS"),
        "failed": sum(1 for r in results if r.status != "PASS"),
        "results": [
            {
                "name": r.case.name,
                "status": r.status,
                "duration_ms": r.duration_ms,
                "message": r.message,
                "output": r.output if r.status != "PASS" else "",
            }
            for r in results
        ],
    }
    path.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--alc", default=None, help="Path to alc binary")
    ap.add_argument("--profile", choices=["fast", "full", "stress"], default="fast")
    ap.add_argument("--filter", default="", help="Substring filter on test path")
    ap.add_argument("--tag", default="", help="Only run tests with this tag")
    ap.add_argument("--mem", default="", help="Restrict to memory mode (gc|own|arena)")
    ap.add_argument("--flag", default="", help="Restrict to flag (default|--fast|-g)")
    ap.add_argument("--target", default=None, help="Cross-compile only for target")
    ap.add_argument("--no-cache", action="store_true")
    ap.add_argument("--include-stress", action="store_true")
    ap.add_argument("--jobs", type=int, default=max(1, os.cpu_count() or 1))
    ap.add_argument("--verbose", "-v", action="store_true")
    ap.add_argument("--json", default=None)
    ap.add_argument("--junit", default=None)
    args = ap.parse_args()

    tests_root = Path(__file__).resolve().parent
    repo_root = tests_root.parent
    alc = find_compiler(args.alc, repo_root)

    specs = discover_tests(tests_root)
    cases = build_cases(specs, args)
    if not cases:
        print("No tests matched.")
        return 1

    print(f"AL test runner | compiler={alc} | profile={args.profile} | cases={len(cases)} | jobs={args.jobs}")
    t0 = time.monotonic()
    results: list[TestResult] = []

    with concurrent.futures.ThreadPoolExecutor(max_workers=args.jobs) as pool:
        futs = [pool.submit(run_one, c, alc, repo_root, tests_root, args.target, args.no_cache) for c in cases]
        for fut in concurrent.futures.as_completed(futs):
            r = fut.result()
            results.append(r)
            if r.status == "PASS":
                if args.verbose:
                    print(f"  PASS  {r.case.name} ({r.duration_ms} ms)")
            else:
                print(f"  {r.status:5s} {r.case.name} ({r.duration_ms} ms) -- {r.message}")
                if r.output:
                    for ln in r.output.splitlines()[:25]:
                        print(f"        {ln}")

    results.sort(key=lambda x: x.case.name)
    total_ms = int((time.monotonic() - t0) * 1000)
    passed = sum(1 for r in results if r.status == "PASS")
    failed = len(results) - passed

    print(f"\nSummary: {passed}/{len(results)} passed, {failed} failed in {total_ms / 1000.0:.2f}s")
    if args.json:
        write_json(Path(args.json), results)
    if args.junit:
        write_junit(Path(args.junit), results)
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
