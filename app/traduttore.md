# traduttore.md — YuE2 Studio: sistema di lingua completo EN ↔ IT

> Documento di pianificazione e tracciamento di TUTTE le variazioni previste.
> Regola d'oro: **nessuna modifica a funzionalità esistenti** — solo aggiunte
> (nuova lingua `it`, nuova icona switcher) e dati di traduzione.

---

## 0. Missione

1. Icona in alto (menu/sidebar, lato destro) per cambiare la lingua di **tutto**
   il software da inglese a italiano e viceversa, in un click.
2. Copertura totale: ogni stringa visibile dell'UI disponibile in IT ed EN.
3. Zero regressioni: build, test e funzionalità esistenti intatti.

## 1. Analisi architettura (verificata il 2026-12-14, sola lettura)

### Stack
- Guscio Tauri 2 (Rust) + frontend React 19 / TypeScript / Vite (`app/`).
- **Nessun menu nativo Tauri con testo**: il menu Rust (`desktop/src-tauri/src/lib.rs:1280-1341`)
  contiene solo i comandi di finestra (Chiudi/Minimizza/Massimizza/Schermo intero).
  → Tutta la UI è React: l'i18n è esclusivamente lato frontend. **Rust/Cargo NON si toccano.**

### Infrastruttura i18n esistente (riutilizzata, non riscritta)
- `app/context/I18nContext.tsx` — provider `I18nProvider` + hook `useI18n()`:
  - `Language = 'en' | 'zh' | 'ja' | 'ko' | 'pt' | 'hu' | 'de'` (+ legacy `'ru'`).
  - Persistenza in `localStorage['yue2studio.lang']`; rilevamento `navigator.language`.
  - `t('chiave', {param})`: mappa piatta + plurale `_one`/`_other` via `Intl.PluralRules`.
  - `tModule(nomeModulo)`: mappa modulo annidata `{modulo: {chiave: stringa}}`.
- `app/i18n/translations.ts` — composition root: `enAll` (3286 chiavi) da 13 module-map
  (`ace, adapters, processing, training, hub, score, midiEditor, notices, shell,
  exportDialog, stemMixer, modelStorage, yue2`); each language = `{...enAll, ...XX}`.
- Selettore lingua esistente: **solo** in `SettingsModal.tsx:253-266` (select nativo).
  **Non esiste** un'icona switcher in alto: è il gap da colmare.

### Le 3 forme di memorizzazione delle traduzioni (critico)
| Forma | Esempi | Enforcement tsc | Azione |
|---|---|---|---|
| **A. Module-map** `{en,ru,zh,ja,ko,hu}` (compongono `enAll`) | `i18n/en.ts`, `ace.ts`, `hub.ts`, `shell.ts`… | n/a | **NESSUNA**: l'italiano arriva da `it.ts` piatto fuso in `translations.it` |
| **B. `Record<Language, T>`** (49 file) | `failures.ts`, `dj.ts`, `enginePage.ts`, `SettingsModal.tsx`… | **SÌ** (chiavi obbligatorie) | aggiungere voce `it:` per file |
| **C. Mappe semplici** indicizzate `[language]` senza `Record<Language>` | `errorNote.ts`, `musicSource.ts`, `gpuText`, `vevo2SingingStrings`… | **NO** (`strict:false` + union ristretta) | aggiungere voce `it:` **a mano** (audit a runtime, §8) |

### Inventario accessi dinamici (verificato)
- 326 accessi `[language]`/`[lang]` in tutto il codice → ~70 oggetti distinti indicizzati,
  tutti classificati nelle forme A/B/C qui sotto (§4).
- `BY_LANGUAGE` interni a `engineErrors.ts`, `generationHints.ts`, `songErrors.ts`:
  letterali `Record<Language,…>` → forma B.

### Baseline verifiche (stato attuale, misurata)
- `npx tsc --noEmit`: **1 errore preesistente** (`changelog.json` non generato) →
  rigenerato con `node ../scripts/changelog.mjs` → baseline **0 errori**.
- `npx vitest run`: **1371 test passati**; 2 file fallivano per `changelog.json`/dati
  generati mancanti → risolto rigenerando. Baseline: **tutto verde**.

