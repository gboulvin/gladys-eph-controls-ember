EPH-Controls-Ember-Thermostate: Temperatur, Sollwert, Modus und Boost.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **EPH Controls Ember** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Geben Sie **E-Mail** und **Passwort** Ihres Kontos der EPH-Ember-App ein und speichern Sie. Mit **Ember-Verbindung testen** prüfen Sie die Angaben. Das Aktualisierungsintervall beträgt standardmäßig 2 Minuten (mindestens 1 Minute).

Die Thermostate werden über die Ember-Cloud (Topband) erreicht: EPH bietet keine lokale API, daher braucht die Integration Internet. Nur das erste Zuhause des Kontos wird gelesen.

## Verwendung

Öffnen Sie den Reiter **Erkennung**: Jede Ember-Zone ist ein Thermostat mit Temperatur, Sollwert (einstellbar, 5 bis 32 °C), Modus (0 Zeitplan, 1 ganztägig, 2 ein, 3 aus) und Kesselstatus.

### Szenen und Dashboards

- Auslöser: **Sollwert erreicht** (eine Zone hat ihren Sollwert gerade erreicht) und **Modus geändert**.
- Szenenaktionen: **Zone verstärkt heizen** (1 bis 3 Stunden, optionale Temperatur), **Boost einer Zone beenden**, **Zonen aktualisieren**.
- Widget **Ember-Zonen**: Temperatur, Modus und Kesselstatus jeder Zone, mit Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-eph-controls-ember/issues).
