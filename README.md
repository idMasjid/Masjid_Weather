# Masjid Weather

**Français** · [English](README.en.md) &nbsp; | &nbsp; [Station compatible](#station-compatible) · [Personnalisation](#personnalisation) · [Installation](#installer-masjid-weather)

**Masjid Weather est un tableau de bord météo local conçu pour la mosquée de Massy.** Il permet aux visiteurs de consulter les conditions mesurées sur place. Les autres mosquées et lieux de culte peuvent adapter l’affichage à leur établissement en choisissant leur nom, leur logo et leurs photos dans la console, sans modifier le code.

L’écran public s’adapte aux téléviseurs du hall, aux écrans géants, aux ordinateurs et aux smartphones. Il affiche la température, le ressenti et huit cartes animées qui détaillent le vent, l’humidité, la pression, l’indice UV, les précipitations, le rayonnement solaire, la luminosité et la foudre.

![Écran public de jour avec la mosquée de Massy et les huit cartes météo](Apercus/Projection-jour-simulation.png)

[Vue de nuit](Apercus/Projection-nuit-simulation.png) · [Vue mobile](Apercus/Mobile-simulation.png) · [Cartes de la console](Apercus/Console-simulation.png)

Les aperçus utilisent des mesures simulées.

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

### Langue de la console et des écrans géants

Depuis la version 1.6.0, les deux pages proposent le [français](Apercus/Projection-jour-simulation.png), l’[anglais](Apercus/Projection-en.png) et l’[arabe](Apercus/Projection-ar.png). La présentation arabe se lit de droite à gauche. Le français reste la langue par défaut des installations existantes.

- **Console** — Utilisez le sélecteur **FR / EN / ع** en haut de la page. Ce choix reste dans le navigateur de l’administrateur.
- **Écrans publics** — Sur le port 8787, ouvrez **Paramètres → Apparence → Langue des écrans publics**. Choisissez la langue, saisissez la clé d’administration puis cliquez sur **Enregistrer**. Tous les écrans sur le port 8788 appliquent le choix à la prochaine actualisation des données, normalement sous trois secondes. Le réglage persiste dans `station.json`.

Après une mise à jour depuis une version antérieure, rechargez une fois les pages déjà ouvertes. Le nom du lieu reste celui que vous avez saisi. La langue ne change pas le fuseau `Europe/Paris` utilisé pour l’horloge publique et l’animation du vendredi.

## Installer Masjid Weather

Choisissez **une seule méthode par serveur Linux**. Portainer, Docker et Docker Compose utilisent la même image pour AMD64 et ARM64, `ghcr.io/idmasjid/masjid_weather:1.6.0`. Si vous avez déjà tenté une installation, commencez par le [diagnostic des conteneurs et images](#image-ou-conteneur-introuvable).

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
| Repository reference | `refs/heads/main` ou la branche `main` dans la liste |
| Compose path | `Portainer/stack-github.yml` |
| Authentication du dépôt public | Désactivée |

4. Dans **Environment variables**, ajoutez `METEO_ADMIN_KEY` avec une valeur longue, aléatoire et privée. Pour sélectionner un hub précis, ajoutez `TEMPEST_HUB_IP` avec son adresse IPv4. Laissez cette variable vide pour la détection automatique. Sans `METEO_ADMIN_KEY`, les réglages restent en lecture seule. La version par défaut est `1.6.0`.
5. Cliquez sur **Deploy the stack**. Dans **Containers**, recherchez le service `meteo`, généralement nommé `masjid-weather-meteo-1`. Dans **Images**, cherchez `masjid_weather` avec un trait de soulignement. [Vérifiez les deux pages](#verification).

Pour mettre à jour une pile Git, attendez la réussite de [GitHub Actions](https://github.com/idMasjid/Masjid_Weather/actions), puis ouvrez la pile et choisissez **Pull and redeploy** avec le téléchargement de l’image activé. Si vous avez fixé `METEO_TAG`, actualisez sa valeur avant le redéploiement. Conservez le volume monté sur `/data`.

**Autre possibilité** — Dans **Stacks → Add stack → Web editor**, collez le contenu du [fichier de pile](https://raw.githubusercontent.com/idMasjid/Masjid_Weather/main/Portainer/stack-github.yml), puis suivez les étapes 4 et 5.

Pour tester uniquement le téléchargement, ouvrez **Images → Advanced mode**, entrez `ghcr.io/idmasjid/masjid_weather:1.6.0` puis cliquez sur **Pull the image**. Cette opération ajoute uniquement l’image à l’environnement sélectionné. [Documentation sur les images](https://docs.portainer.io/user/docker/images/pull) · [Création d’une pile](https://docs.portainer.io/user/docker/stacks/add)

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

Pour arrêter et reprendre la collecte, utilisez `docker compose stop` puis `docker compose start`. Pour mettre à jour, renseignez le numéro publié dans `METEO_TAG` dans le fichier `.env`, par exemple `METEO_TAG=1.6.0`, puis exécutez `docker compose up -d` dans le même dossier. Le fichier demande le téléchargement de l’image à chaque déploiement. Conservez le dossier et le volume. Évitez `docker compose down -v`, qui supprimerait le volume de données. [Référence Compose](https://docs.docker.com/reference/cli/docker/compose/up/)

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
| Échec du téléchargement | Testez `docker pull ghcr.io/idmasjid/masjid_weather:1.6.0` sur cet hôte. Vérifiez la résolution DNS et la sortie HTTPS vers GitHub. En cas de refus d’accès, consultez le [guide du registre](Portainer/MISE-A-JOUR.md). |
| Pages accessibles, station en attente | Vérifiez le filtre IP, le VLAN, l’isolation Wi-Fi et le port UDP 50222. Un paquet `hub_status` seul ne contient pas les huit mesures. |

Pour observer le récepteur pendant deux minutes, exécutez `docker exec masjid-weather /meteo --udp` ou `docker compose exec -T meteo /meteo --udp` selon la méthode utilisée. Pour une pile Portainer, remplacez `masjid-weather` par le nom réel du conteneur dans la commande `docker exec`. L’image minimale ne contient pas de shell.

Sauvegardez le volume monté sur `/data` pour conserver les réglages, les images personnalisées et les 24 dernières heures de relevés. Sauvegardez la clé d’administration séparément.

## Comprendre l’affichage

Les deux vues actualisent les données auprès du serveur toutes les trois secondes. Elles partagent les mêmes cartes, animations et graphiques. Après 15 secondes sans nouvel échantillon de vent instantané, la carte affiche la vitesse moyenne du dernier relevé. La rafale maximale concerne le dernier intervalle de mesure. La boussole indique la provenance du vent.

Le cumul des précipitations et le nombre d’impacts couvrent les 24 dernières heures de données disponibles. Les 48 barres représentent chacune une demi-heure. Une interruption de collecte peut rendre ces cumuls incomplets. La pression affichée est locale. La tendance utilise jusqu’à trois heures de mesures. Les conditions du ciel sont estimées à partir des capteurs.

L’écran public passe en mode nuit au coucher du soleil. Dans la console, vous pouvez consulter l’historique, exporter les mesures en CSV et simuler différentes conditions météo. Les simulations restent dans la console. L’écran public indique l’attente ou la perte de signal et masque les mesures trop anciennes.

## Développement

Le serveur Rust reçoit les mesures UDP. Les deux pages sont écrites en TypeScript strict dans [frontend](frontend/). Le fichier [weather.ts](frontend/weather.ts) contient les huit cartes communes et [scenes.ts](frontend/scenes.ts) les animations. Modifiez les fichiers TypeScript sur GitHub. Les fichiers JavaScript générés dans `web/` sont exclus du dépôt. Docker et GitHub Actions les compilent avant la construction du serveur. L’image finale ne contient ni Node.js ni npm.

Pour développer localement, installez Rust et Node.js 22 avec npm. Relancez `npm run build` avant Cargo après chaque changement TypeScript. Pour vérifier les types seuls, lancez `npm run check`.

```sh
npm ci --ignore-scripts
npm run build
cargo test --locked
cargo run --release --locked
```

En local, les deux adresses utilisent `127.0.0.1` par défaut. La commande `npm run standalone` produit le fichier autonome de démonstration. Pour reconstruire l’image sur une machine disposant de Docker Buildx, utilisez `docker buildx build --platform linux/amd64 --load -t meteo-massy:1.6.0 .` ou remplacez `amd64` par `arm64`.

Le [workflow de publication](.github/workflows/image.yml) utilise la version de `Cargo.toml`, le SHA du commit et le tag `latest`. Pour une nouvelle version, actualisez `Cargo.toml`, `Cargo.lock` et le tag par défaut de la pile. Vérifiez le succès de la construction dans [Actions](https://github.com/idMasjid/Masjid_Weather/actions).

[Protocole UDP Tempest](https://weatherflow.github.io/Tempest/api/udp/v171/) · [Logo du CMM](https://mosquee-massy.fr/index.php/aboutCmm) · [Licence de Manrope](web/Manrope-LICENSE.txt)
