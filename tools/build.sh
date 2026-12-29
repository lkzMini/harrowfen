#!/bin/sh
# Rebuilds the map and every sprite from code. Needs gcc with OpenMP, Python 3, numpy and Pillow. Takes several minutes.
set -e
cd "$(dirname "$0")"
mkdir -p ../raw ../web/art
rm -f ../raw/*.rgba
python3 map.py
python3 map_fen.py
python3 map_priory.py
python3 -c "print('60 44');[print(' '.join('5'*60)) for _ in range(44)]" > map_crypt.txt
gcc -O3 -march=native -ffast-math -fopenmp render.c -o render -lm
./render all
./render gear
./render more
./render more6
./render more7
python3 pack.py
python3 stone.py
