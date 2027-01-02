# Masjid Weather

[Français](README.md) · **English** &nbsp; | &nbsp; [Compatible station](#compatible-station) · [Customization](#customization) · [Installation](#install-masjid-weather)

**Masjid Weather shows visitors the weather measured at your place of worship.** Originally built for the mosque in Massy, France, the dashboard can be adapted to other mosques and places of worship. Set your own name, logo and photographs in the admin console without editing the code.

The public display fits lobby TVs, large digital signs, computers and phones. It shows the temperature and what it feels like outside, along with eight animated cards for wind, humidity, pressure, UV index, precipitation, solar radiation, illuminance and lightning.

![Daytime display showing the mosque in Massy and the eight weather cards](Apercus/Projection-en.png)

[Night view](Apercus/Projection-nuit-simulation.png) · [Mobile view](Apercus/Mobile-simulation.png) · [Admin console cards](Apercus/Console-simulation.png)

All previews use simulated readings.

## Compatible station

Use a **[Tempest Weather Station by WeatherFlow](https://shop.tempest.earth/products/tempest)** with the outdoor Tempest sensor (serial number starting with `ST-`) and its indoor **Wi-Fi hub**.

The sensor sends its readings to the hub. The hub broadcasts them on the local network over **UDP port 50222**. Masjid Weather receives these messages on a Linux server and serves two web pages. Once the station is set up, the app collects and displays readings without contacting an external weather service. No Tempest API key is required.

The server reads full observations from `obs_st` and uses `rapid_wind` for current wind speed. Older WeatherFlow AIR and SKY sensors use `obs_air` and `obs_sky` and are unsupported. [Tempest UDP reference](https://weatherflow.github.io/Tempest/api/udp/v171/)

## Public display and admin console

After [installation](#install-masjid-weather), replace `SERVER_IP` with the IP address of the computer running Masjid Weather. For digital signage, add the URL on **port 8788** as a web page in your signage player.

| Purpose | Local network URL |
| --- | --- |
| Read-only public display | `http://SERVER_IP:8788/` |
| Admin console and history | `http://SERVER_IP:8787/` |
| UDP reception status | `http://SERVER_IP:8787/api/udp` |
| Version and public readings | `http://SERVER_IP:8788/meteo.json` |

## Customization

Open the console on port **8787** and select **Paramètres** (Settings). Your changes apply to all displays connected to the server.

1. In **Lieu** (Location), enter your venue’s name and coordinates. Latitude and longitude determine the sunrise and sunset times. Elevation is optional.
2. In **Appearance**, upload your logo or choose **No logo**. Your custom logo also becomes the browser tab icon.
3. Choose **Tous les temps · fond commun** (Default background for all conditions) and upload a photo of your building. You can override it for any of the 19 daytime and nighttime scenes. JPEG, PNG and WebP files are supported. A 3:1 panorama works best.
4. Turn **Afficher les fidèles le vendredi** (Show worshippers on Fridays) on or off to suit your community. Enter your admin key and click **Enregistrer** (Save).

For example, one photo of your building replaces all the Massy illustrations. If you then add a second photo for rainy nights, it appears only when it rains after sunset. All other scenes keep the default photo.

> **Admin key** — In Docker, `METEO_ADMIN_KEY` lets you save changes. Without it, settings are read-only. Data collection and the public display continue to work. Keep the key out of GitHub.

### Console and public display languages

As of version 1.6.0, both pages support [French](Apercus/Projection-jour-simulation.png), [English](Apercus/Projection-en.png) and [Arabic](Apercus/Projection-ar.png). Arabic uses a right-to-left layout. Existing installations default to French.

- **Admin console** — Use **FR / EN / ع** at the top of the page. This preference stays in the administrator’s browser.
- **Public displays** — On port 8787, open **Settings → Appearance → Public display language**. Choose a language, enter the admin key and click **Save**. All displays on port 8788 apply the new language on the next data refresh, usually within three seconds. The setting is stored in `station.json`.

After upgrading from an earlier release, reload any open pages once. Your venue name stays as entered. Changing languages keeps the public clock and Friday animation on `Europe/Paris` time.

## Install Masjid Weather

Choose **one installation method per Linux server**. Portainer, Docker and Docker Compose all use the same AMD64 and ARM64 image, `ghcr.io/idmasjid/masjid_weather:1.6.0`. If you already tried installing the app, start with [troubleshooting](#missing-image-or-container).

| Your setup | Instructions |
| --- | --- |
| Portainer managing the station server | [Create a Portainer stack](#portainer) |
| Docker on the command line | [Start with docker run](#docker) |
| Docker Compose on the command line | [Start with docker compose](#docker-compose) |
| Existing native Alpine service | [Migrate from OpenRC to Portainer and preserve your data](Portainer/ALPINE.md) (French) |
| Existing weather stack | [Update the existing stack](Portainer/MISE-A-JOUR.md) (French) |

### Before you start

Connect the server to the same broadcast network as the **Tempest hub**. The server needs its own private IPv4 address and three free ports, TCP `8787` and `8788`, and UDP `50222`. The examples use [host networking](https://docs.docker.com/engine/network/drivers/host/) to receive the readings. The pages are served directly on the host’s IP address, so Docker’s **Ports** column may be empty.

- Restrict port `8787` to the administration network. The key protects settings changes. Anyone who can reach this port can still view the console.
- Use port `8788` for display devices. The page is read-only.
- On Alpine, run `rc-service meteo-locale status` to check for the native service. It uses the same ports and runs outside Docker, so the pages can work even if no container appears in Portainer.

### Portainer

GitHub publishes the image to the `ghcr.io` registry. **Deploying the stack downloads the image and creates the container on your server.** You can skip the manual `.tar` import.

1. Go to **Home → Environments** and select the **Docker Standalone** environment on the server that receives the hub’s messages.
2. Search **Stacks** and **Containers** for `meteo`, `masjid` and `weather`, including stopped containers. If a stack exists, keep it and follow the [update guide](Portainer/MISE-A-JOUR.md) (French). If only a volume remains, find the previous stack name so you can reuse the data.
3. For a first installation, select **Stacks → Add stack → Git repository**. Depending on your Portainer version, enter the URL directly or create a Git source using that URL.

| Field | Value |
| --- | --- |
| Name | `masjid-weather` |
| Repository URL | `https://github.com/idMasjid/Masjid_Weather.git` |
| Repository reference | `refs/heads/main` or select `main` from the list |
| Compose path | `Portainer/stack-github.yml` |
| Authentication for the public repository | Off |

4. Under **Environment variables**, set `METEO_ADMIN_KEY` to a long, random private value. To select a specific hub, set `TEMPEST_HUB_IP` to its IPv4 address. Leave this field empty for automatic detection. Without `METEO_ADMIN_KEY`, settings are read-only. The default version is `1.6.0`.
5. Click **Deploy the stack**. Under **Containers**, look for the `meteo` service, usually named `masjid-weather-meteo-1`. Under **Images**, search for `masjid_weather` with an underscore. [Check both pages](#verification).

To update a Git stack, wait for [GitHub Actions](https://github.com/idMasjid/Masjid_Weather/actions) to succeed. Open the stack and select **Pull and redeploy** with image pulling enabled. If you pinned `METEO_TAG`, change it to the desired version before redeploying. Keep the volume mounted at `/data`.

Alternatively, open **Stacks → Add stack → Web editor**, paste the contents of the [stack file](https://raw.githubusercontent.com/idMasjid/Masjid_Weather/main/Portainer/stack-github.yml) and follow steps 4 and 5.

To test the download on its own, open **Images → Advanced mode**, enter `ghcr.io/idmasjid/masjid_weather:1.6.0` and click **Pull the image**. This only adds the image to the selected environment. [Pull an image](https://docs.portainer.io/user/docker/images/pull) · [Create a stack](https://docs.portainer.io/user/docker/stacks/add)

<a id="preparation"></a>

### Prepare the server for command-line installation

Run the following commands on the **Linux host**. On Alpine with OpenRC, if Docker is missing, enable the `community` repository for your Alpine release and install the packages as root. If Docker is already running, skip this block. To add Compose on its own, use `apk add --no-cache docker-cli-compose`. See the [docker-cli-compose package](https://pkgs.alpinelinux.org/package/v3.22/community/x86_64/docker-cli-compose).

```sh
apk add --no-cache docker docker-cli-compose
rc-update add docker default
rc-service docker start
docker version
docker compose version
```

Create a private directory and generate a key. These commands preserve an existing `.env` file.

```sh
umask 077
mkdir -p /opt/masjid-weather
cd /opt/masjid-weather || exit 1
if [ ! -e .env ]; then
  key=$(od -An -N24 -tx1 /dev/urandom | tr -d '[:space:]')
  [ "${#key}" -eq 48 ] || exit 1
  printf 'METEO_ADMIN_KEY=%s\nTEMPEST_HUB_IP=\n' "$key" > .env
  unset key
fi
```

To retrieve the key in a private terminal, run `grep '^METEO_ADMIN_KEY=' .env`. Use the value after the equals sign. Never publish this file. Before first startup you can set `TEMPEST_HUB_IP=` in `.env` to your hub’s IP address. If the volume has already been initialized, change the filter in **Paramètres → Connexion** (Settings → Connection).

### Docker

After [preparing the server](#preparation), start a standalone container. Data is stored in the `masjid-weather-data` volume.

```sh
cd /opt/masjid-weather
docker pull ghcr.io/idmasjid/masjid_weather:1.6.0
docker run -d --name masjid-weather \
  --network host --restart unless-stopped --init \
  --read-only --cap-drop ALL --security-opt no-new-privileges:true \
  --env-file .env \
  --mount type=volume,source=masjid-weather-data,target=/data \
  ghcr.io/idmasjid/masjid_weather:1.6.0
docker ps -a --filter name=masjid-weather
docker logs --tail 30 masjid-weather
```

Use `docker stop masjid-weather` or `docker start masjid-weather` to stop or restart the container. To upgrade, back up the volume and `.env` file and pull the new image first. Run `docker stop masjid-weather` followed by `docker rm masjid-weather`. Repeat the `docker run` command with the new image reference and the same volume. [Docker reference](https://docs.docker.com/reference/cli/docker/container/run/)

### Docker Compose

After [preparing the server](#preparation), download the stack file as `compose.yaml` **on first installation**. Compose reads `.env` automatically. The `masjid-weather` project stores data in `masjid-weather_mesures`. Keep the same project name for upgrades.

```sh
cd /opt/masjid-weather
wget -O compose.yaml https://raw.githubusercontent.com/idMasjid/Masjid_Weather/main/Portainer/stack-github.yml
docker compose config --quiet
docker compose up -d
docker compose ps -a
docker compose logs --tail 30 meteo
```

To pause and resume collection, use `docker compose stop` and `docker compose start`. To upgrade, set `METEO_TAG` in `.env` to a published version, for example `METEO_TAG=1.6.0`, then run `docker compose up -d` from the same directory. The stack requests an image pull on each deployment. Keep the directory and volume. Avoid `docker compose down -v` because it removes the data volume. [Compose reference](https://docs.docker.com/reference/cli/docker/compose/up/)

<a id="verification"></a>

### Verify startup and reception

From the server, check that both services respond. The first command shows the version and public data. The second reports the number of packets and complete observations received.

```sh
wget -qO- http://127.0.0.1:8788/meteo.json
echo
wget -qO- http://127.0.0.1:8787/api/udp
```

From another device on the network, use the URLs at the top of this page and substitute the server’s address for `SERVER_IP`. A `healthy` container means the web console responds. To confirm that the station is sending readings, look for new `obs_st` observations in the diagnostics. Allow a few minutes after startup.

### Missing image or container

On the host managed by Portainer, check which Docker engine you are using. List all containers, including stopped ones, along with images and volumes. The filters also match older local `meteo-massy` images.

```sh
docker info --format '{{.Name}}'
docker ps -a --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}' | grep -Ei 'NAMES|masjid|meteo|tempest|weather'
docker image ls --format '{{.Repository}}:{{.Tag}}' | grep -Ei 'masjid|meteo|tempest|weather'
docker volume ls --format '{{.Name}}' | grep -Ei 'mesures|masjid|meteo|tempest|weather'
```

| Finding | What to do |
| --- | --- |
| Docker lists the container but it is missing from Portainer | Check the selected environment, active filters and your access permissions. |
| Only the image is present | Deploy the stack or start the container using one of the methods above. |
| No weather entries appear | Check the host, existing stacks and the native Alpine service before starting a new installation. |
| `Exited` or `Restarting` | Check **Containers → Logs** or run `docker logs --tail 50 CONTAINER_NAME`. On Alpine, use `netstat -ln` to check whether ports 8787, 8788 or 50222 are in use. |
| Image download fails | Run `docker pull ghcr.io/idmasjid/masjid_weather:1.6.0` on this host. Check DNS resolution and outbound HTTPS access to GitHub. For access errors, see the [registry guide](Portainer/MISE-A-JOUR.md) (French). |
| The pages load but the station is waiting for data | Check the hub IP filter, VLAN, Wi-Fi isolation and UDP port 50222. A `hub_status` message alone does not carry the eight readings. |

To monitor reception for two minutes, run `docker exec masjid-weather /meteo --udp` or `docker compose exec -T meteo /meteo --udp` depending on how you deployed the app. For a Portainer stack, replace `masjid-weather` in the `docker exec` command with the actual container name. The minimal image has no shell.

Back up the volume mounted at `/data` to preserve settings, custom images and the last 24 hours of readings. Back up your admin key separately.

## Reading the display

Both pages refresh data from the server every three seconds. They share the same cards, animations and charts. After 15 seconds without a rapid wind sample, the wind card falls back to the average for the latest observation interval. The maximum gust covers that same interval. The compass shows where the wind is coming from.

Rainfall and lightning totals cover the available readings from the past 24 hours. Each of the 48 bars represents half an hour. Gaps in collection may leave the totals incomplete. The display shows station pressure and uses up to three hours of readings to calculate the trend. Sky conditions are estimates based on sensor data.

The public display switches to night mode at sunset. The console lets you review the history, export readings as CSV and simulate weather conditions. Simulations stay in the console. The public display indicates when it is waiting for data or has lost the signal and hides stale readings.

## Development

The Rust server receives UDP readings. Both pages use strict TypeScript in [frontend](frontend/). The eight shared cards live in [weather.ts](frontend/weather.ts) and scene animations in [scenes.ts](frontend/scenes.ts). Edit the TypeScript sources on GitHub. The generated JavaScript files under `web/` are excluded from the repository. Docker and GitHub Actions compile them before building the server. The final image contains neither Node.js nor npm.

For local development, install Rust and Node.js 22 with npm. Run `npm run build` before Cargo each time you change the TypeScript sources. To check types without generating files, use `npm run check`.

```sh
npm ci --ignore-scripts
npm run build
cargo test --locked
cargo run --release --locked
```

Both local URLs default to `127.0.0.1`. Run `npm run standalone` to generate the standalone demo page. To rebuild the image with Docker Buildx, run `docker buildx build --platform linux/amd64 --load -t meteo-massy:1.6.0 .` or replace `amd64` with `arm64`.

The [publishing workflow](.github/workflows/image.yml) tags the image with the version in `Cargo.toml`, the commit SHA and `latest`. For a new release, update `Cargo.toml`, `Cargo.lock` and the stack’s default tag. Check that the build succeeds in [Actions](https://github.com/idMasjid/Masjid_Weather/actions).

[Tempest UDP protocol](https://weatherflow.github.io/Tempest/api/udp/v171/) · [CMM logo](https://mosquee-massy.fr/index.php/aboutCmm) · [Manrope license](web/Manrope-LICENSE.txt)
