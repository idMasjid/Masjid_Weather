# Passer du service Alpine à une pile Git Portainer

Utilisez cette procédure uniquement pour le service OpenRC `meteo-locale` installé sur le même serveur que Docker. Tant que ce service tourne, la météo peut être visible sur les ports 8787 et 8788 sans apparaître dans Portainer. Le téléchargement de l’image peut se faire à l’avance. Le déploiement doit attendre la libération de ces deux ports et du port UDP 50222.

## 1. Identifier le service sans l’arrêter

Ouvrez une session sur **l’hôte Alpine** et passez en root avec votre méthode habituelle. Téléchargez le [script de migration](migrer-alpine.sh) dans un dossier privé, relisez-le et lancez le contrôle seul.

```sh
cd /root
wget -O migrer-alpine.sh https://raw.githubusercontent.com/idMasjid/Masjid_Weather/main/Portainer/migrer-alpine.sh
cat migrer-alpine.sh
sh migrer-alpine.sh
```

Le contrôle vérifie le processus, les trois ports, les fichiers de mesures et l’absence de pile ou de volume du même nom. En cas d’écart, laissez le service en place. Pour identifier l’existant, utilisez `netstat -lnptu`, `docker ps -a` et `docker volume ls`. Une installation Docker existante se [met à jour séparément](MISE-A-JOUR.md).

## 2. Préparer Portainer

Ouvrez le bon environnement Docker, puis **Stacks → Add stack → Git repository**. Remplissez le [formulaire de création](../README.md#portainer) sans déployer. Utilisez exactement le nom `masjid-weather`, le dépôt `https://github.com/idMasjid/Masjid_Weather.git`, la branche `refs/heads/main` et le chemin `Portainer/stack-github.yml`. Pour cette migration, laissez **GitOps updates** désactivé et utilisez la version `1.6.1`. Une fois la collecte et l’historique vérifiés, vous pourrez [activer les mises à jour automatiques](MISE-A-JOUR.md#automatique) sur cette même pile.

La configuration sauvegardée contient déjà le filtre IP du hub. Pour conserver l’accès en écriture, renseignez `METEO_ADMIN_KEY` en privé dans une session Portainer sécurisée. L’ancienne clé reste dans `/etc/conf.d/meteo-locale`. La pile fonctionne aussi en lecture seule si la variable reste vide. Gardez cette clé hors de Git et des captures d’écran.

## 3. Copier les données et basculer

Gardez le formulaire ouvert. La commande suivante télécharge les images, sauvegarde les données et la configuration dans un répertoire privé sous `/root`, puis **arrête le service natif**. Elle copie les réglages, les images et l’historique dans un nouveau volume `masjid-weather_mesures`. Seule la copie change de propriétaire. Une erreur pendant la copie déclenche une tentative de redémarrage du service natif.

```sh
sh /root/migrer-alpine.sh preparer
```

Dès que le script le demande, cliquez sur **Deploy the stack**. Les paquets émis entre l’arrêt et le démarrage du conteneur ne sont pas collectés. Dans **Containers**, contrôlez le service `meteo` et son volume monté sur `/data`. Un état `healthy` confirme la réponse du serveur web. Contrôlez séparément la réception d’un nouveau relevé complet.

```sh
wget -qO- http://127.0.0.1:8788/meteo.json
wget -qO- http://127.0.0.1:8787/api/udp
```

Vérifiez la version, les réglages et l’historique dans la console. Attendez la réception d’au moins un nouveau `obs_st`. Seulement après ces contrôles, retirez le démarrage automatique du service natif pour éviter un conflit au prochain redémarrage.

```sh
rc-update del meteo-locale default
```

## Retour arrière

Si la pile échoue, arrêtez-la dans Portainer et vérifiez que les trois ports sont libres. Conservez le volume. Les fichiers d’origine se trouvent toujours dans `/var/lib/meteo-locale`. Pour réactiver le service d’origine, exécutez les commandes suivantes.

```sh
rc-update add meteo-locale default
rc-service meteo-locale start
wget -qO- http://127.0.0.1:8787/api/udp
```

Les nouvelles données du conteneur restent dans le volume Docker. Elles ne sont pas recopiées automatiquement dans le service d’origine. Pour les mises à jour suivantes, gardez la pile et son volume. Après le succès de GitHub Actions, utilisez **Pull and redeploy** avec le téléchargement de l’image activé.
