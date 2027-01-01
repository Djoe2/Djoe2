#!/bin/bash
# Real footage inserts. Mixkit Stock Video Free License (social media + commercial use allowed), https://mixkit.co/license/#videoFree
# Downloads to a work folder and writes graded 1080x1920 frames to assets/clips (not committed). usage: clips.sh <workdir>
set -e; W=$1; O=$(cd "$(dirname "$0")/.." && pwd)/assets/clips; mkdir -p "$W" "$O"
get(){ [ -s "$W/$1.mp4" ] || curl -sf -o "$W/$1.mp4" "https://assets.mixkit.co/videos/$1/$1-1080.mp4"; }
# name id start frames crop-x(of 1920) crop-w grade ; source frames are used one for one: 24 fps played at 30 = gentle slow motion
cut(){ get $2; rm -f "$O/$1"_*.jpg; ffmpeg -v error -y -ss $3 -i "$W/$2.mp4" -frames:v $4 -vf "crop=$6:$6*16/9:$5:(ih-oh)*$8,scale=1080:1920:flags=lanczos,$7,unsharp=5:5:.5,noise=alls=5:allf=t" -q:v 2 -start_number 0 "$O/$1_%02d.jpg"; }
N="eq=gamma=1.1:brightness=-.02:contrast=1.12:saturation=1.15,colorbalance=bs=.06:rh=.04:bh=-.03"
cut run 43484 0.0 42 440 600 "eq=gamma=1.12:brightness=-.03:contrast=1.14:saturation=1.1,colorbalance=rs=-.04:bs=.07:rm=-.03:bm=.03" .5
cut kick 43494 1.90 26 760 600 "$N" .5
cut net 43495 2.38 34 1180 600 "$N" .5
ls "$O" | wc -l
