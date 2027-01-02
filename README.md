<a id="english"></a>

<p align="center">
  <strong>English</strong> &nbsp; · &nbsp; <a href="#francais"><strong>Lire en français ↓</strong></a>
</p>

![Masjid Weather · Massy, France](Apercus/Masjid-Weather.svg)

<p align="center">
  <a href="https://github.com/idMasjid/Masjid_Weather/actions/workflows/image.yml"><img alt="Build and publish" src="https://github.com/idMasjid/Masjid_Weather/actions/workflows/image.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/users/idMasjid/packages/container/package/masjid_weather"><img alt="Docker · AMD64 and ARM64" src="https://img.shields.io/badge/Docker-AMD64%20%C2%B7%20ARM64-176379?logo=docker&amp;logoColor=white"></a>
  <a href="#display-languages"><img alt="English, French, Arabic" src="https://img.shields.io/badge/Display-EN%20%C2%B7%20FR%20%C2%B7%20AR-16755f"></a>
</p>

<p align="center">
  <a href="#compatible-station">Station</a> &nbsp; · &nbsp;
  <a href="#install-masjid-weather">Install</a> &nbsp; · &nbsp;
  <a href="#automatic-updates">Automatic updates</a> &nbsp; · &nbsp;
  <a href="#customization">Customize</a> &nbsp; · &nbsp;
  <a href="#missing-image-or-container">Troubleshooting</a>
</p>

# Live weather at your place of worship

**Masjid Weather** brings readings from a local Tempest station to lobby TVs, digital signs and phones. Built for the mosque in Massy, France, it lets other mosques and places of worship use their own name, logo and photographs. Visitors open a read-only page. Staff manage the station from a separate console.

[![English dashboard showing the mosque in Massy and eight weather cards](Apercus/Projection-en.png)](Apercus/Projection-en.png)

<p align="center"><sub>Simulated readings &nbsp; · &nbsp; <a href="Apercus/Projection-ar.png">العربية</a> &nbsp; · &nbsp; <a href="Apercus/Projection-nuit-simulation.png">Night view</a> &nbsp; · &nbsp; <a href="Apercus/Mobile-simulation.png">Phone</a> &nbsp; · &nbsp; <a href="Apercus/Console-simulation.png">Admin console</a></sub></p>

| At a glance | On the display |
| --- | --- |
| **Outside now** | Temperature, feels-like temperature, wind direction, current speed and peak gust |
| **Eight animated cards** | Wind, humidity, pressure, UV index, precipitation, solar radiation, illuminance and lightning |
| **Over 24 hours** | Rainfall and lightning graphs, with a separate pressure trend over three hours |
| **Day and night** | 19 scenes, sunset switching and an optional Friday animation |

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

Open the console on port **8787** and select **Settings**. Your changes apply to all displays connected to the server.

1. In **Location**, enter your venue’s name and coordinates. Latitude and longitude determine the sunrise and sunset times. Elevation is optional.
2. In **Appearance**, upload your logo or choose **No logo**. Your custom logo also becomes the browser tab icon.
3. Choose **All conditions · default background** and upload a photo of your building. You can override it for any of the 19 daytime and nighttime scenes. JPEG, PNG and WebP files are supported. A 3:1 panorama works best.
4. Turn **Show worshippers on Fridays** on or off to suit your community. Enter your admin key and click **Save**.

For example, one photo of your building replaces all the Massy illustrations. If you then add a second photo for rainy nights, it appears only when it rains after sunset. All other scenes keep the default photo.

> **Admin key** — In Docker, `METEO_ADMIN_KEY` lets you save changes. Without it, settings are read-only. Data collection and the public display continue to work. Keep the key out of GitHub.

<a id="display-languages"></a>

### Console and public display languages

As of version 1.6.0, both pages support [French](Apercus/Projection-jour-simulation.png), [English](Apercus/Projection-en.png) and [Arabic](Apercus/Projection-ar.png). Arabic uses a right-to-left layout. Existing installations default to French.

- **Admin console** — Use **FR / EN / ع** at the top of the page. This preference stays in the administrator’s browser.
- **Public displays** — On port 8787, open **Settings → Appearance → Public display language**. Choose a language, enter the admin key and click **Save**. All displays on port 8788 apply the new language on the next data refresh, usually within three seconds. The setting is stored in `station.json`.
- **Automatic rotation** — In the same menu, select **Automatic rotation**, set **Seconds per language** and save. Starting with version 1.7.0, the display fades from French to Arabic to English and repeats. The default is **5 seconds per language**, or 15 seconds per cycle. Choose any whole number from 1 to 3,600. To stop the rotation, save a single language. The console stays in your preferred language.

