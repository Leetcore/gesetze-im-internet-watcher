# Rechtsblick

Eine kleine Electron-App, mit der die amtliche Volltextsuche von [gesetze-im-internet.de](https://www.gesetze-im-internet.de/volltextsuche.html) durchsucht werden kann. Einzelne Artikel lassen sich lokal auf eine Watchlist setzen. Beim erneuten Öffnen wird die aktuelle Fassung geladen und mit dem gespeicherten Stand verglichen.

## Starten

```bash
npm install
npm start
```

## Windows-Build auf GitHub

Der Workflow [build-windows.yml](./.github/workflows/build-windows.yml) baut bei Pushes auf `main`/`master`, bei Versionstags (`v*`) oder manuell über **Actions → Windows App bauen → Run workflow**.

Bei einem Versionstag wie `v1.0.0` wird zusätzlich automatisch ein GitHub Release erstellt und mit beiden Windows-EXE-Dateien veröffentlicht. Ein Push auf `main` erstellt weiterhin nur ein Build-Artifact.

Das Ergebnis steht anschließend als Artifact `rechtsblick-windows` bereit und enthält:

- eine installierbare Windows-App (`Rechtsblick-...-Setup.exe`)
- eine portable Windows-App (`Rechtsblick-...-Portable.exe`)

Die Watchlist wird im lokalen Browser-Speicher der App abgelegt. Der gespeicherte Artikeltext bleibt dadurch auf dem Gerät erhalten; für die Suche und den Abgleich wird eine Internetverbindung zur amtlichen Website benötigt.

Suchergebnisse werden innerhalb der App geöffnet, auch wenn die Website sie als neues Fenster markieren sollte.