### Bug preesistenti rilevati (REPORT, NON fixing — fuori scope, non toccati)
1. `i18n/processing.ts:389` — `processingUnitStrings` ha union `'en'|'ru'|'zh'|'ja'|'ko'|'pt'|'hu'`
   **senza `'de'`**: accesso `processingUnitStrings['de']` → `undefined` → crash in tedesco.
2. `i18n/errorNote.ts` — `errorNoteStrings` **senza `'de'`** e diversi accessi diretti
   (es. `EnginesAndUpdates.tsx:566`, `LibraryTrash.tsx:76`, `ToolDevice.tsx:155`) senza
   fallback `?? .en` → crash in tedesco. (`kit/ErrorNote.tsx:43` e `kit/ReasonDetails.tsx:7`
   invece hanno fallback EN.)
   → Per l'italiano questi gap **non** si propagano: a `errorNoteStrings` e
   `processingUnitStrings` verrà aggiunta la chiave `it` (la union verrà estesa con `'it'`).
   I gap `'de'` restano documentati qui e **non** vengono modificati.

## 2. Decisioni di progetto

1. **`'it'` entra nell'unione `Language`** → il type-checker forza automaticamente
   tutte le `Record<Language>` (forma B). Le mappe semplici (forma C) sono coperte
   dall'audit (§8) perché `strict:false` non le forzerebbe.
2. **`i18n/it.ts` nuovo, mappa piatta da 3286 chiavi** (stesso mechanism di `hu`/`de`):
   `translations.it = { ...enAll, ...it }`. Se una chiave mancasse, fallback automatico EN.
3. **Switcher: nuovo componente `app/components/LanguageToggle.tsx`** — icona
   `Globe` (lucide-react, già dipendenza) con dropdown delle lingue e spunta sulla
   lingua attiva. Montato nella **barra superiore della Sidebar**
   (`components/Sidebar.tsx`, area logo, allineato a destra con `ml-auto`): è il menu
   globale dell'app, sempre visibile in ogni vista, in alto e sul lato destro della
   colonna di navigazione. Nessun sovrapposizione con i controlli finestra nativi
   (la titlebar è nativa Tauri) né con `RightSidebar`.
4. **Nessuna modifica a**: Rust/Cargo, menu Tauri, engine, servizi (se non per le
   mappe di traduzione forma C), testi/JSX esistenti, `SettingsModal` (il selettore
   lingua esistente continua a funzionare: stessa `setLanguage`).
5. **Stile di traduzione** (coerenza con `pt`/`hu`/`de` esistenti):
   - italiano informale/imperativo da software moderno: «Crea», «Impostazioni», «Salva»;
   - nomi di prodotti/modelli **non** tradotti: ACE-Step, YUE2, YUE, ACE, LoKr/LoRA,
     ONNX, RVC, SoulX, Vevo2, HeartMuLa, Magenta, MiDasheng, Winamp, Ableton, MIDI,
     vMix, Tauri, GPU/CPU/VRAM, ffmpeg…;
   - placeholder `{count}`, `{title}`, `{reason}`, `{name}`, `{action}`… preservati **esattamente**;
   - terminologia fissa (glossario §5).

## 3. To-do list completa

### Fase 0 — Analisi (sola lettura) ✅
- [x] Mappatura struttura progetto (Tauri 2 + React, nessun menu nativo con testo)
- [x] Inventario i18n esistente: 8 lingue, 3286 chiavi, 3 forme di memorizzazione
- [x] Inventario accessi dinamici `[language]`/`[lang]` (326 accessi, ~70 oggetti)
- [x] Baseline: `tsc --noEmit` 0 errori (dopo rigenerazione `changelog.json`),
      `vitest run` 1371 test verdi
- [x] Gap preesistenti `'de'` documentati (non fissati)

### Fase 1 — Pianificazione ✅
- [x] Creazione `app/traduttore.md` (questo documento)

### Fase 2 — Cuore del sistema (traduttore principale)
- [ ] **NUOVO** `app/i18n/it.ts`: mappa piatta 3286 chiavi → italiano
      (generata in 4 slice parallele + merge + validazione automatica)
