# xTool

Überwachen Sie Ihren xTool-Laser-Gravierer in Gladys, ausschließlich über Ihr Heimnetzwerk (keine Cloud, kein Konto).

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **xTool** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und füllen Sie aus:

- **Adresse des Graviergeräts**: IP-Adresse oder Hostname (siehe Router oder xTool-App). Weisen Sie ihm im Router eine feste Adresse zu.
- **Modellfamilie**: _D-Serie_ (D1, D1 Pro) oder _Neuere Modelle_ (M1, F1, P2, S1). Sie wählt den gelesenen lokalen Port (8080 oder 8087).
- **Aktualisierungsintervall**: wie oft der Status gelesen wird (10 s bis 1 h, standardmäßig 30 s).

Mit **Verbindung testen** prüfen Sie, ob der Gravierer antwortet. Er muss eingeschaltet und im selben Netzwerk wie Gladys sein.

## Verwendung

Fügen Sie das Gerät **xTool laser engraver** im Tab „Erkennung“ hinzu. Es hat drei Merkmale: _Connected_, _Job in progress_ und _Status_ (Text).

## Szenen und Dashboards

- **Auslöser**: _Auftrag gestartet_, _Auftrag beendet_, _Maschinenfehler_ und _Gravierer offline_. Jeder liefert die Variable `status`.
- **Aktion**: _Status des Graviergeräts lesen_ gibt `status`, `working` und `online` an die folgenden Aktionen der Szene zurück. Sie löst keinen Auslöser aus.
- **Widget**: _Lasergravierer_ zeigt Status und Adresse mit einer Schaltfläche zum Aktualisieren.

## Grenzen

Die lokale Statusantwort der xTool-Gravierer ist nicht offiziell dokumentiert: Die Integration liest sie tolerant und zeigt _Unbekannt_ für einen nicht erkannten Wert. Bitte melden Sie Ihr Modell und Ihre Beobachtung in einem Issue.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-xtool/issues).
