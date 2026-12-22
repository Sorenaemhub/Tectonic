# Test af Tectonic 1.0

22. december 2026 · macOS 26.7.3 arm64 · Chrome 141.0.7390.108 · Node 26.15.1 · Python 3.9.6. Test-ID og krav-ID deler nummer, fx T-01 og K-01. Grupperede resultater gælder de beskrevne kontroller.

| Test / krav | Status | Evidens |
|---|---|---|
| T/K-01–07 | Bestået i automatiserede test | 4 Python-test, 3 Vitest-test og validator. Uafhængig søgning fandt præcis ét facit pr. opgave. Reproduktion gav identiske filer. 50 pr. niveau med henholdsvis 17, 17 og 16 af de tre størrelser. |
| T/K-08–19 | Delvist | Fire offlinegennemførelser, noter, genindlæsning, hint, nulstilling, farver, skift af tema og 100 fortrydelser bestået. Ingen fuld manuel gennemgang af alle kombinationer. |
| T/K-20–25 | Delvist | Genåbning offline, afbrudt cache, afvist lager og opdatering A til B med gemt spil bestået. Ingen fysisk installationstest. |
| T/K-26–29 | Delvist | Ingen vandret rulning ved 320, 375, 390, 768 eller 1280 px. Felter mindst 28 px. Lys og mørk visning inspiceret. Skærmlæser og fuld kontrasttest udestår. |
| T/K-30–32, 34 | Delvist | Se profil nedenfor. Ingen solver i dist. |
| T/K-33 | Bestået | 158299 byte i dist. 4× CPU-begrænsning, 390×844, varm navigation 174, 173, 154, 169, 165 ms. Median 169 ms. P95 for 100 tryk til anden animation frame 34,4 ms. |
| T/K-35–39 | Lokal bygning bestået | TypeScript, lint og produktionstest bestået. Se [Actions](https://github.com/Sorenaemhub/Tectonic/actions) for SHA og status for [Pages](https://sorenaemhub.github.io/Tectonic/). Offentlig HTTPS skal kontrolleres efter deployment. |
| T/K-40 | Bestået i udførte kontroller | Ingen runtime-afhængigheder. npm audit rapporterede 0 sårbarheder. Ugyldige id'er og data afvist. |

## Aktivitet

En tidlig produktionsbygning blev målt med profile.mjs og Chrome DevTools Protocol i mobilemulering. Hver fase varede 300 sekunder. Ingen sideinitierede netkald eller lange opgaver blev observeret. Inaktiv fane brugte 0,017 s TaskDuration og 0 s ScriptDuration. Ved 100 skift mellem indtastning og sletning måltes 0,707 s og 0,057 s. I tredje fase rapporterede Chrome stadig visible efter faneskift. Målingen kan derfor ikke dokumentere adfærd i baggrunden. Fysisk energiforbrug er ikke målt.
