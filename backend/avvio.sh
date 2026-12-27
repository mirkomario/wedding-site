#!/bin/sh
set -e

./matrimonio-api migrate --force
# Inserisce il programma di partenza solo la prima volta.
./matrimonio-api db:seed --force
exec ./matrimonio-api
