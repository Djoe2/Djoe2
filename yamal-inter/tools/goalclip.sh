#!/bin/bash
# Drop the real goal into the video. The clip itself and its frames are never committed.
# usage: goalclip.sh <clip> open=<sec>:<cx> kick=<sec>:<cx> net=<sec>:<cx>   (cx 0..1 = centre of the 9:16 crop; optional third value :<zoom>)
#   open = him on the ball (first second), kick = .75 s ending on the strike, net = 1 s from the ball hitting the net
set -e; V=$(realpath "$1"); shift; O=$(cd "$(dirname "$0")/.." && pwd)/assets/goal; mkdir -p "$O"; rm -f "$O"/*; J=""
declare -A N=([open]=30 [kick]=26 [net]=30)
for a in "$@"; do n=${a%%=*}; IFS=: read -r s c z <<<"${a#*=}"; z=${z:-1}; k=${N[$n]:?unknown slot $n}
  ffmpeg -v error -y -ss "$s" -i "$V" -vf "fps=30,crop='min(iw,ih*9/16)/$z':'ow*16/9':'max(0,min(iw-ow,iw*$c-ow/2))':'(ih-oh)/2',scale=1080:1920:flags=lanczos,eq=contrast=1.12:saturation=1.15:brightness=-.02,colorbalance=bs=.05:rh=.03,unsharp=5:5:.5" -frames:v $k -q:v 2 -start_number 0 "$O/${n}_%02d.jpg"
  g=$(ls "$O/${n}"_*.jpg | wc -l); [ "$g" = "$k" ] || { echo "$n: only $g of $k frames after ${s}s"; exit 1; }
  J="$J\"$n\":$k,"; done
echo "{${J%,}}" > "$O/n.json"; cat "$O/n.json"
