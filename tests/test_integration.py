#!/usr/bin/env python3
"""
Integration tests for packaging (.alp/.all/.als/W^X/--embed/--ir),
tooling (--diag json, --fmt, --lsp), parallel .alcache safety,
and cross-compilation matrix across all 9 targets.
"""
from __future__ import annotations

import concurrent.futures
import json
import os
import platform
import shutil
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

ALL_TARGETS = [
    "linux-x64", "linux-x86", "linux-arm64", "linux-arm", "linux-riscv64",
    "windows-x64", "windows-x86", "windows-arm64", "macos-arm64",
]


def host_os() -> str:
    s = platform.system().lower()
    if s.startswith("win"):
        return "windows"
    if s == "darwin":
        return "macos"
    return "linux"


def find_alc(repo_root: Path) -> Path:
    for c in [repo_root / ".bin/alc", repo_root.parent / ".bin/alc", repo_root / "alc", repo_root / "alc.exe"]:
        if c.exists():
            return c.resolve()
    w = shutil.which("alc")
    if w:
        return Path(w).resolve()
    raise SystemExit("alc not found")


def run(cmd: list[str], cwd: Path, inp: bytes | None = None, timeout: int = 30) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, cwd=str(cwd), input=inp, capture_output=True, timeout=timeout)


def check_elf_no_rwx(elf_path: Path) -> None:
    data = elf_path.read_bytes()
    assert data[:4] == b"\x7fELF", "not an ELF file"
    ei_class = data[4]
    if ei_class == 2:
        e_phoff = struct.unpack_from("<Q", data, 32)[0]
        e_phentsize, e_phnum = struct.unpack_from("<HH", data, 54)
        for i in range(e_phnum):
            off = e_phoff + i * e_phentsize
            p_type, p_flags = struct.unpack_from("<II", data, off)
            if p_type == 1:  # PT_LOAD
                assert not ((p_flags & 2) and (p_flags & 1)), f"PT_LOAD[{i}] is RWX (flags={p_flags:#x})"
    else:
        e_phoff = struct.unpack_from("<I", data, 28)[0]
        e_phentsize, e_phnum = struct.unpack_from("<HH", data, 42)
        for i in range(e_phnum):
            off = e_phoff + i * e_phentsize
            p_type = struct.unpack_from("<I", data, off)[0]
            p_flags = struct.unpack_from("<I", data, off + 24)[0]
            if p_type == 1:
                assert not ((p_flags & 2) and (p_flags & 1)), f"PT_LOAD[{i}] is RWX (flags={p_flags:#x})"


def test_alp_and_embed(alc: Path, repo_root: Path) -> None:
    with tempfile.TemporaryDirectory() as td:
        d = Path(td)
        (d / "hello.txt").write_text("embedded-payload-123", encoding="utf-8")
        (d / "App.alc").write_text(
            'Use Terminal\nUse Assets\n\nClass App {\n\tMain () {\n'
            '\t\tTerminal.OutLine(Assets.ReadText("hello.txt"))\n'
            '\t}\n}\n',
            encoding="utf-8",
        )
        (d / "app.alp").write_text(
            "name=demo\nversion=1.0\ntype=binary\nentry=App.alc\n"
            "output=bin/demo\nmem=gc\ntarget=host\nembed=hello.txt\n",
            encoding="utf-8",
        )
        r = run([str(alc), "--project-info", str(d / "app.alp")], repo_root)
        assert r.returncode == 0 and b"demo" in r.stdout, r.stderr

        r = run([str(alc), str(d / "app.alp"), "--check"], repo_root)
        assert r.returncode == 0, r.stderr

        r = run([str(alc), str(d / "app.alp")], repo_root)
        assert r.returncode == 0, r.stdout + r.stderr

        out = d / "bin/demo"
        r = run([str(out)], d)
        assert r.returncode == 0 and b"embedded-payload-123" in r.stdout, r.stdout + r.stderr
    print("PASS: packaging/.alp + --embed/Assets")