- [ ] `app/i18n/translations.ts`:
      - `export type Language = ... | 'it'`
      - `LANGUAGE_NAMES`: aggiungere `it: 'Italiano'`
      - `translations`: aggiungere `it: { ...enAll, ...it }` + import
- [ ] `app/context/I18nContext.tsx`: rilevamento `navigator.language` → riconoscere `'it'`
- [ ] `app/i18n/processing.ts`: `processingUnitStrings` unione `| 'it'` + voce `it`
- [ ] `app/i18n/errorNote.ts`: aggiungere voce `it` (7 chiavi)

### Fase 3 — Icona switcher in alto (menu/sidebar, lato destro)
- [ ] **NUOVO** `app/components/LanguageToggle.tsx`: icona `Globe` + dropdown lingue
      (nome lingua + spunta su lingua attiva), stile coerente con la sidebar
      (zinc/900, dark-mode ready), click-outside, `aria-label`, `title` localizzato
- [ ] `app/components/Sidebar.tsx`: montare `<LanguageToggle />` nella barra header
      (riga logo, `ml-auto`) — unico punto di montaggio, tutte le viste la vedono

### Fase 4 — File `Record<Language>` (forma B, 49 file) — voce `it:` per file
Vedi elenco completo in §4.2. Raggruppamento per agenti delegati: A (pesanti),
B (medi), C (piccoli). Ogni agente: aggiunge SOLO la voce `it`, mai toccare altro.

### Fase 5 — Mappe semplici e locali (forma C) — voce `it:` a mano + audit
- [ ] Mappe `i18n/` non-Record: `engineParity`, `midiImportOptions`, `minimaxCaption`,
      `musicPair`, `musicSource`, `rvcApply`, `rvcQuick`, `rvcVoices`, `signedUpdates`,
      `yueSampling`, `songWriting` (parti plain), `training` (trainingPanelStrings)
- [ ] Mappe locali in componenti/servizi (41 file): `gpuText` (EngineSettings),
      `vevo2SingingStrings` (Vevo2SingingFields), `lyricsConflictText` (KaraokeAction),
      `labels`/`strings` locali vari, `BY_LANGUAGE` già coperti da fase B, ecc.
- [ ] Audit runtime: script che verifica CHE OGNI mappa-lingua abbia `it` (§8)

### Fase 6 — Test
- [ ] **NUOVO** `app/i18n/it.test.ts`: parità chiavi con `en` (0 mancanti/0 extra),
      0 stringhe vuote, placeholder `{x}` preservati, nessun cinese/giapponese/coreano
      residuo, plurali `songCount_one/other` in italiano corretti
- [ ] **NUOVO** test componente `LanguageToggle`: render + click → lingua cambia →
      testo UI cambia (EN→IT→EN)
- [ ] Test esistenti invariati e verdi (`translations.test.ts`, `AppShell.test.tsx`, …)

### Fase 7 — Verifica finale
- [ ] `npx tsc --noEmit` → 0 errori
- [ ] `npx vitest run` → suite intera verde (baseline 1371 + nuovi)
- [ ] Audit mappe (forma C) → 0 mappe senza `it`
- [ ] Smoke UI: dev server + browser → icona visibile in alto, switch EN↔IT globale
- [ ] Cleanup file temporanei (`app/tmp/*`, script dump)

## 4. Inventario ESATTO delle variazioni

### 4.1 File cuore (7: 5 modificati + 2 nuovi)
| File | Variazione |
|---|---|
| `app/i18n/it.ts` | **NUOVO** — 3286 chiavi piatte in italiano |
| `app/i18n/translations.ts` | tipo `Language` += `'it'`; `LANGUAGE_NAMES` += `it`; `translations` += `it` |
| `app/context/I18nContext.tsx` | detection `navigator.language`: accetta `'it'` |
| `app/i18n/processing.ts` | `processingUnitStrings`: unione += `'it'`, voce `it: { perMillion: … }` |
| `app/i18n/errorNote.ts` | voce `it` (whatToDo, copy, copied, diagnostics, close, details, hideDetails, retry) |
| `app/components/LanguageToggle.tsx` | **NUOVO** — icona Globe + dropdown |
| `app/components/Sidebar.tsx` | +1 import, +1 mount `<LanguageToggle />` nell'header |

