#!/usr/bin/env python3
"""True cost of one frame, taken from macOS's own running totals for the game.

    tools/cost.py --size 1920,1200 --time night --rain 1

Takes the game's own switches, runs it without a window for about ten seconds
and prints milliseconds per frame on the graphics chip and the processor.
Run one at a time: two of these share the chip and spoil each other's numbers.
"""
import os, re, subprocess, sys, tempfile, threading, time
from pathlib import Path

target = Path(os.environ.get("CARGO_TARGET_DIR", "target"))
game = Path(__file__).resolve().parent.parent / target / "release/zuta-smena-native"


def out(*command):
    return subprocess.run(command, capture_output=True, text=True).stdout


def graphics(pid):
    """Milliseconds the graphics chip has worked for this program so far."""
    clients = out("ioreg", "-r", "-c", "AGXDeviceUserClient", "-l", "-w0").split("+-o ")
    mine = (c for c in clients if f'"pid {pid},' in c)
    return sum(int(n) for c in mine for n in re.findall(r'accumulatedGPUTime"=(\d+)', c)) / 1e6


def processor(pid):
    minutes, seconds = out("ps", "-o", "time=", "-p", str(pid)).strip().rsplit(":", 1)
    return (int(minutes.split(":")[-1]) * 60 + float(seconds)) * 1000


picture = Path(tempfile.gettempdir()) / "zuta-smena-cost.png"
run = subprocess.Popen(
    [game, "--shot", picture, "--frames", "100000", *sys.argv[1:]],
    stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
)
frame = 0


def follow():
    global frame
    for line in run.stdout:
        if found := re.search(r"frame (\d+)", line):
            frame = int(found[1])


threading.Thread(target=follow, daemon=True).start()
try:
    now = lambda: (frame, graphics(run.pid), processor(run.pid), time.time() * 1000)
    time.sleep(6)
    before = now()
    time.sleep(4)
    frames, chip, cpu, wall = (b - a for a, b in zip(before, now()))
    memory = re.search(r"Footprint: (.*? [MG]B)", out("footprint", str(run.pid)))
finally:
    run.kill()
if not frames:
    sys.exit("No frames were drawn while measuring.")
print(f"{frames} frames: graphics {chip / frames:.1f} ms, processor {cpu / frames:.1f} ms, "
      f"every {wall / frames:.1f} ms, memory {memory[1] if memory else '?'}")