def test_all_library(alc: Path, repo_root: Path) -> None:
    with tempfile.TemporaryDirectory() as td:
        d = Path(td)
        lib_src = d / "mathlib"
        lib_src.mkdir()
        (lib_src / "Calc.alc").write_text(
            "Class Calc {\n\tAdd (a As Integer, b As Integer) {\n\t\tReturn a + b\n\t} As Static Integer\n} As Static\n",
            encoding="utf-8",
        )
        all_path = d / "calc.all"
        r = run([str(alc), "--lib", str(all_path), str(lib_src / "Calc.alc"), "--name", "CalcLib", "--version", "2.0"], repo_root)
        assert r.returncode == 0 and all_path.exists(), r.stdout + r.stderr

        r = run([str(alc), "--lib-info", str(all_path)], repo_root)
        assert r.returncode == 0 and b"ALL2" in r.stdout, r.stdout + r.stderr

        (d / "Main.alc").write_text(
            'Use Terminal\nUse CalcLib/Calc\n\nClass Main {\n\tMain () {\n'
            '\t\tTerminal.OutLine("sum=" + Calc.Add(19, 23) As String)\n'
            '\t}\n}\n',
            encoding="utf-8",
        )
        out = d / "app"
        r = run([str(alc), str(d / "Main.alc"), str(out), "-L", str(all_path)], repo_root)
        assert r.returncode == 0, r.stdout + r.stderr
        r = run([str(out)], d)
        assert r.returncode == 0 and b"sum=42" in r.stdout, r.stdout + r.stderr
    print("PASS: packaging/.all (ALL2)")


def test_als_shared_and_no_rwx(alc: Path, repo_root: Path) -> None:
    if host_os() != "linux":
        print("SKIP: packaging/.als W^X check (linux only)")
        return
    with tempfile.TemporaryDirectory() as td:
        d = Path(td)
        (d / "SharedMod.alc").write_text(
            "Class SharedMod {\n\tMul (a As Integer, b As Integer) {\n\t\tReturn a * b\n\t} As Static Integer\n} As Static\n",
            encoding="utf-8",
        )
        als = d / "sharedmod.als"
        hdr = d / "sharedmod.h"
        r = run([str(alc), "--shared", str(als), str(d / "SharedMod.alc"), "--header", str(hdr)], repo_root)
        assert r.returncode == 0 and als.exists() and hdr.exists(), r.stdout + r.stderr
        assert "SharedMod_Mul" in hdr.read_text(encoding="utf-8")
        check_elf_no_rwx(als)
    print("PASS: packaging/.als + CHeader + W^X (no RWX PT_LOAD)")


def test_ir_dump(alc: Path, repo_root: Path) -> None:
    with tempfile.TemporaryDirectory() as td:
        d = Path(td)
        src = d / "IrSample.alc"
        ir = d / "out.ir"
        src.write_text(
            'Use Terminal\nClass IrSample {\n\tCalc (x As Integer) {\n\t\tReturn x + 1\n\t} As Static Integer\n'
            '\tMain () {\n\t\tTerminal.OutLine(Calc(1) As String)\n\t}\n}\n',
            encoding="utf-8",
        )
        r = run([str(alc), str(src), "--check", "--ir", str(ir)], repo_root)
        assert r.returncode == 0 and ir.exists() and ir.stat().st_size > 100, r.stdout + r.stderr
        r = run([str(alc), str(src), "--ir-func", "IrSample.Calc"], repo_root)
        assert r.returncode == 0 and b"func " in r.stdout and b"endfunc" in r.stdout, r.stdout + r.stderr
    print("PASS: tooling/--ir & --ir-func")