### 4.2 File `Record<Language>` (forma B — 43 i18n + 6 componenti/servizi)
Ogni file aggiunge UNA voce `it:` con la stessa shape di `en` (placeholder intatti).

**i18n pesanti (9):** `failures.ts` (1081 righe), `trainingGuide.ts` (973), `dj.ts` (720),
`songErrors.ts` (394), `rvcCodes.ts` (390), `soundSource.ts` (347),
`ruFixServiceErrors.ts` (299), `ruFixPlayerDj.ts` (272), `voiceTrainingGuide.ts` (248)

**i18n medi (15):** `engineCards.ts` (239), `createButton.ts` (230), `voiceReplace.ts` (229),
`engineErrors.ts` (223), `ruFixVideo.ts` (181), `ruFixCreateText.ts` (181),
`songWriting.ts` (175 — 3 Record + 3 mappe plain), `toolsPage.ts` (172),
`createFailures.ts` (159), `generationPause.ts` (158), `nativeModelSet.ts` (158),
`toolResult.ts` (158), `enginePage.ts` (143), `ruFixSettings.ts` (141), `trainingAssets.ts` (121)

**i18n piccoli (19):** `generationHints.ts` (118), `styleAdvice.ts` (77),
`restoreTool.ts` (78), `settingsTails.ts` (75), `songListBadges.ts` (70), `songbook.ts` (62),
`ruFixEditors.ts` (50), `updateHints.ts` (23), `voiceRecords.ts` (22), `preferredTake.ts` (20),
`windowAudio.ts` (17), `album.ts` (13), `enginePause.ts` (13), `formCards.ts` (13),
`playlistReorder.ts` (12), `sidebarBadges.ts` (13), `songMenu.ts` (13), `translations.ts` (cuore, §4.1)

**Componenti/servizi Record<Language> (6):** `components/HotStepSa3Controls.tsx`,
`components/SettingsModal.tsx`, `components/StemMixer.tsx`, `components/kit/SoundSource.tsx`,
`services/adapters.ts`, `services/styleSuggestions.ts`

### 4.3 Mappe semplici `i18n/` (forma C — tsc NON le forza)
| File | Mappa | Chiavi/shape |
|---|---|---|
| `engineParity.ts` | `engineParityLabels` | transpose, lyricTiming(+Hint), realaudio(+Hint/Auto/On/Off), vocals(+Hint)… |
| `midiImportOptions.ts` | `midiImportOptions` | keep, keepHint |
| `minimaxCaption.ts` | `minimaxCaptionStrings` | caption generator strings |
| `musicPair.ts` | `musicPairStrings` | idle, waiting_for_generation, checking_files, needs_install, unloading, starting_engine, loading_model, ready, error, cancelSong… |
| `musicSource.ts` | `musicSourceStrings`, `nativeMusicSourceStrings`, `miDashengDurationStrings` | sorgenti musica/engine nativi |
| `rvcApply.ts` | `rvcApplyStrings` | noIndex, apply… |
| `rvcQuick.ts` | `rvcQuickStrings` | quick RVC |
| `rvcVoices.ts` | `rvcVoiceStrings` | voci RVC |
| `signedUpdates.ts` | `signedUpdateStrings` | update firmati |
| `yueSampling.ts` | `yueSamplingStrings` | sampling presets (abc/semantic), batch, hint |
| `songWriting.ts` (plain) | `songTokenStrings`, `songDetailStrings`, `songPartHints` | token/section/dettaglio canzone |
| `training.ts` (plain) | `trainingPanelStrings` | pannello training |
| `processing.ts` (plain) | `processingUnitStrings` | perMillion (unione ristretta: estendere con `'it'`) |
| `errorNote.ts` | `errorNoteStrings` | 8 chiavi (gap `'de'` preesistente: non toccato) |

