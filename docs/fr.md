Thermostats EPH Controls Ember : température, consigne, mode et boost.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **EPH Controls Ember** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Saisissez l'**e-mail** et le **mot de passe** de votre compte de l'application mobile EPH Ember, puis enregistrez. Le bouton **Tester la connexion Ember** vérifie ces informations. L'intervalle de rafraîchissement est de 2 minutes par défaut (1 minute minimum).

Les thermostats sont joints via le cloud Ember (Topband) : EPH ne propose pas d'API locale, l'intégration a donc besoin d'Internet. Seule la première maison du compte est lue.

## Utilisation

Ouvrez l'onglet **Découverte** : chaque zone Ember est un thermostat avec sa température, sa consigne (réglable, de 5 à 32 °C), son mode (0 programme, 1 journée, 2 marche, 3 arrêt) et l'état de la chaudière.

### Scènes et tableaux de bord

- Déclencheurs : **Consigne atteinte** (une zone vient d'atteindre sa consigne) et **Mode modifié**.
- Actions de scène : **Forcer le chauffage d'une zone** (1 à 3 heures, température facultative), **Annuler le boost d'une zone**, **Rafraîchir les zones**.
- Widget **Zones Ember** : température, mode et chaudière de chaque zone, avec un bouton de rafraîchissement.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-eph-controls-ember/issues).