def test_diag_json(alc: Path, repo_root: Path) -> None:
    with tempfile.TemporaryDirectory() as td:
        d = Path(td)
        src = d / "Bad.alc"
        src.write_text("Class Bad {\n\tMain () {\n\t\tSet x As Integer = unknownVar\n\t}\n}\n", encoding="utf-8")
        r = run([str(alc), str(src), "--check", "--diag", "json"], repo_root)
        assert r.returncode != 0
        line = r.stderr.decode("utf-8", errors="replace").strip().splitlines()[-1]
        obj = json.loads(line)
        assert obj["severity"] == "error"
        assert obj["line"] == 3
        assert obj["col"] >= 1
        assert obj["message"]
    print("PASS: tooling/--diag json")


def test_fmt_idempotent(alc: Path, repo_root: Path) -> None:
    with tempfile.TemporaryDirectory() as td:
        d = Path(td)
        src = d / "Messy.alc"
        src.write_text("Class Messy {\nMain () {\nIf (True) {\nSet x As Integer = 1\n}\n}\n}\n", encoding="utf-8")
        r1 = run([str(alc), "--fmt", str(src)], repo_root)
        assert r1.returncode == 0
        f1 = d / "Fmt1.alc"
        f1.write_bytes(r1.stdout)
        r2 = run([str(alc), "--fmt", str(f1)], repo_root)
        assert r2.returncode == 0
        assert r1.stdout == r2.stdout, "formatter is not idempotent"
        assert b"\tSet x" in r1.stdout
    print("PASS: tooling/--fmt idempotency")


def lsp_frame(obj: dict) -> bytes:
    body = json.dumps(obj).encode("utf-8")
    return f"Content-Length: {len(body)}\r\n\r\n".encode("ascii") + body


def test_lsp_smoke(alc: Path, repo_root: Path) -> None:
    with tempfile.TemporaryDirectory() as td:
        d = Path(td)
        doc_path = d / "Sample.alc"
        doc_uri = doc_path.as_uri()
        code = "Use Terminal\n\nClass Sample {\n\tGreet () {\n\t\tTerminal.OutLine(\"hi\")\n\t}\n\tMain () {\n\t\tGreet()\n\t}\n}\n"
        doc_path.write_text(code, encoding="utf-8")

        stream = b"".join([
            lsp_frame({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"rootUri": d.as_uri()}}),
            lsp_frame({"jsonrpc": "2.0", "method": "textDocument/didOpen", "params": {"textDocument": {"uri": doc_uri, "text": code}}}),
            lsp_frame({"jsonrpc": "2.0", "id": 2, "method": "textDocument/documentSymbol", "params": {"textDocument": {"uri": doc_uri}}}),
            lsp_frame({"jsonrpc": "2.0", "id": 3, "method": "textDocument/completion", "params": {"textDocument": {"uri": doc_uri}, "position": {"line": 7, "character": 2}}}),
            lsp_frame({"jsonrpc": "2.0", "id": 4, "method": "textDocument/hover", "params": {"textDocument": {"uri": doc_uri}, "position": {"line": 7, "character": 3}}}),
            lsp_frame({"jsonrpc": "2.0", "id": 5, "method": "textDocument/formatting", "params": {"textDocument": {"uri": doc_uri}}}),
            lsp_frame({"jsonrpc": "2.0", "method": "textDocument/didChange", "params": {"textDocument": {"uri": doc_uri}, "contentChanges": [{"text": "Class Sample {\n\tMain () {\n\t\tSet x As Integer = bad\n\t}\n}\n"}]}}),
            lsp_frame({"jsonrpc": "2.0", "method": "textDocument/didClose", "params": {"textDocument": {"uri": doc_uri}}}),
            lsp_frame({"jsonrpc": "2.0", "id": 6, "method": "shutdown", "params": {}}),
            lsp_frame({"jsonrpc": "2.0", "method": "exit", "params": {}}),
        ])

        r = run([str(alc), "--lsp", str(d)], repo_root, inp=stream, timeout=30)
        assert r.returncode == 0, r.stderr
        raw = r.stdout
        msgs = []
        pos = 0
        while pos < len(raw):
            hdr_end = raw.find(b"\r\n\r\n", pos)
            if hdr_end < 0:
                break
            hdr = raw[pos:hdr_end].decode("ascii")
            cl = 0
            for ln in hdr.split("\r\n"):
                if ln.lower().startswith("content-length:"):
                    cl = int(ln.split(":", 1)[1].strip())
            body = raw[hdr_end + 4:hdr_end + 4 + cl]
            msgs.append(json.loads(body.decode("utf-8")))
            pos = hdr_end + 4 + cl

        by_id = {m["id"]: m for m in msgs if "id" in m}
        assert by_id[1]["result"]["serverInfo"]["name"] == "al-lsp"
        assert len(by_id[2]["result"]) >= 2
        assert len(by_id[3]["result"]) > 0
        assert by_id[4]["result"] is not None
        assert len(by_id[5]["result"]) == 1
        assert by_id[6]["result"] is None
        diags = [m for m in msgs if m.get("method") == "textDocument/publishDiagnostics"]
        assert any(len(m["params"]["diagnostics"]) > 0 for m in diags), "expected error diagnostic after didChange"
    print("PASS: tooling/--lsp full JSON-RPC smoke")


