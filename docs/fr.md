# xTool

Suivez votre graveur laser xTool depuis Gladys, uniquement via votre réseau local (ni cloud, ni compte).

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **xTool** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Adresse du graveur** : adresse IP ou nom d'hôte du graveur (voir votre box ou l'application xTool). Donnez-lui une adresse fixe dans votre box.
- **Famille de modèle** : _Série D_ (D1, D1 Pro) ou _Modèles récents_ (M1, F1, P2, S1). Elle choisit le port local lu (8080 ou 8087).
- **Intervalle de rafraîchissement** : fréquence de lecture de l'état (de 10 s à 1 h, 30 s par défaut).

Le bouton **Tester la connexion** vérifie que le graveur répond. Il doit être allumé et sur le même réseau que Gladys.

## Utilisation

Ajoutez l'appareil **xTool laser engraver** depuis l'onglet de découverte. Il a trois caractéristiques : _Connected_, _Job in progress_ et _Status_ (texte).

## Scènes et tableaux de bord

- **Déclencheurs** : _Travail démarré_, _Travail terminé_, _Erreur de la machine_ et _Graveur hors ligne_. Chacun fournit la variable `status`.
- **Action** : _Lire l'état du graveur_ renvoie `status`, `working` et `online` aux actions suivantes de la scène. Elle ne déclenche aucun événement.
- **Widget** : _Graveur laser_ affiche l'état et l'adresse, avec un bouton d'actualisation.

## Limites

La réponse locale d'état des graveurs xTool n'est pas documentée officiellement : l'intégration la lit de façon tolérante et affiche _inconnu_ pour une valeur non reconnue. Signalez votre modèle et ce que vous observez dans une issue.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-xtool/issues).
