#!/usr/bin/env python3
"""Temporary inspection helper for the user-supplied CENSORED!! rhythm references."""
from pathlib import Path
import base64
import subprocess
import numpy as np

audio = Path("t+pazolite - CENSORED!! (short ver.).mp3")
video = Path("t+pazolite - CENSORED!! [EXHAUST!! ★ 4,07] FC [97,92 Acc] Osu!Mania.mp4")
assert audio.exists(), f"Missing audio: {audio}"
assert video.exists(), f"Missing layout video: {video}"

probe = subprocess.run(
    ["ffprobe", "-v", "error", "-show_entries", "format=duration",
     "-of", "default=noprint_wrappers=1:nokey=1", str(audio)],
    check=True, capture_output=True, text=True
)
duration = float(probe.stdout.strip())
print(f"SHORT_AUDIO_DURATION_SECONDS={duration:.3f}")

pcm = subprocess.run(
    ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(audio),
     "-vn", "-ac", "1", "-ar", "22050", "-f", "f32le", "pipe:1"],
    check=True, capture_output=True
).stdout
sr = 22050
samples = np.frombuffer(pcm, dtype=np.float32)
nfft, hop = 2048, 220
if len(samples) < nfft + hop:
    raise RuntimeError("Audio sample buffer is too short for onset analysis.")
frames = np.lib.stride_tricks.sliding_window_view(samples, nfft)[::hop]
window = np.hanning(nfft).astype(np.float32)
spectrum = np.abs(np.fft.rfft(frames * window, axis=1))
log_spectrum = np.log1p(spectrum)
flux = np.maximum(0, np.diff(log_spectrum, axis=0)).sum(axis=1)
flux = np.convolve(flux, np.ones(5, dtype=np.float32) / 5, mode="same")
# Keep onset candidates after the requested 3-second musical intro.
start_frame = int(3.0 * sr / hop)
segment = flux[start_frame:]
median = float(np.median(segment))
mad = float(np.median(np.abs(segment - median))) + 1e-9
threshold = median + max(2.8 * mad, float(np.std(segment)) * .42)
candidates = []
for i in range(1, len(segment) - 1):
    value = float(segment[i])
    if value >= threshold and value >= float(segment[i-1]) and value > float(segment[i+1]):
        candidates.append((i + start_frame, value))
# Non-maximum suppression: keep the strongest event in a 160ms window.
selected = []
min_gap = int(.16 * sr / hop)
for frame, strength in candidates:
    if not selected or frame - selected[-1][0] >= min_gap:
        selected.append((frame, strength))
    elif strength > selected[-1][1]:
        selected[-1] = (frame, strength)
times = [round(frame * hop / sr, 3) for frame, _ in selected]
intervals = [b-a for a,b in zip(times, times[1:]) if .20 <= b-a <= 1.0]
median_interval = float(np.median(intervals)) if intervals else 0.0
print("SPECTRAL_FLUX_ONSETS_FROM_3S=" + ",".join(f"{t:.3f}" for t in times[:100]))
print(f"ONSET_COUNT_AFTER_3S={len(times)}")
print(f"MEDIAN_ONSET_INTERVAL_SECONDS={median_interval:.3f}")
if median_interval:
    print(f"ROUGH_ONSET_RATE_BPM={60.0/median_interval:.1f}")
# Emit small visual samples for a manual read of the supplied lane layout.
for second in (5, 10, 18):
    frame = subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-ss", str(second),
         "-i", str(video), "-frames:v", "1", "-vf", "scale=560:-2",
         "-q:v", "6", "-f", "image2pipe", "-vcodec", "mjpeg", "pipe:1"],
        check=True, capture_output=True
    ).stdout
    print(f"REFERENCE_FRAME_{second}S_BASE64=" + base64.b64encode(frame).decode("ascii"))