def test_parallel_alcache(alc: Path, repo_root: Path) -> None:
    with tempfile.TemporaryDirectory() as td:
        d = Path(td)
        (d / "Par.alc").write_text(
            'Use Terminal\nClass Par {\n\tMain () {\n\t\tTerminal.OutLine("ok")\n\t}\n}\n',
            encoding="utf-8",
        )
        # Run 4 concurrent builds sharing the exact same cwd/.alcache
        def build_one(i: int) -> int:
            r = run([str(alc), str(d / "Par.alc"), str(d / f"par_{i}"), "-L", str(repo_root / "compiler/native"), "-L", str(repo_root / "compiler/lib")], d)
            return r.returncode

        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            rcs = list(pool.map(build_one, range(4)))
        assert all(rc == 0 for rc in rcs), f"parallel .alcache build failed: {rcs}"
    print("PASS: compiler/parallel atomic .alcache")


def test_cross_compile_all_targets(alc: Path, repo_root: Path) -> None:
    with tempfile.TemporaryDirectory() as td:
        d = Path(td)
        src = d / "Cross.alc"
        src.write_text(
            'Use Terminal\nClass Cross {\n\tAdd (a As Integer, b As Integer) {\n\t\tReturn a + b\n\t} As Static Integer\n'
            '\tMain () {\n\t\tTerminal.OutLine("v=" + Add(20, 22) As String)\n\t}\n}\n',
            encoding="utf-8",
        )
        for tgt in ALL_TARGETS:
            out = d / f"cross_{tgt}"
            r = run([str(alc), str(src), str(out), "--target", tgt, "--no-cache"], repo_root, timeout=60)
            assert r.returncode == 0 and out.exists() and out.stat().st_size > 1000, f"target {tgt} failed: {r.stderr}"
    print(f"PASS: compiler/cross-compile ({len(ALL_TARGETS)} targets)")


def main() -> int:
    repo_root = Path(__file__).resolve().parent.parent
    alc = find_alc(repo_root)
    print(f"Running integration suite with compiler={alc}\n")
    tests = [
        test_alp_and_embed,
        test_all_library,
        test_als_shared_and_no_rwx,
        test_ir_dump,
        test_diag_json,
        test_fmt_idempotent,
        test_lsp_smoke,
        test_parallel_alcache,
        test_cross_compile_all_targets,
    ]
    failed = 0
    for fn in tests:
        try:
            fn(alc, repo_root)
        except Exception as e:
            print(f"FAIL: {fn.__name__}: {e}")
            failed += 1
    print(f"\nIntegration summary: {len(tests) - failed}/{len(tests)} passed")
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
