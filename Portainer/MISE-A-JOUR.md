# Mise à jour de Masjid Weather avec Portainer

La pile Docker Standalone conserve le service `meteo`, le réseau hôte et le volume `mesures:/data`. Les mesures arrivent par UDP 50222. GitHub sert à distribuer les nouvelles versions. La station fonctionne ensuite sur le réseau local.

## Passer de la version importée au registre GitHub

1. Dans **Stacks**, ouvrez la pile météo existante. Notez son nom, la référence actuelle de l’image et le volume monté sur `/data`. Sauvegardez ce volume. Conservez les variables de la pile, dont `METEO_ADMIN_KEY` et le filtre `TEMPEST_HUB_IP` si vous l’utilisez.
2. Attendez la coche verte dans [Actions](https://github.com/idMasjid/Masjid_Weather/actions/workflows/image.yml). La construction produit une seule référence pour les serveurs Intel, AMD et ARM 64 bits.
3. Vérifiez la visibilité du [paquet GitHub](https://github.com/users/idMasjid/packages/container/package/masjid_weather). Si l’image est privée, créez un jeton GitHub personnel **classic** avec le seul droit `read:packages` sur un compte pouvant lire le paquet. Dans Portainer, ouvrez **Registries → Add registry → Custom registry**, nommez le registre **GitHub**, indiquez `ghcr.io`, activez **Authentication** et saisissez le compte et son jeton comme mot de passe. Autorisez ce registre sur l’environnement Docker concerné. Gardez le jeton dans le registre Portainer, hors du fichier de pile. Une image publique se télécharge sans identifiant.
4. Dans **Stacks → votre pile → Editor**, modifiez uniquement les deux lignes suivantes sous `services.meteo`. Si la ligne `pull_policy` était absente, ajoutez-la. Le [fichier complet](stack-github.yml) donne un exemple pour une nouvelle installation ou une pile qui utilise les noms d’origine.

```yaml
    image: ghcr.io/idmasjid/masjid_weather:1.5.0
    pull_policy: always
```

5. Cliquez sur **Update the stack** et confirmez le téléchargement de l’image. Pour une pile gérée par Git, modifiez sa source puis utilisez **Pull and redeploy** avec **Re-pull image and redeploy**. Le remplacement du conteneur interrompt brièvement la collecte. Ne supprimez ni le volume ni la pile.
6. Rechargez une fois les pages déjà ouvertes, y compris le lecteur d’affichage dynamique. Ouvrez `http://IP_DU_SERVEUR:8788/meteo.json` et vérifiez que le champ `version` vaut `1.5.0`. La console reste accessible sur `http://IP_DU_SERVEUR:8787/`. Vérifiez les paramètres, les images et le dernier relevé dans **Station**. Réservez ce port au réseau d’administration.
7. Si la mise à jour est à annuler, remettez l’ancienne image et son ancienne politique de téléchargement, puis redéployez la même pile. Pour une image locale, par exemple `meteo-massy:1.3.0`, utilisez `pull_policy: never`.

## Versions suivantes

L’envoi de code par **idMasjid** sur `main` lance les tests et la publication sur GitHub Container Registry. La publication manuelle depuis **Actions → Masjid Weather → Run workflow** est aussi prévue pour ce compte sur `main`. Les autres utilisateurs ne déclenchent pas la publication dans ce workflow. L’image est produite par GitHub Actions avec le jeton temporaire du dépôt.

Pour choisir quand installer une version, utilisez son numéro ou la référence exacte affichée à la fin de la construction. Avec le modèle complet, modifiez la variable `METEO_TAG` puis redéployez. La valeur `latest` permet de reprendre la dernière image à chaque redéploiement. La publication sur GitHub seule ne redémarre pas les écrans. Pour une mise à jour en ligne de commande, utilisez le même projet Compose, le même fichier, les mêmes variables et une session Docker authentifiée si nécessaire.

```sh
docker compose -p NOM_DE_LA_PILE -f stack-github.yml pull meteo
docker compose -p NOM_DE_LA_PILE -f stack-github.yml up -d meteo
```

Sur Alpine avec le service natif OpenRC, suivez la [procédure de migration vers une pile Git](ALPINE.md). Une installation native et une pile Docker sur le même hôte se disputeraient les trois ports.

[Registre GitHub](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry) · [Registre personnalisé dans Portainer](https://docs.portainer.io/admin/registries/add/custom) · [Mise à jour des piles](https://docs.portainer.io/user/docker/stacks/edit)