### 4.4 Mappe locali componenti/servizi (forma C — 41 file)
Ogni file: aggiungere `it:` a OGNI oggetto indicizzato per lingua (con o senza
fallback `?? .en` — uniformità). Elenco (da inventario accessi):
`AceStudioFields`, `AceTaskControls`, `AgentPanel`, `BackingHarmony`, `BackingTempo`,
`ControlFoleyTool`, `CoverPicker`, `CreatePanel`, `CreateSpeedReference`,
`EngineSettings` (`gpuText`), `HeartMuLaControls`, `HotStepCoverFields`,
`HotStepSa3Controls`, `HotStepSa3Training`, `HubPopup`, `KaraokeAction`
(`lyricsConflictText`), `MagentaFields`, `MiDashengFields`, `MidiImportDialog`,
`MirrorOffer`, `MuLaCoverFields`, `RvcBurnTraining`, `SettingsModal`, `SetupGate`,
`SongDropdownMenu`, `SongList`, `SoulXSingerFields`, `SoundEffectsTool`,
`StableAudioControls`, `StemMixer`, `TakeWords`, `TrainingGuide`, `TrainingPanel`,
`UpdateScreen`, `Vevo2SingingFields` (`vevo2SingingStrings`), `kit/SoundSource`,
`player/PlayerExtras`, `player/WinampMode`, `services/issueReport`,
`services/mcpBridge`, `services/songbookSyllables`
(+ `services/musicPair` consuma `i18n/musicPair.ts` già in §4.3).

### 4.5 Test
| File | Variazione |
|---|---|
| `app/i18n/it.test.ts` | **NUOVO** — parità/qualità/placeholder/plurali |
| `app/components/LanguageToggle.test.tsx` | **NUOVO** — switch EN↔IT reale via click |
| esistenti (`translations.test.ts`, `de.test.ts`, `AppShell.test.tsx`, …) | **NESSUNA modifica**: devono restare verdi |

### 4.6 File NON toccati (per esplicito)
- Tutto `desktop/src-tauri/` (Rust, menu finestra, config) — nessuna stringa UI lì.
- `engines/`, `crates/`, `config/`, `scripts/` — backend, fuori scope.
- Module-map forma A (`en.ts`, `ace.ts`, `hub.ts`, `shell.ts`, `score.ts`,
  `midiEditor.ts`, `notices.ts`, `exportDialog.ts`, `stemMixer.ts`, `modelStorage.ts`,
  `yue2.ts`, `adapters.ts`, `processing.ts`[parte module], `training.ts`[parte module],
  `acePt.ts`, `ru.ts`, `zh.ts`, `ja.ts`, `ko.ts`, `pt.ts`, `ptExtra.ts`, `hu.ts`, `de.ts`):
  l'italiano NON passa di qui (usa `it.ts` + `...enAll`).
- `SettingsModal.tsx` select lingua esistente: invariato (funziona anche per `it`
  appena aggiunto a `LANGUAGE_NAMES` — stessa `setLanguage`).

## 5. Glossario di traduzione (obbligatorio per coerenza)

| EN | IT | | EN | IT |
|---|---|---|---|---|
| song | brano | | library | libreria |
| lyrics | testo | | settings | impostazioni |
| engine | motore | | model | modello |
| training | addestramento | | generation | generazione |
| voice | voce | | stem | stem |
| mixer | mixer | | queue | coda |
| preview | anteprima | | download | scaricamento/scarica |
| install | installazione/installa | | update | aggiornamento/aggiorna |
| backup | backup | | restore | ripristino/ripristina |
| error | errore | | retry | riprova |
| cancel | annulla | | save | salva |
| delete | elimina | | create | crea |
| search | cerca | | news | notizie |
| export | esporta | | import | importa |
| file | file | | folder | cartella |
| karaoke | karaoke | | album | album |
| playlist | playlist | | batch | batch |
| adapter | adapter | | cover | cover |
| vocal | vocale | | instrumental | strumentale |
| loading | caricamento | | ready | pronto |
| paused | in pausa | | busy | occupato |

Regole: imperativo/infinito per le azioni («Salva», «Crea»), sostantivi per stati
(«Pronto», «In pausa»); mai «tu» esplicito tranne dove l'EN lo richiede;
diminutivi affettuosi vietati; punteggiatura UI senza punti finali dove l'EN non li ha.

## 6. Invarianti da non rompere (verificabili)

1. `translations.test.ts`: ogni lingua ha tutte le chiavi di `en`; 0 stringhe vuote.
   → `it` deve soddisfarli (per costruzione: `{...enAll, ...it}` con `it` completo).
