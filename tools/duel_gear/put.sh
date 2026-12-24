#!/bin/bash
# put.sh <raw> <name> : 圧縮して各フォルダへ
cd /tmp/gt && npx gltf-transform meshopt $1 /tmp/gt/g.glb --level medium 2>&1 | grep -iE "error"; cp g.glb /home/claude/duel/assets/$2.glb; cp g.glb /home/claude/tscheck/dist/games/duel/assets/$2.glb; ls -la /home/claude/duel/assets/$2.glb | awk '{print $5,$9}'
