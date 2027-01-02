#!/bin/sh
# Préparation unique pour la pile Portainer nommée masjid-weather.
set -eu
umask 077
die() { echo "$*" >&2; exit 1; }
svc=meteo-locale
src=/var/lib/meteo-locale
volume=masjid-weather_mesures
image=ghcr.io/idmasjid/masjid_weather:1.6.1
helper=alpine:3.22
[ "$(id -u)" -eq 0 ] && [ -f /etc/alpine-release ] || die "Lancer sur Alpine avec les droits root."
[ -S /var/run/docker.sock ] || die "Docker local indisponible."
unset DOCKER_CONTEXT
export DOCKER_HOST=unix:///var/run/docker.sock
docker info >/dev/null
grep -qx 'command="/usr/local/bin/meteo-locale"' "/etc/init.d/$svc" &&
grep -qx 'directory="/var/lib/meteo-locale"' "/etc/init.d/$svc" || die "Installation OpenRC différente. Vérifier le service."
rc-service "$svc" status
pid=$(cat /run/meteo-locale.pid)
[ "$(readlink "/proc/$pid/exe")" = /usr/local/bin/meteo-locale ] || die "Processus inattendu."
for port in 8787 8788 50222; do
  netstat -lnptu 2>/dev/null | awk -v p=":$port" -v pid="$pid/" '
    $4 ~ (p "$") && index($NF,pid)==1 { ok=1 } END { exit !ok }
  ' || die "Le port $port ne correspond pas au processus OpenRC."
done
[ -s "$src/station.json" ] && [ -s "$src/observations.json" ] || die "Réglages ou historique absents."
[ ! -L "$src" ] && [ -z "$(find "$src" -type l -print)" ] || die "Liens symboliques détectés."
if docker volume inspect "$volume" >/dev/null 2>&1; then die "Volume déjà présent. Aucune modification."; fi
[ -z "$(docker ps -aq --filter label=com.docker.compose.project=masjid-weather)" ] || die "Pile déjà présente."
echo "Service et données trouvés sur $(hostname)."
wget -qO- http://127.0.0.1:8787/api/udp
[ "${1:-}" = preparer ] || { echo "Contrôle terminé. Le service reste actif."; exit 0; }

# Tout télécharger avant l'interruption.
docker pull "$image"
docker pull "$helper"
backup=$(mktemp -d /root/meteo-sauvegarde.XXXXXX)
tar -czf "$backup/meteo.tgz" -C / var/lib/meteo-locale etc/conf.d/meteo-locale
tar -tzf "$backup/meteo.tgz" >/dev/null
echo "Sauvegarde privée dans $backup. Les données d'origine resteront sur place."
docker volume create --label com.docker.compose.project=masjid-weather --label com.docker.compose.volume=mesures "$volume"
rc-service "$svc" stop
trap 'rc-service "$svc" start || echo "Vérifier le service OpenRC."' EXIT
trap 'exit 1' INT TERM HUP
docker run --rm --network none --read-only -v "$src:/source:ro" -v "$volume:/data" "$helper" sh -eu -c '
  [ -z "$(ls -A /data)" ] && [ -z "$(find /source -type l -print)" ] || exit 1
  cp -a /source/station.json /source/observations.json /data/
  if [ -d /source/images ]; then cp -a /source/images /data/; fi
  cmp /source/station.json /data/station.json
  cmp /source/observations.json /data/observations.json
  chown -R 10001:10001 /data
  chmod 750 /data
'
trap - EXIT INT TERM HUP
echo "Déployer maintenant la pile masjid-weather dans Portainer. Le service natif est arrêté."
echo "Après vérification de la réception UDP dans Docker, exécuter rc-update del meteo-locale default."
echo "En cas d'échec, arrêter la pile puis exécuter rc-service meteo-locale start."
