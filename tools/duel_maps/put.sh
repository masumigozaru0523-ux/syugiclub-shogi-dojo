#!/bin/bash
# 使い方：put.sh <id>… : 圧縮して各フォルダへ
D=/home/claude/duel; cd /home/claude/duel2
for f in dtex/*.webp; do cmp -s $f $D/assets/dt_$(basename $f) || cp $f $D/assets/dt_$(basename $f); done
for m in "$@"; do for s in "" _lite; do [ -f out/$m$s.glb ] && (cd /tmp/gt && npx gltf-transform meshopt /home/claude/duel2/out/$m$s.glb /tmp/gt/o.glb --level medium 2>&1 | grep -iE "error"; cp o.glb $D/assets/map_$m$s.glb; ls -la $D/assets/map_$m$s.glb | awk '{print $5,$9}'); done; cp out/$m.json $D/assets/; done
for t in /home/claude/tscheck/dist/games/duel; do rm -rf $t; cp -r $D $t; done
