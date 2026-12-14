# Avvio di YuE2 Studio

## Opzione 1 — Installer (consigliata)

1. Esegui:
   `desktop\src-tauri\target\release\bundle\nsis\YuE2 Studio_5.5.0_x64-setup.exe`
2. Segui l'installazione.
3. Avvia **YuE2 Studio** dal menu Start o dal collegamento sul desktop.

## Opzione 2 — Eseguibile senza installare

Avvia direttamente:

`desktop\src-tauri\target\release\YuE2-Studio.exe`

La cartella `resources\` (con `yue2-cpp\` e `vst-host\`) deve restare accanto all'exe: contiene il motore musicale. Se la sposti o la elimini compare l'errore «Il motore manca dalla cartella dello studio».

## Primo avvio

- Al primo avvio lo studio scarica i modelli; servono spazio su disco e connessione.
- Il caricamento dei modelli in memoria può richiedere da alcuni secondi a un paio di minuti (circa 16 GB di memoria video).

## Ricostruire exe e installer

Da una shell nella cartella del progetto:

```bash
cd desktop/src-tauri
pub=$(jq -r .plugins.updater.pubkey tauri.conf.json); ver=$(jq -r .version tauri.conf.json)
sed -e "s|__TAURI_UPDATER_PUBKEY__|$pub|" -e "s|__RELEASE_VERSION__|$ver|" tauri.release.conf.template.json \
  | jq '.bundle.createUpdaterArtifacts=false' > tauri.release.conf.json
cd ..
npm install
export CMAKE="C:\Program Files (x86)\Microsoft Visual Studio\18\BuildTools\Common7\IDE\CommonExtensions\Microsoft\CMake\CMake\bin\cmake.exe"
npm exec tauri build -- --config src-tauri/tauri.release.conf.json --bundles nsis
rm src-tauri/tauri.release.conf.json
```

Prima della build, il motore deve trovarsi in `desktop\src-tauri\resources\yue2-cpp` e `resources\vst-host`. È già lì e git lo ignora. Se manca, va preparato con `scripts\build-yue-runtime.ps1`, oppure preso dal portable ufficiale della stessa versione.