2. `de.test.ts` / altri test di parità: invariati e verdi.
3. Nessun JSX/logica modificato nelle componenti: le modifiche alle mappe locali sono
   **solo dati** (aggiunta voce `it:`). Unica eccezione logica: `LanguageToggle` (nuovo)
   + 1 riga di mount in `Sidebar.tsx` + 3 righe in `I18nContext.tsx` + tipo in `translations.ts`.
4. Le 3286 chiavi `enAll` non cambiano valore/shape (solo aggiunta lingua).
5. Plurali: `it` usa `songCount_one`/`songCount_other` risolti da `Intl.PluralRules('it')`
   (meccanismo esistente in `I18nContext.t`).
6. Persistenza: `localStorage['yue2studio.lang']` accetta `'it'` senza modifiche
   (la validazione è per-membership di `translations`, non whitelist hard-coded).
7. `SettingsModal` select lingua: continua a populare da `LANGUAGE_NAMES` (ora con `it`).

## 7. Rischi e mitigazioni

| Rischio | Mitigazione |
|---|---|
| 3286+ traduzioni: qualità/coerenza | glossario §5 + validazione automatica (placeholder, vuote, lingua errata) + test `it.test.ts` + campiona verifica manuale |
| Mappe forma C non forzate da tsc → crash a runtime con `it` | audit §8 su OGNI mappa indicizzata (elenco §4.3/4.4 completo) + test di render |
| Chiavi `_one`/`_other` mal gestite in `it` | `it.test.ts` verifica plurali reali via `Intl.PluralRules('it')` |
| Agenti delegati toccano logica | contratto rigido "solo dati" + diff review + tsc/vitest finali |
| Regressione test esistenti | baseline 1371 verdi misurata PRIMA; suite ri-eseguita DOPO |
| `changelog.json`/dati generati | rigenerati (baseline ora verde); non committare se già ignorati |

## 8. Piano di verifica (comandi esatti)

```bash
cd app
npx tsc --noEmit                 # 0 errori
npx vitest run                   # suite intera verde (baseline 1371 + nuovi test)
node ../scripts/changelog.mjs    # se serve rigenerare dati generati
```

**Audit forma C** (script usa-e-getta, cancellato dopo): per ogni file in §4.3/§4.4,
verifica che OGNI oggetto con chiavi lingua (`en:`+`ru|zh|ja|ko|pt|hu|de:`) contenga
anche `it:`; per le mappe `i18n/` esportate, test d'import che asserisce `'it' in mappa`.

**Smoke UI** (se le API Tauri lo permettono in browser; altrimenti documentare il limite
e basarsi sui test componente):
```bash
cd app && npm run dev   # vite su :1420 → aprire nel browser → icona Globe in alto
```
Casi da osservare: icona visibile in tutte le viste (Create/Library/News/Search/Settings);
click → dropdown → «Italiano» → tutta l'UI in italiano; ri-click → «English» → tutto in inglese;
refresh della pagina → lingua persistita (localStorage).

## 9. Ordine di esecuzione e delega

1. ✅ Analisi + baseline (fatto).
2. ✅ `traduttore.md` (fatto).
3. Dump `enAll` → 4 slice JSON (~822 chiavi) → **4 agenti traduttori paralleli** →
   merge + validazione → `i18n/it.ts`.
4. **3 agenti Record<Language>** (gruppi A/B/C di §4.2) + **2 agenti mappe locali**
   (§4.3/§4.4) in parallelo — file disgiunti, zero conflitti.
5. Core (§4.1) + `LanguageToggle` + mount `Sidebar`: fatto dal traduttore principale
   (dopo il merge di `it.ts`).
6. Test nuovi (§4.5) + verifica completa (§8) + cleanup `app/tmp/`.

## 10. Stato di esecuzione (registro variazioni effettive)

### Decisione UI finale
L'icona è un **interruttore a un click** (icona `Languages` di lucide + sigla `EN`/`IT`),
non un dropdown: la richiesta è «da inglese a italiano e viceversa», e un menu a tendina
dentro la sidebar (`overflow-hidden`) verrebbe tagliato. Comportamento:
- lingua `it` → click → `en`; qualsiasi altra lingua → click → `it`;
- sidebar aperta: in alto a destra nell'header, accanto al pulsante comprimi;
- sidebar compressa: in alto, sotto il logo;
- tooltip/aria-label con i nomi universali delle lingue («English → Italiano»): nessuna nuova chiave.
- Le altre 7 lingue restano selezionabili da Impostazioni (selettore esistente, ora con «Italiano»).