After upgrading from an earlier release, reload any open pages once. Your venue name stays as entered. Changing languages keeps the public clock and Friday animation on `Europe/Paris` time.

## Install Masjid Weather

Choose **one installation method per Linux server**. The examples use a single Docker image for AMD64 and ARM64, `ghcr.io/idmasjid/masjid_weather:1.7.0`. If you already tried installing the app, start with [troubleshooting](#missing-image-or-container).

| Your setup | Instructions |
| --- | --- |
| Portainer managing the station server | [Create a Portainer stack](#portainer-on-docker-standalone) |
| Docker on the command line | [Start with docker run](#docker-cli) |
| Docker Compose on the command line | [Start with docker compose](#docker-compose-cli) |
| Existing native Alpine service | [Migrate from OpenRC to Portainer and preserve your data](Portainer/ALPINE.md) (French) |
| Existing weather stack | [Enable automatic updates](#automatic-updates) |

### Before you start

Connect the server to the same broadcast network as the **Tempest hub**. The server needs its own private IPv4 address and three free ports, TCP `8787` and `8788`, and UDP `50222`. The examples use [host networking](https://docs.docker.com/engine/network/drivers/host/) to receive the readings. The pages are served directly on the host’s IP address, so Docker’s **Ports** column may be empty.

- Restrict port `8787` to the administration network. The key protects settings changes. Anyone who can reach this port can still view the console.
- Use port `8788` for display devices. The page is read-only.
- On Alpine, run `rc-service meteo-locale status` to check for the native service. It uses the same ports and runs outside Docker, so the pages can work even if no container appears in Portainer.

### Portainer on Docker Standalone

GitHub publishes the image to the `ghcr.io` registry. **Deploying the stack downloads the image and creates the container on your server.** You can skip the manual `.tar` import.

1. Go to **Home → Environments** and select the **Docker Standalone** environment on the server that receives the hub’s messages.
2. Search **Stacks** and **Containers** for `meteo`, `masjid` and `weather`, including stopped containers. If you already have a Git stack, [update it in place](#automatic-updates). If only a volume remains, find the previous stack name so you can reuse the data.
3. For a first installation, select **Stacks → Add stack → Git repository**. Depending on your Portainer version, enter the URL directly or create a Git source using that URL.

| Field | Value |
| --- | --- |
| Name | `masjid-weather` |
| Repository URL | `https://github.com/idMasjid/Masjid_Weather.git` |
| Repository reference | `refs/heads/portainer` |
| GitOps updates | **Polling** · `5m` |
| Compose path | `Portainer/stack-github.yml` |
| Authentication for the public repository | Off |

4. Under **Environment variables**, set `METEO_ADMIN_KEY` to a long, random private value. To select a specific hub, set `TEMPEST_HUB_IP` to its IPv4 address. Leave this field empty for automatic detection. Without `METEO_ADMIN_KEY`, settings are read-only.
5. Click **Deploy the stack**. Under **Containers**, look for the `meteo` service, usually named `masjid-weather-meteo-1`. Under **Images**, search for `masjid_weather` with an underscore. [Check both pages](#en-verification).

<a id="automatic-updates"></a>

#### Automatic updates for an existing Git stack

1. Open **Stacks → your weather stack → Edit stack settings**. Keep the stack name, environment variables, admin key and volume mounted at `/data`. Back up that volume before changing the deployment.
2. Select the repository, **`refs/heads/portainer`** and the Compose path shown above. Enable **GitOps updates → Polling** with a **Fetch interval** of `5m`. Leave **Force redeployment** off if displayed.
3. Save the settings and use **Pull and redeploy** to install the current version immediately. [Check reception and version](#en-verification). Reload pages left open from versions before 1.6.1. From 1.6.1 onward, an open public display reloads itself when the version number changes.

[GitHub Actions](https://github.com/idMasjid/Masjid_Weather/actions/workflows/image.yml) tests the app, publishes the Docker image and verifies the registry before writing its exact digest to the [portainer branch](https://github.com/idMasjid/Masjid_Weather/tree/portainer). Portainer checks that branch every five minutes. Documentation changes alone do not trigger a restart. Collection pauses briefly while Docker replaces the container.

For manual updates or rollback, disable **GitOps updates**, select `refs/heads/main`, set `METEO_TAG` to a published version and redeploy. The automatic branch ignores `METEO_TAG`. A stack created in the **Web editor** uses manual updates. If you have one, check its volume mapping before migrating it to Git.

[Portainer Git settings](https://docs.portainer.io/user/docker/stacks/edit) · [Automatic updates](https://docs.portainer.io/user/docker/stacks/add#gitops-updates) · [Published images](https://github.com/users/idMasjid/packages/container/package/masjid_weather)

<a id="en-preparation"></a>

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

To retrieve the key in a private terminal, run `grep '^METEO_ADMIN_KEY=' .env`. Use the value after the equals sign. Never publish this file. Before first startup you can set `TEMPEST_HUB_IP=` in `.env` to your hub’s IP address. If the volume has already been initialized, change the filter in **Settings → Connection**.

### Docker CLI

After [preparing the server](#en-preparation), start a standalone container. Data is stored in the `masjid-weather-data` volume.

```sh
cd /opt/masjid-weather
docker pull ghcr.io/idmasjid/masjid_weather:1.7.0
docker run -d --name masjid-weather \
  --network host --restart unless-stopped --init \
  --read-only --cap-drop ALL --security-opt no-new-privileges:true \
  --env-file .env \
  --mount type=volume,source=masjid-weather-data,target=/data \
  ghcr.io/idmasjid/masjid_weather:1.7.0
docker ps -a --filter name=masjid-weather
docker logs --tail 30 masjid-weather
```

Use `docker stop masjid-weather` or `docker start masjid-weather` to stop or restart the container. To upgrade, back up the volume and `.env` file and pull the new image first. Run `docker stop masjid-weather` followed by `docker rm masjid-weather`. Repeat the `docker run` command with the new image reference and the same volume. [Docker reference](https://docs.docker.com/reference/cli/docker/container/run/)

### Docker Compose CLI

After [preparing the server](#en-preparation), download the stack file as `compose.yaml` **on first installation**. Compose reads `.env` automatically. The `masjid-weather` project stores data in `masjid-weather_mesures`. Keep the same project name for upgrades.

```sh
cd /opt/masjid-weather
wget -O compose.yaml https://raw.githubusercontent.com/idMasjid/Masjid_Weather/main/Portainer/stack-github.yml
docker compose config --quiet
docker compose up -d
docker compose ps -a
docker compose logs --tail 30 meteo
```

To pause and resume collection, use `docker compose stop` and `docker compose start`. To upgrade, set `METEO_TAG` in `.env` to a published version, for example `METEO_TAG=1.7.0`, then run `docker compose up -d` from the same directory. The stack requests an image pull on each deployment. Keep the directory and volume. Avoid `docker compose down -v` because it removes the data volume. [Compose reference](https://docs.docker.com/reference/cli/docker/compose/up/)

<a id="en-verification"></a>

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
| Image download fails | Run `docker pull ghcr.io/idmasjid/masjid_weather:1.7.0` on this host. Check DNS resolution and outbound HTTPS access to GitHub. For access errors, see the [registry guide](Portainer/MISE-A-JOUR.md) (French). |
| The pages load but the station is waiting for data | Check the hub IP filter, VLAN, Wi-Fi isolation and UDP port 50222. A `hub_status` message alone does not carry the eight readings. |

To monitor reception for two minutes, run `docker exec masjid-weather /meteo --udp` or `docker compose exec -T meteo /meteo --udp` depending on how you deployed the app. For a Portainer stack, replace `masjid-weather` in the `docker exec` command with the actual container name. The minimal image has no shell.

Back up the volume mounted at `/data` to preserve settings, custom images and the last 24 hours of readings. Back up your admin key separately.

## Reading the display

Both pages refresh data from the server every three seconds. They share the same cards, animations and charts. After 15 seconds without a rapid wind sample, the wind card falls back to the average for the latest observation interval. The maximum gust covers that same interval. The compass shows where the wind is coming from.

Rainfall and lightning totals cover the available readings from the past 24 hours. Each of the 48 bars represents half an hour. Gaps in collection may leave the totals incomplete. The display shows station pressure and uses up to three hours of readings to calculate the trend. Sky conditions are estimates based on sensor data.

The public display switches to night mode at sunset. The console lets you review the history, export readings as CSV and simulate weather conditions. Simulations stay in the console. The public display indicates when it is waiting for data or has lost the signal and hides stale readings.

<details>
<summary><strong>Development · Rust, TypeScript and Docker Buildx</strong></summary>

## Development

The Rust server receives UDP readings. Both pages use strict TypeScript in [frontend](frontend/). The eight shared cards live in [weather.ts](frontend/weather.ts) and scene animations in [scenes.ts](frontend/scenes.ts). Edit the TypeScript sources on GitHub. The generated JavaScript files under `web/` are excluded from the repository. Docker and GitHub Actions compile them before building the server. The final image contains neither Node.js nor npm.

For local development, install Rust and Node.js 22 with npm. Run `npm run build` before Cargo each time you change the TypeScript sources. To check types without generating files, use `npm run check`.

```sh
npm ci --ignore-scripts
npm run build
cargo test --locked
cargo run --release --locked
```

Both local URLs default to `127.0.0.1`. Run `npm run standalone` to generate the standalone demo page. To rebuild the image with Docker Buildx, run `docker buildx build --platform linux/amd64 --load -t meteo-massy:1.7.0 .` or replace `amd64` with `arm64`.

The [publishing workflow](.github/workflows/image.yml) tags the image with the version in `Cargo.toml`, the commit SHA and `latest`. For a new release, update `Cargo.toml`, `Cargo.lock` and the version in the Compose template, migration script and installation examples. Check that the build succeeds in [Actions](https://github.com/idMasjid/Masjid_Weather/actions).

</details>

[Tempest UDP protocol](https://weatherflow.github.io/Tempest/api/udp/v171/) · [CMM logo](https://mosquee-massy.fr/index.php/aboutCmm) · [Manrope license](web/Manrope-LICENSE.txt)

[↑ Back to top](#english) &nbsp; · &nbsp; [Lire en français ↓](#francais)

---

<a id="francais"></a>

<p align="center"><a href="#english">↑ English</a> &nbsp; · &nbsp; <strong>Français</strong></p>

# Masjid Weather

<p align="center">
  <a href="#station-compatible">Station</a> &nbsp; · &nbsp;
  <a href="#installer-masjid-weather">Installation</a> &nbsp; · &nbsp;
  <a href="#mises-a-jour">Mises à jour automatiques</a> &nbsp; · &nbsp;
  <a href="#langues">Langues</a> &nbsp; · &nbsp;
  <a href="#personnalisation">Personnalisation</a> &nbsp; · &nbsp;
  <a href="#image-ou-conteneur-introuvable">Dépannage</a>
</p>

## La météo en direct sur les écrans de votre lieu de culte

**Masjid Weather** affiche les relevés d’une station Tempest sur les téléviseurs du hall, les écrans géants et les téléphones. Conçue pour la mosquée de Massy, l’application s’adapte aux autres mosquées et lieux de culte. Vous pouvez choisir votre nom, votre logo et vos photos. Les visiteurs consultent une page en lecture seule. L’équipe gère la station dans une console séparée.

[![Vue de jour de la mosquée de Massy avec les huit cartes météo](Apercus/Projection-jour-simulation.png)](Apercus/Projection-jour-simulation.png)

<p align="center"><sub>Mesures simulées &nbsp; · &nbsp; <a href="Apercus/Projection-ar.png">العربية</a> &nbsp; · &nbsp; <a href="Apercus/Projection-nuit-simulation.png">Vue de nuit</a> &nbsp; · &nbsp; <a href="Apercus/Mobile-simulation.png">Téléphone</a> &nbsp; · &nbsp; <a href="Apercus/Console-simulation.png">Console</a></sub></p>

| En un coup d’œil | Sur l’écran |
| --- | --- |
| **En ce moment** | Température, ressenti, direction du vent, vitesse instantanée et rafale maximale |
| **Huit cartes animées** | Vent, humidité, pression, indice UV, précipitations, rayonnement solaire, luminosité et foudre |
| **Sur 24 heures** | Graphiques de la pluie et des impacts de foudre, avec une tendance de pression sur trois heures |
| **Du jour à la nuit** | 19 décors, passage au mode nuit au coucher du soleil et animation du vendredi en option |

## Station compatible

Utilisez une **[station météo Tempest de WeatherFlow](https://shop.tempest.earth/products/tempest)** avec sa sonde extérieure Tempest (numéro de série commençant par `ST-`) et son **hub Wi-Fi** intérieur.

La sonde transmet ses mesures au hub. Le hub les diffuse sur le réseau local via **UDP 50222**. Masjid Weather reçoit ces messages sur un serveur Linux et fournit deux pages web. Une fois la station configurée, l’application collecte et affiche les relevés sans contacter un service météo externe. Aucune clé API Tempest n’est nécessaire.

Le serveur attend les observations complètes `obs_st` et utilise `rapid_wind` pour le vent instantané. Les anciennes sondes WeatherFlow AIR et SKY, qui envoient `obs_air` et `obs_sky`, ne sont pas prises en charge. [Référence du protocole UDP Tempest](https://weatherflow.github.io/Tempest/api/udp/v171/)

## Écran public et console

Après l’[installation](#installer-masjid-weather), remplacez `IP_DU_SERVEUR` par l’adresse de la machine qui héberge Masjid Weather. Pour l’affichage dynamique, ajoutez l’adresse du **port 8788** comme page web dans votre logiciel de diffusion.

| Usage | Adresse sur le réseau local |
| --- | --- |
| Écran public en lecture seule | `http://IP_DU_SERVEUR:8788/` |
| Console et historique | `http://IP_DU_SERVEUR:8787/` |
| État de la réception UDP | `http://IP_DU_SERVEUR:8787/api/udp` |
| Version et mesures publiques | `http://IP_DU_SERVEUR:8788/meteo.json` |

## Personnalisation

Ouvrez la console sur le port **8787**, puis **Paramètres**. Les modifications s’appliquent à tous les écrans reliés au serveur.

1. Dans **Lieu**, saisissez le nom à afficher et les coordonnées de votre bâtiment. La latitude et la longitude servent au calcul du lever et du coucher du soleil. L’altitude est facultative.
2. Dans **Apparence**, importez votre logo ou choisissez **Sans logo**. Le logo personnalisé sert aussi d’icône d’onglet.
3. Choisissez **Tous les temps · fond commun** et importez une photo de votre édifice. Vous pouvez ensuite remplacer le fond pour une condition précise parmi les 19 décors de jour et de nuit. Les images JPEG, PNG et WebP sont acceptées. Un panorama au format 3:1 est recommandé.
4. Cochez ou décochez **Afficher les fidèles le vendredi** selon les usages de votre lieu de culte. Saisissez votre clé d’administration et cliquez sur **Enregistrer**.

Par exemple, une seule photo de votre bâtiment suffit pour remplacer les illustrations de Massy. Si vous ajoutez ensuite une vue de nuit sous la pluie, elle apparaîtra uniquement dans ces conditions. Le fond commun restera visible le reste du temps.

> **Clé d’administration** — Sur le serveur Docker, `METEO_ADMIN_KEY` autorise l’enregistrement des paramètres. Sans cette clé, les réglages restent en lecture seule. La collecte et l’écran public continuent de fonctionner. Gardez cette clé hors de GitHub.

<a id="langues"></a>

### Langue de la console et des écrans géants

Depuis la version 1.6.0, les deux pages proposent le [français](Apercus/Projection-jour-simulation.png), l’[anglais](Apercus/Projection-en.png) et l’[arabe](Apercus/Projection-ar.png). La présentation arabe se lit de droite à gauche. Le français reste la langue par défaut des installations existantes.

- **Console** — Utilisez le sélecteur **FR / EN / ع** en haut de la page. Ce choix reste dans le navigateur de l’administrateur.
- **Écrans publics** — Sur le port 8787, ouvrez **Paramètres → Apparence → Langue des écrans publics**. Choisissez la langue, saisissez la clé d’administration puis cliquez sur **Enregistrer**. Tous les écrans sur le port 8788 appliquent le choix à la prochaine actualisation des données, normalement sous trois secondes. Le réglage persiste dans `station.json`.
- **Alternance automatique** — Dans le même menu, choisissez **Alternance automatique**, réglez **Secondes par langue** puis enregistrez. Depuis la version 1.7.0, l’écran passe en fondu du français à l’arabe, puis à l’anglais, et recommence. La durée par défaut est de **5 secondes par langue**, soit 15 secondes par cycle. Saisissez un nombre entier de 1 à 3 600. Pour arrêter l’alternance, choisissez une langue fixe et enregistrez. La console conserve sa propre langue.

Après une mise à jour depuis une version antérieure, rechargez une fois les pages déjà ouvertes. Le nom du lieu reste celui que vous avez saisi. La langue ne change pas le fuseau `Europe/Paris` utilisé pour l’horloge publique et l’animation du vendredi.

## Installer Masjid Weather

Choisissez **une seule méthode par serveur Linux**. Les exemples utilisent la même image pour AMD64 et ARM64, `ghcr.io/idmasjid/masjid_weather:1.7.0`. Si vous avez déjà tenté une installation, commencez par le [diagnostic des conteneurs et images](#image-ou-conteneur-introuvable).

| Vous disposez de… | Procédure |
| --- | --- |
| Portainer sur le serveur de la station | [Créer une pile Portainer](#portainer) |
| Docker seul, en ligne de commande | [Démarrer avec docker run](#docker) |
| Docker Compose, en ligne de commande | [Démarrer avec docker compose](#docker-compose) |
| Une météo déjà installée comme service Alpine | [Migrer d’OpenRC vers Portainer sans écraser les données](Portainer/ALPINE.md) |
| Une pile météo déjà installée | [Mettre à jour la pile existante](Portainer/MISE-A-JOUR.md) |

### Avant de commencer

Placez le serveur sur le réseau de diffusion du **hub Tempest**. Il lui faut sa propre adresse IPv4 privée et trois ports libres, TCP `8787` et `8788`, UDP `50222`. Les exemples utilisent le [réseau hôte](https://docs.docker.com/engine/network/drivers/host/) pour recevoir les mesures. Les pages sont joignables directement sur l’IP du serveur. La colonne **Ports** de Docker peut donc rester vide.

- Limitez le port `8787` au réseau d’administration. La clé protège l’enregistrement des réglages. La consultation de la console reste accessible aux machines qui peuvent joindre ce port.
- Réservez le port `8788` aux appareils de diffusion. La page est en lecture seule.
- Sur Alpine, vérifiez la présence du service natif `meteo-locale` avec `rc-service meteo-locale status`. Il utilise les mêmes ports et fonctionne en dehors de Docker. Il peut donc servir les pages sans apparaître dans Portainer.

### Portainer

La publication sur GitHub met l’image à disposition dans le registre `ghcr.io`. **Le déploiement sur le serveur télécharge l’image et crée le conteneur.** Aucune importation de fichier `.tar` n’est nécessaire.

1. Dans **Home → Environments**, ouvrez l’environnement **Docker Standalone** qui correspond au serveur relié au hub.
2. Vérifiez **Stacks** et **Containers**, y compris les conteneurs arrêtés. Recherchez `meteo`, `masjid` et `weather`. Si une pile existe, conservez-la et suivez le [guide de mise à jour](Portainer/MISE-A-JOUR.md). Si seul un ancien volume existe, retrouvez le nom de la pile avant de déployer pour réutiliser les données.
3. Pour une première installation, ouvrez **Stacks → Add stack → Git repository**. Selon la version de Portainer, saisissez l’URL ou créez une source Git avec cette URL.

| Champ | Valeur |
| --- | --- |
| Name | `masjid-weather` |
| Repository URL | `https://github.com/idMasjid/Masjid_Weather.git` |
| Repository reference | `refs/heads/portainer` |
| GitOps updates | **Polling** · `5m` |
| Compose path | `Portainer/stack-github.yml` |
| Authentication du dépôt public | Désactivée |

4. Dans **Environment variables**, ajoutez `METEO_ADMIN_KEY` avec une valeur longue, aléatoire et privée. Pour sélectionner un hub précis, ajoutez `TEMPEST_HUB_IP` avec son adresse IPv4. Laissez cette variable vide pour la détection automatique. Sans `METEO_ADMIN_KEY`, les réglages restent en lecture seule.
5. Cliquez sur **Deploy the stack**. Dans **Containers**, recherchez le service `meteo`, généralement nommé `masjid-weather-meteo-1`. Dans **Images**, cherchez `masjid_weather` avec un trait de soulignement. [Vérifiez les deux pages](#verification).

<a id="mises-a-jour"></a>

#### Mises à jour automatiques sur une pile Git existante

1. Ouvrez **Stacks → votre pile météo → Edit stack settings**. Conservez le nom de la pile, les variables, la clé d’administration et le volume monté sur `/data`. Sauvegardez ce volume avant de modifier le déploiement.
2. Sélectionnez le dépôt, **`refs/heads/portainer`** et le chemin Compose indiqués ci-dessus. Activez **GitOps updates → Polling**. Réglez **Fetch interval** sur `5m`. Laissez **Force redeployment** désactivé si cette option est proposée.
3. Enregistrez puis utilisez **Pull and redeploy** pour installer la version publiée dès maintenant. [Vérifiez la réception et la version](#verification). Rechargez une fois les pages ouvertes avant la version 1.6.1. À partir de cette version, la page publique se recharge automatiquement quand le numéro de version change.

[GitHub Actions](https://github.com/idMasjid/Masjid_Weather/actions/workflows/image.yml) teste l’application, publie l’image Docker et vérifie le registre avant d’inscrire son empreinte exacte sur la [branche portainer](https://github.com/idMasjid/Masjid_Weather/tree/portainer). Portainer consulte cette branche toutes les cinq minutes. Une modification de la documentation seule ne relance rien. La collecte s’interrompt brièvement pendant le remplacement du conteneur.

Pour choisir une version ou revenir en arrière, désactivez **GitOps updates**, sélectionnez `refs/heads/main`, réglez `METEO_TAG` sur un numéro publié puis redéployez. La branche automatique ignore `METEO_TAG`. Une pile créée dans le **Web editor** se met à jour manuellement. Vérifiez le montage du volume avant de la migrer vers Git.

[Guide de mise à jour et de retour arrière](Portainer/MISE-A-JOUR.md) · [Paramètres Git de Portainer](https://docs.portainer.io/user/docker/stacks/edit) · [Mises à jour automatiques](https://docs.portainer.io/user/docker/stacks/add#gitops-updates)

<a id="preparation"></a>

### Préparer le serveur pour la ligne de commande

Les deux méthodes suivantes s’exécutent dans le terminal de **l’hôte Linux**. Sur Alpine avec OpenRC, si Docker est absent, activez le dépôt `community` de votre version d’Alpine et installez les paquets en tant que root. Si Docker fonctionne déjà, ignorez ce bloc. Pour ajouter uniquement Compose, utilisez `apk add --no-cache docker-cli-compose`. Voir le paquet [docker-cli-compose](https://pkgs.alpinelinux.org/package/v3.22/community/x86_64/docker-cli-compose).

```sh
apk add --no-cache docker docker-cli-compose
rc-update add docker default
rc-service docker start
docker version
docker compose version
```

Créez un répertoire privé et une clé. Les commandes conservent le fichier `.env` s’il existe déjà.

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

Pour récupérer la clé dans un terminal privé, utilisez `grep '^METEO_ADMIN_KEY=' .env`. Gardez la valeur après le signe égal. Ne publiez jamais ce fichier. Avant le premier démarrage, vous pouvez compléter `TEMPEST_HUB_IP=` dans `.env` avec l’IP du hub. Sur un volume déjà initialisé, modifiez le filtre dans **Paramètres → Connexion**.

### Docker

Après la [préparation du serveur](#preparation), démarrez un conteneur autonome. Les données persistent dans le volume `masjid-weather-data`.

```sh
cd /opt/masjid-weather
docker pull ghcr.io/idmasjid/masjid_weather:1.7.0
docker run -d --name masjid-weather \
  --network host --restart unless-stopped --init \
  --read-only --cap-drop ALL --security-opt no-new-privileges:true \
  --env-file .env \
  --mount type=volume,source=masjid-weather-data,target=/data \
  ghcr.io/idmasjid/masjid_weather:1.7.0
docker ps -a --filter name=masjid-weather
docker logs --tail 30 masjid-weather
```

Pour arrêter ou relancer ce conteneur, utilisez `docker stop masjid-weather` ou `docker start masjid-weather`. Pour une mise à jour, sauvegardez le volume et le fichier `.env`, téléchargez d’abord la nouvelle version, puis exécutez `docker stop masjid-weather` et `docker rm masjid-weather`. Relancez la commande `docker run` avec la nouvelle référence et le même volume. [Référence Docker](https://docs.docker.com/reference/cli/docker/container/run/)

### Docker Compose

Après la [préparation du serveur](#preparation), téléchargez le fichier de pile sous le nom `compose.yaml` **à la première installation**. Compose lit automatiquement `.env`. Le projet `masjid-weather` conserve les données dans `masjid-weather_mesures`. Conservez ce nom de projet lors des mises à jour.

```sh
cd /opt/masjid-weather
wget -O compose.yaml https://raw.githubusercontent.com/idMasjid/Masjid_Weather/main/Portainer/stack-github.yml
docker compose config --quiet
docker compose up -d
docker compose ps -a
docker compose logs --tail 30 meteo
```

Pour arrêter et reprendre la collecte, utilisez `docker compose stop` puis `docker compose start`. Pour mettre à jour, renseignez le numéro publié dans `METEO_TAG` dans le fichier `.env`, par exemple `METEO_TAG=1.7.0`, puis exécutez `docker compose up -d` dans le même dossier. Le fichier demande le téléchargement de l’image à chaque déploiement. Conservez le dossier et le volume. Évitez `docker compose down -v`, qui supprimerait le volume de données. [Référence Compose](https://docs.docker.com/reference/cli/docker/compose/up/)

<a id="verification"></a>

### Vérifier le démarrage et la réception

Depuis le serveur, vérifiez que les deux services répondent. La première commande affiche notamment la version. La seconde indique le nombre de paquets et de relevés complets reçus.

```sh
wget -qO- http://127.0.0.1:8788/meteo.json
echo
wget -qO- http://127.0.0.1:8787/api/udp
```

Depuis un autre appareil du réseau, remplacez `IP_DU_SERVEUR` dans les adresses en haut de page. Un conteneur `healthy` indique que la console HTTP répond. Pour confirmer la réception météo, recherchez des observations `obs_st` dans le diagnostic. Attendez quelques minutes après le démarrage.

### Image ou conteneur introuvable

Sur l’hôte géré par Portainer, vérifiez le moteur Docker ciblé, les conteneurs même arrêtés, les images et les volumes. Les filtres incluent aussi les anciennes versions locales `meteo-massy`.

```sh
docker info --format '{{.Name}}'
docker ps -a --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}' | grep -Ei 'NAMES|masjid|meteo|tempest|weather'
docker image ls --format '{{.Repository}}:{{.Tag}}' | grep -Ei 'masjid|meteo|tempest|weather'
docker volume ls --format '{{.Name}}' | grep -Ei 'mesures|masjid|meteo|tempest|weather'
```

| Résultat | Action |
| --- | --- |
| Docker voit le conteneur, Portainer ne l’affiche pas | Vérifiez l’environnement choisi dans Portainer, les filtres et vos droits de consultation. |
| L’image seule est présente | Déployez la pile ou lancez le conteneur selon une seule des méthodes ci-dessus. |
| Aucune entrée météo | Vérifiez d’abord l’hôte, les piles et le service Alpine natif, puis lancez une première installation si nécessaire. |
| `Exited` ou `Restarting` | Consultez **Containers → Logs** ou `docker logs --tail 50 NOM_DU_CONTENEUR`. Sur Alpine, utilisez `netstat -ln` pour vérifier si les ports 8787, 8788 ou 50222 sont déjà occupés. |
| Échec du téléchargement | Testez `docker pull ghcr.io/idmasjid/masjid_weather:1.7.0` sur cet hôte. Vérifiez la résolution DNS et la sortie HTTPS vers GitHub. En cas de refus d’accès, consultez le [guide du registre](Portainer/MISE-A-JOUR.md). |
| Pages accessibles, station en attente | Vérifiez le filtre IP, le VLAN, l’isolation Wi-Fi et le port UDP 50222. Un paquet `hub_status` seul ne contient pas les huit mesures. |

Pour observer le récepteur pendant deux minutes, exécutez `docker exec masjid-weather /meteo --udp` ou `docker compose exec -T meteo /meteo --udp` selon la méthode utilisée. Pour une pile Portainer, remplacez `masjid-weather` par le nom réel du conteneur dans la commande `docker exec`. L’image minimale ne contient pas de shell.

Sauvegardez le volume monté sur `/data` pour conserver les réglages, les images personnalisées et les 24 dernières heures de relevés. Sauvegardez la clé d’administration séparément.

## Comprendre l’affichage

Les deux vues actualisent les données auprès du serveur toutes les trois secondes. Elles partagent les mêmes cartes, animations et graphiques. Après 15 secondes sans nouvel échantillon de vent instantané, la carte affiche la vitesse moyenne du dernier relevé. La rafale maximale concerne le dernier intervalle de mesure. La boussole indique la provenance du vent.

Le cumul des précipitations et le nombre d’impacts couvrent les 24 dernières heures de données disponibles. Les 48 barres représentent chacune une demi-heure. Une interruption de collecte peut rendre ces cumuls incomplets. La pression affichée est locale. La tendance utilise jusqu’à trois heures de mesures. Les conditions du ciel sont estimées à partir des capteurs.

L’écran public passe en mode nuit au coucher du soleil. Dans la console, vous pouvez consulter l’historique, exporter les mesures en CSV et simuler différentes conditions météo. Les simulations restent dans la console. L’écran public indique l’attente ou la perte de signal et masque les mesures trop anciennes.

<details>
<summary><strong>Développement · Rust, TypeScript et Docker Buildx</strong></summary>

## Développement

Le serveur Rust reçoit les mesures UDP. Les deux pages sont écrites en TypeScript strict dans [frontend](frontend/). Le fichier [weather.ts](frontend/weather.ts) contient les huit cartes communes et [scenes.ts](frontend/scenes.ts) les animations. Modifiez les fichiers TypeScript sur GitHub. Les fichiers JavaScript générés dans `web/` sont exclus du dépôt. Docker et GitHub Actions les compilent avant la construction du serveur. L’image finale ne contient ni Node.js ni npm.

Pour développer localement, installez Rust et Node.js 22 avec npm. Relancez `npm run build` avant Cargo après chaque changement TypeScript. Pour vérifier les types seuls, lancez `npm run check`.

```sh
npm ci --ignore-scripts
npm run build
cargo test --locked
cargo run --release --locked
```

En local, les deux adresses utilisent `127.0.0.1` par défaut. La commande `npm run standalone` produit le fichier autonome de démonstration. Pour reconstruire l’image sur une machine disposant de Docker Buildx, utilisez `docker buildx build --platform linux/amd64 --load -t meteo-massy:1.7.0 .` ou remplacez `amd64` par `arm64`.

Le [workflow de publication](.github/workflows/image.yml) utilise la version de `Cargo.toml`, le SHA du commit et le tag `latest`. Pour une nouvelle version, actualisez `Cargo.toml`, `Cargo.lock` et le numéro de version dans le modèle Compose, le script de migration et les exemples d’installation. Vérifiez le succès de la construction dans [Actions](https://github.com/idMasjid/Masjid_Weather/actions).

</details>

[Protocole UDP Tempest](https://weatherflow.github.io/Tempest/api/udp/v171/) · [Logo du CMM](https://mosquee-massy.fr/index.php/aboutCmm) · [Licence de Manrope](web/Manrope-LICENSE.txt)

[↑ Retour à la version française](#francais) &nbsp; · &nbsp; [English](#english)
