#!/bin/sh
# LIB=<Lemo-Opuscar library> sh build.sh
exec sh "$(dirname "$0")/../engine/build.sh" "$(dirname "$0")" 01-long-way-down-a-sentence
