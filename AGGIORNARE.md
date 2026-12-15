# Aggiornare la versione italiana

Questo fork (`lamerhouse/YuE2-Studio`) segue l'originale `timoncool/YuE2-Studio` e aggiunge l'italiano.
L'avviso «nuova versione» dell'app legge le Release di **questo fork**, non dell'originale: il pulsante
Aggiorna installa sempre la versione italiana.

## Dove stanno i dati

Lo studio è installato in `E:\YuE2 Studio`. Brani, libreria, modelli e impostazioni stanno in
`E:\YuE2 Studio\data`; le preferenze dell'interfaccia (lingua compresa) in `E:\YuE2 Studio\webview-data`.
Un aggiornamento sostituisce solo il programma: queste cartelle restano come sono.
Nella disinstallazione NON spuntare «elimina i dati dell'applicazione», altrimenti `data` viene cancellata.

## Quando esce una nuova versione dell'originale

1. Unire l'originale mantenendo l'italiano:

   ```bash
   git fetch upstream --tags
   git merge --no-ff --no-commit v<versione>
   ```

   I conflitti, se ci sono, riguardano quasi sempre righe `it:`: tenere il testo inglese nuovo e rimettere la riga italiana.

2. Vedere cosa manca in italiano e cosa è cambiato in inglese:

   ```bash
   node scripts/italiano-audit.mjs --since HEAD --json tmp/it-audit.json
   ```

   Riporta: chiavi nuove senza traduzione in `app/i18n/it.ts`, mappe per lingua senza `it`, mappe con `it`
   incompleto, e frasi già tradotte il cui inglese è cambiato. Tradurre finché dice `0 mancanze`.

3. Controlli: `cd app && node ../scripts/changelog.mjs && ./node_modules/.bin/tsc --noEmit -p tsconfig.json && ./node_modules/.bin/vitest run`.

4. Motore: scaricare il portable originale della stessa versione
   (`https://github.com/timoncool/YuE2-Studio/releases/download/v<versione>/`), verificarne lo SHA256, e copiare
   `resources/yue2-cpp`, `resources/vst-host` e `resources/analysis-tools/*` in
   `desktop/src-tauri/resources/` (`analysis-tools` va in `analysis-tools-win32`). I commit in
   `runtime.json` devono coincidere con `engines/yue2-cpp-source.json` e `engines/music-train-source.json`.

5. Compilare installer firmato e `latest.json` (serve la chiave in `%USERPROFILE%\.tauri\yue2-studio.key`, con
   `.pub` e `.password`):

   ```powershell
   $env:CMAKE = 'C:\Program Files (x86)\Microsoft Visual Studio\18\BuildTools\Common7\IDE\CommonExtensions\Microsoft\CMake\CMake\bin\cmake.exe'
   .\scripts\build-release.ps1 -ReleaseTag v<versione>-ita
   ```

   L'output è in `release\<versione>\`.

6. Commit, `git push origin main`, poi creare sul fork la Release `v<versione>-ita` (non pre-release) e caricare
   `YuE2.Studio_<versione>_x64-setup.exe`, il suo `.sig` e `latest.json`. Da quel momento l'app installata
   propone l'aggiornamento.

## La chiave di firma

`%USERPROFILE%\.tauri\yue2-studio.key` (+ `.pub`, `.password`) firma gli aggiornamenti. Tenerne una copia di
sicurezza fuori da questo PC: senza, gli aggiornamenti automatici non sono più accettati dall'app installata e
bisogna reinstallare a mano con una chiave nuova.
