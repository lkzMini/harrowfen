#!/bin/sh
# Rebuilds the map and every sprite from code. Needs gcc with OpenMP, Python 3, numpy and Pillow. Takes several minutes.
set -e
cd "$(dirname "$0")"
mkdir -p ../raw ../web/art
rm -f ../raw/*.rgba
python3 map.py
gcc -O3 -march=native -ffast-math -fopenmp render.c -o render -lm
./render all
./render gear
python3 pack.py
python3 stone.py