### File nuovi
- `app/i18n/it.ts` — 3286 chiavi (0 mancanti, 0 extra, 0 placeholder alterati; 221 identiche
  all'inglese per scelta: nomi tecnici/prodotto come «Flash attention», «True peak», «Hugging Face»).
- `app/components/LanguageToggle.tsx` — l'icona.
- `app/components/LanguageToggle.test.tsx` — click EN→IT→EN (e DE→IT) su UI reale + persistenza.
- `app/i18n/it.test.ts` — parità chiavi, placeholder, nessun residuo cirillico/CJK, plurali.

### File core modificati
- `app/i18n/translations.ts` — `Language` += `'it'`, `LANGUAGE_NAMES.it = 'Italiano'`,
  `translations.it = { ...enAll, ...it }` (con `satisfies Record<TranslationKey,string>`).
- `app/context/I18nContext.tsx` — +1 riga: `navigator.language` `it-*` → `'it'` (solo al primo avvio).
- `app/components/Sidebar.tsx` — +1 import, +2 mount di `<LanguageToggle />`.

### Voci `it` aggiunte (solo dati)
- Gruppo A (5 file): `failures`, `trainingGuide`, `dj`, `songErrors` (+`EXIT_MEANINGS`), `rvcCodes`.
- Gruppo B (8 file): `soundSource`, `ruFixServiceErrors`, `ruFixPlayerDj`, `voiceTrainingGuide`,
  `engineCards`, `createButton`, `voiceReplace`, `engineErrors`.
- Gruppo C (29 file, 47 voci): tutti i `Record<Language>` medi/piccoli di §4.2.
- Gruppo D (13 file): mappe semplici §4.3, inclusa l'unione di `processingUnitStrings` += `'it'`.
- Gruppo E (25 file, 38 voci): mappe locali dei componenti §4.4. In `HeartMuLaControls` l'etichetta
  Top-K riusa `createTextStrings.it.createTopK`, come le altre lingue.

### Volutamente NON modificati (verificato con audit AST `tmp/audit-it.mjs`)
- 13 module-map forma A (`ace`, `adapters`, `exportDialog`, `hub`, `midiEditor`, `modelStorage`,
  `notices`, `processing`, `score`, `shell`, `stemMixer`, `training`, `yue2`): mai indicizzate per
  lingua fuori da `translations.ts`; l'italiano le copre via `it.ts`.
- `services/issueReport.ts` `ORDER`: mappa lingua → modulo GitHub; non esiste un modulo italiano,
  fallback esistente su inglese.
- `services/songbookSyllables.ts`: dizionari di sillabazione dei **testi cantati** (non UI);
  con UI italiana la sillabazione dei testi latini usa l'inglese, come già per zh/ja/ko.
  Aggiungere la sillabazione italiana sarebbe una nuova funzionalità (pacchetto `hyphen/it`).

### Verifiche
- `tsc --noEmit`: 0 errori.
- Audit AST mappe per-lingua: 0 mappe UI senza `it`.
- `vitest run` intera: 196 file, 1422 test verdi (baseline 1371).
- Dopo l'ultima modifica: `tsc` 0 errori + 18 file di test su Sidebar/i18n/icona, 141 test verdi.
- Browser (Vite :3791, senza servizio Rust): icona in alto a destra nella barra laterale, header
  invariato; click EN→IT traduce navigazione, notifiche, pagina offline, titolo finestra e `<html lang>`;
  lingua mantenuta dopo il ricaricamento; funziona anche a barra compressa; click IT→EN ripristina l'inglese.
- Diff: solo aggiunte; le uniche righe «rimosse» sono mappe su una riga estese con `it`.
- Viste che richiedono il servizio Rust attivo (Libreria con brani, Impostazioni motori) non sono state
  aperte nel browser: coperte da tsc, dall'audit AST e dai test di componente.
