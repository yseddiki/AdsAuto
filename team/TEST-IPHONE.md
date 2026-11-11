# Test de l'app chauffeur sur iPhone

Tout se passe sur ton PC (base locale, mode démo), et l'iPhone ouvre l'app par un lien HTTPS gratuit. Rien n'est en ligne, rien ne coûte.

## Une seule fois : installer le tunnel

Dans un terminal :

```
winget install --id Cloudflare.cloudflared
```

Accepte la fenêtre Windows qui demande l'autorisation, puis **ferme et rouvre** le terminal.

## 1. Lancer l'app sur le PC (terminal n° 1)

```
cd C:\youssef\AdsAuto-lancement
npm run dev -- -p 3300
```

Attends « Ready ». Laisse ce terminal ouvert.

## 2. Ouvrir le tunnel (terminal n° 2)

```
cd C:\youssef\AdsAuto-lancement
npm run tunnel
```

Il affiche une adresse du type `https://xxxx-xxxx.trycloudflare.com`. C'est ton lien du jour (il change à chaque lancement).

## 3. Sur l'iPhone, dans Safari

1. Ouvre `https://xxxx-xxxx.trycloudflare.com/connexion`.
2. Appuie sur **« Entrer comme Ads Auto (admin, démo) »**.
3. Va dans **Campagnes** → **« Créer mon véhicule de test »**.
4. Juste en dessous → **« Créer la campagne de test »** (objectif 5 km par défaut : tu le verras passer au vert vite).
5. Ouvre `https://xxxx-xxxx.trycloudflare.com/conduite`.
6. Installe l'app : bouton **Partager** → **« Sur l'écran d'accueil »**. Ouvre-la ensuite depuis l'icône Ads Auto.
7. Autorise la localisation quand l'iPhone la demande (« Lors de l'utilisation de l'app »).

## 4. Rouler

- Téléphone sur support, **app ouverte, écran allumé**.
- **Démarrer** → roule → **Arrêt** pendant une pause → **Reprendre** → **Terminer**.
- À regarder : les km, le temps de conduite, l'objectif du jour, la carte (« Voir la carte »), le récapitulatif de fin, « Mes trajets ».
- Teste aussi exprès : quitter l'app 2 minutes en roulant, puis revenir. Un message « suivi interrompu » doit apparaître, avec des km **estimés** à part.

## 5. Voir ce que verrait la marque

Depuis le PC (`http://localhost:3300`) ou l'iPhone : **Campagnes** → ta campagne de test → **« Voir comme la marque »**. Tu dois y voir ton tracé, tes km mesurés et l'objectif.

## 6. Les e-mails

Tant que le domaine adsauto.be n'est pas validé chez SendGrid (3 CNAME chez Infomaniak), les e-mails ne partent pas : ils s'affichent dans le **terminal n° 1** (lignes `[email:dry-run]`, par ex. « [Test] Objectif atteint : Rouler 5 km »).

## À la fin

`Ctrl + C` dans les deux terminaux. Pour repartir de zéro un autre jour : supprime le dossier `C:\youssef\AdsAuto-lancement\.data`.

## Ce qu'il faut me rapporter

- Le GPS a-t-il suivi correctement ? Combien de km l'app affiche-t-elle, et combien en vrai (compteur ou Google Maps) ?
- L'écran est-il resté allumé ? Ce qui s'est passé quand tu as quitté l'app.
- Ce qui n'est pas clair, trop petit ou en trop à l'écran.
- Des captures d'écran si quelque chose cloche.
