#!/bin/bash
# waits (up to $1 seconds) for a helper's build in /mnt/user-data/outputs/gpu to change since the last delivery; prints the changed names
D=/mnt/user-data/outputs/gpu; T=${1:-100}
for ((i=0;i<T;i+=3)); do
  L=$(find $D -name 'w-*.html' -newer /tmp/courier.stamp -printf '%f %s\n' | sort)
  if [ -n "$L" ]; then sleep 4; L2=$(find $D -name 'w-*.html' -newer /tmp/courier.stamp -printf '%f %s\n' | sort); if [ "$L" == "$L2" ]; then touch -d '-4 seconds' /tmp/courier.next; echo "$L2"; exit 0; fi; fi
  sleep 3
done
echo NONE
