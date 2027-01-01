# Masjid Weather

Tableau météo local pour station Tempest et écrans d’affichage dynamique. Le serveur Rust reçoit directement les observations du hub sur UDP 50222. Une fois l’image installée, la collecte et l’affichage fonctionnent sans connexion à un service météo externe.

![Projection de jour avec relevés simulés](Apercus/Projection-jour-simulation.png)

[Aperçu nocturne](Apercus/Projection-nuit-simulation.png) · [Vue mobile](Apercus/Mobile-simulation.png) · [Cartes de la console](Apercus/Console-simulation.png). Tous les aperçus utilisent des mesures simulées.

| Usage | Adresse sur le réseau local |
| --- | --- |
| Écran public en lecture seule | `http://IP_DU_SERVEUR:8788/` |
| Console et historique | `http://IP_DU_SERVEUR:8787/` |
| État de la réception UDP | `http://IP_DU_SERVEUR:8787/api/udp` |
| Version et mesures publiques | `http://IP_DU_SERVEUR:8788/meteo.json` |

## Déploiement dans Portainer

**Pour mettre à jour une pile existante, suivez le [guide de mise à jour](Portainer/MISE-A-JOUR.md).** Conservez le nom de la pile, ses variables et le volume `mesures`.

Pour une première installation, placez l’hôte Docker Linux sur le réseau de diffusion du hub. Dans Portainer, créez une pile Docker Standalone avec [stack-github.yml](Portainer/stack-github.yml). L’image `ghcr.io/idmasjid/masjid_weather:1.4.0` prend en charge AMD64 et ARM64. Si le paquet est privé, ajoutez le registre GitHub dans Portainer selon le guide ci-dessus.

- Renseignez `METEO_ADMIN_KEY` dans les variables de Portainer pour autoriser les modifications. Sans clé, la configuration reste en lecture seule. La consultation de la console est libre sur le réseau autorisé. Limitez le port 8787 à un réseau privé de confiance.
- Utilisez `TEMPEST_HUB_IP` pour filtrer l’émetteur au premier démarrage ou laissez cette variable vide pour le détecter. Sur un volume existant, changez l’adresse dans **Paramètres → Connexion**.
- Conservez le réseau hôte et ouvrez la page publique sur le port 8788 en plein écran. Utilisez un navigateur récent. Aucune commande d’administration ne figure sur cette page.
- Pour sauvegarder les réglages, les images et les observations, sauvegardez le volume `mesures` monté sur `/data`. Conservez séparément les paramètres privés de la pile.

## Comprendre l’affichage

Les deux vues interrogent la station toutes les trois secondes. Elles partagent les mêmes cartes, animations et graphiques. Le vent rapide laisse place à la moyenne du relevé après 15 secondes sans nouvel échantillon. La rafale maximale concerne le dernier intervalle de mesure. La boussole indique la provenance du vent.

Le cumul des précipitations et le nombre d’impacts couvrent les 24 dernières heures de données disponibles. Les 48 barres représentent chacune une demi-heure. Une interruption de collecte peut rendre ces cumuls incomplets. La pression affichée est locale. La tendance utilise jusqu’à trois heures de mesures. Les conditions du ciel sont estimées à partir des capteurs.

L’écran public passe en mode nuit au coucher du soleil. La console permet de personnaliser le lieu, le logo, les 19 décors et l’animation du vendredi. Les simulations restent dans la console. L’écran public indique l’attente ou la perte de signal et masque les mesures trop anciennes.

## Développement

```sh
cargo test --locked
cargo run --release --locked
```

En local, les deux adresses utilisent `127.0.0.1` par défaut. La commande `node src/page.cjs` produit le fichier autonome de démonstration. Pour reconstruire l’image sur une machine disposant de Docker Buildx, utilisez `docker buildx build --platform linux/amd64 --load -t meteo-massy:1.4.0 .` ou remplacez `amd64` par `arm64`.

Le [workflow de publication](.github/workflows/image.yml) utilise la version de Cargo.toml, le SHA du commit et le tag `latest`. Pour une nouvelle version, actualisez Cargo.toml, Cargo.lock et le tag par défaut de la pile. Vérifiez le succès de la construction dans [Actions](https://github.com/idMasjid/Masjid_Weather/actions).

[Protocole UDP Tempest](https://weatherflow.github.io/Tempest/api/udp/v171/) · [Logo du CMM](https://mosquee-massy.fr/index.php/aboutCmm) · [Licence de Manrope](web/Manrope-LICENSE.txt)
