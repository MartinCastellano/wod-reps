# WOD Reps

A rep counter for CrossFit WODs on Huawei lite-wearable watches (built and tested on a **HUAWEI WATCH FIT 4 Pro**, HarmonyOS 6.1).

*Contador de repeticiones para WODs de CrossFit en relojes Huawei (probado en un Watch Fit 4 Pro, HarmonyOS 6.1). Español abajo.*

## What it does

- **Tap the middle of the screen = +1 rep.** The watch vibrates and the whole screen switches to the next of 11 colors, so you see the count went up without reading the number.
- **Big number in the center**, up to 999.
- **-1** corrects a double tap. **NEXT** saves the exercise with its reps and starts the next one at 0.
- **List button** (top right): the WOD summary, with every exercise, its reps and the total. **RESET** needs a second tap ("SURE?") so you can't wipe the WOD with a sweaty tap.
- **Saved on the watch:** close the app and your WOD is still there.
- **Spanish or English**, picked on the first launch. Change it later with the ES/EN button on the summary screen.
- The screen stays on while the app is open.

## Install on your watch (iPhone + Mac, no Android)

The app is installed with [HuaSideload](https://github.com/burak4arslan/huawei-watch-sideload-ios), which sends signed apps to the watch from an iPhone.

1. Set up HuaSideload and pair your watch: see its README.
2. Make a debug certificate and profile in AppGallery Connect, following HuaSideload's [developer guide](https://github.com/burak4arslan/huawei-watch-sideload-ios/blob/main/docs/DEVELOPMENT.md).
   - Register the **Developer UDID (newer watches)** that HuaSideload's Watch tab shows. On HarmonyOS 6.x the watch checks that one, not the plain UDID. With the plain one the install stops at 10% with error 103.
   - Use your own package name: change `bundleName` in `app/entry/src/main/config.json`, and use the same name in your App ID and profile.
3. Build and sign with HuaSideload's tool:
   ```bash
   cd HuaSideload
   tools/build-watch-app.sh /path/to/wod-reps/app
   ```
   This writes `WatchApps/WOD Reps.bin`. Then rebuild the iPhone app (`./generate.sh`, Xcode) and install it from the **Install** tab.

## Images

`tools/make_assets.py` draws the digits, the list symbol and the icon (needs `pip install pillow`):

```bash
python3 tools/make_assets.py
```

## Notes for lite-wearable JS

- Don't name a page method `render`: the framework uses that name, and calling `this.render()` throws a bare `TypeError`.
- The watch has only a few font sizes, so the big number is drawn with images.
- One full-screen touch layer picks the action from the tapped point. That is more reliable than tap handlers on small elements.
- `common/bridge.js` (from HuaSideload) sends `{"t":"log"}` messages to the iPhone for debugging.

---

## Español

- **Tocás el centro = +1 rep.** Vibra y toda la pantalla cambia al siguiente de 11 colores.
- **Número grande en el centro**, hasta 999.
- **-1** para corregir. **SIGUIENTE** guarda el ejercicio y arranca el siguiente en 0.
- **Botón de lista** (arriba a la derecha): resumen del WOD con cada ejercicio, sus reps y el total. **RESET** pide un segundo toque ("¿SEGURO?").
- **Se guarda en el reloj:** si cerrás la app no perdés el WOD.
- **Español o inglés**, se elige la primera vez. Se cambia después con el botón ES/EN del resumen.

Se instala con [HuaSideload](https://github.com/burak4arslan/huawei-watch-sideload-ios) desde el iPhone; los pasos están arriba. En HarmonyOS 6.x hay que registrar en AppGallery Connect el **Developer UDID (newer watches)** que muestra HuaSideload.

## License

AGPL-3.0, like HuaSideload (`common/bridge.js` comes from it). The Nunito font is under the SIL Open Font License (`fonts/OFL.txt`).
