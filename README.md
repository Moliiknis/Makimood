<p align="center"><img src="docs/banner.svg" width="100%" alt="Makimood: Cinematic color grading with a live looks window"></p>

<p align="center">
  <a href="https://github.com/Moliiknis/Makimood/releases/latest"><img alt="Download" src="https://img.shields.io/github/v/release/Moliiknis/Makimood?style=for-the-badge&label=download&color=a78bfa&labelColor=1b1b24"></a>
  <a href="https://github.com/Moliiknis/Makimood/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/Moliiknis/Makimood/total?style=for-the-badge&color=a78bfa&labelColor=1b1b24"></a>
  <img alt="After Effects 2022+" src="https://img.shields.io/badge/After%20Effects-2022%2B-9999ff?style=for-the-badge&labelColor=1b1b24">
  <img alt="Windows 10/11" src="https://img.shields.io/badge/Windows-10%20%7C%2011-3b82f6?style=for-the-badge&labelColor=1b1b24">
  <a href="LICENSE.md"><img alt="License: PolyForm Noncommercial" src="https://img.shields.io/badge/license-noncommercial-a1a1aa?style=for-the-badge&labelColor=1b1b24"></a>
</p>

<p align="center"><b>Cinematic color grading with a live looks window</b><br><sub>Кинематографичная цветокоррекция с живым окном луков</sub></p>

<p align="center"><b>English</b> · <a href="#русский">Русский</a></p>

<p align="center"><a href="https://github.com/Moliiknis/Makimood/releases/latest"><b>⬇ Download Makimood-1.1.0-Setup.exe</b></a></p>

## English

An effect for grading plus the Makimood Looks window: pick a look on your own frame, then fine-tune it with wheels and curves.

Similar to **Magic Bullet Looks (Red Giant)**. Written from scratch: not affiliated with its authors and contains none of their code.

<table>
<tr><td width="33%" valign="top"><b>12 looks</b><br><sub>Teal & Orange, Warm Film, Noir, Golden Hour and more, with Strength.</sub></td><td width="33%" valign="top"><b>Light and color</b><br><sub>Exposure, contrast, saturation, temperature, tint, highlight rolloff.</sub></td><td width="33%" valign="top"><b>Wheels and curves</b><br><sub>Lift / gamma / gain color wheels and RGB curves.</sub></td></tr>
<tr><td width="33%" valign="top"><b>Film finish</b><br><sub>Toning, fade, vignette and grain.</sub></td><td width="33%" valign="top"><b>Looks window</b><br><sub>Big live preview, before/after split, your own saved looks.</sub></td><td width="33%" valign="top"><b>Two interfaces</b><br><sub>Full or Minimal in Effect Controls, Classic or Minimal window.</sub></td></tr>
</table>

<p align="center"><img src="docs/looks.png" alt="The 12 built-in looks"><br><sub>The 12 built-in looks, rendered by the effect itself</sub></p>

### Two interfaces

Choose how much interface you see. Two presets come built in, **Classic** (everything in view) and **Minimal** (only the essentials), and you can build your own: which parts to show, density and accent color.

- **Effect Controls:** the first parameter, **Interface**, switches between `Full` and `Minimal`. Minimal keeps only the key controls; hidden values are kept and still work.
- **Makimood Looks:** click ⚙ in the corner or use the panel menu (≡). The setup is saved for that panel.

<table>
<tr><td align="center"><b>Classic</b></td><td align="center"><b>Minimal</b></td></tr>
<tr><td><img src="docs/classic.png" alt="Classic interface"></td><td><img src="docs/minimal.png" alt="Minimal interface"></td></tr>
</table>

<p align="center"><img src="docs/customize.png" width="380" alt="Interface settings"><br><sub>⚙ Interface settings: presets, parts to show, density, accent</sub></p>

<p align="center"><img src="docs/controls.svg" width="760" alt="Effect Controls: Full and Minimal"></p>

### Install

1. Download **`Makimood-1.1.0-Setup.exe`** from [Releases](https://github.com/Moliiknis/Makimood/releases/latest).
2. Close After Effects and run the installer. It asks for administrator rights because the effect goes into the After Effects folder.
3. Start After Effects and open **Effect › Makimchi › Makimood and Window › Extensions › Makimood Looks**.

> **SmartScreen?** The installer is not code-signed yet. Click *More info* → *Run anyway*.

<sub>After Effects 2022 or newer · Windows 10/11 x64 · Uninstall from *Settings → Apps → Makimood for After Effects*</sub>

<details>
<summary><b>Build from source</b></summary>

Needs Visual Studio 2022+ with *Desktop development with C++* and the [After Effects SDK](https://developer.adobe.com/after-effects/). The SDK is looked up in `%USERPROFILE%\Downloads\AfterEffectsSDK_27.0.0_win\AfterEffectsSDK\Examples`; set `AESDK` to use another folder. The panel also needs Node.js.

```powershell
.\build-installer.ps1   # builds the plug-in and release\Makimood-1.1.0-Setup.exe
```

For development, `install.ps1` in `panel` (after `npm run build`) links the panel to the source folder instead of installing a copy.

</details>

### The Makimchi set

| Plug-in | What it does |
|---|---|
| [Makiglow](https://github.com/Moliiknis/Makiglow) | Soft, natural glow for After Effects |
| **Makimood** | Cinematic color grading with a live looks window |
| [Makiblur](https://github.com/Moliiknis/Makiblur) | Motion blur from the footage's own motion |
| [Makitor](https://github.com/Moliiknis/Makitor) | Smooth slow motion and speed ramps on the timeline |
| [Makiease](https://github.com/Moliiknis/Makiease) | Keyframe easing, one click away |
| [Makifind](https://github.com/Moliiknis/Makifind) | Find and apply any effect in two keystrokes |

### License

[PolyForm Noncommercial 1.0.0](LICENSE.md): free for personal and any noncommercial use; you may change it and share it. Commercial use (selling it, paid client work, use in a company for profit) is not allowed.

<br>

---

## Русский

Эффект для цветокоррекции и окно Makimood Looks: выбираешь лук прямо на своём кадре и доводишь кругами и кривыми.

Аналог **Magic Bullet Looks (Red Giant)**. Написан с нуля: не связан с авторами оригинала и не содержит их кода.

<table>
<tr><td width="33%" valign="top"><b>12 луков</b><br><sub>Teal & Orange, Warm Film, Noir, Golden Hour и другие, плюс Strength.</sub></td><td width="33%" valign="top"><b>Свет и цвет</b><br><sub>Экспозиция, контраст, насыщенность, температура, оттенок, мягкие света.</sub></td><td width="33%" valign="top"><b>Круги и кривые</b><br><sub>Цветовые круги lift / gamma / gain и кривые RGB.</sub></td></tr>
<tr><td width="33%" valign="top"><b>Плёночная отделка</b><br><sub>Тонирование, выцветание, виньетка и зерно.</sub></td><td width="33%" valign="top"><b>Окно луков</b><br><sub>Большое живое превью, сравнение до/после, свои луки.</sub></td><td width="33%" valign="top"><b>Два интерфейса</b><br><sub>Full или Minimal в Effect Controls, Classic или Minimal в окне.</sub></td></tr>
</table>

### Два интерфейса

Можно выбрать, сколько интерфейса видно. Есть два готовых пресета: **Classic** (всё на виду) и **Minimal** (только главное). Можно и собрать свой вариант: какие части показывать, плотность и цвет акцента.

- **В Effect Controls** первый параметр **Interface**: `Full` или `Minimal`. В Minimal остаются только главные ползунки, остальные значения сохраняются и работают.
- **В Makimood Looks** нужно нажать ⚙ в углу или выбрать пункт в меню панели (≡). Настройка сохраняется для этой панели.

### Установка

1. Нужно скачать **`Makimood-1.1.0-Setup.exe`** со страницы [Releases](https://github.com/Moliiknis/Makimood/releases/latest).
2. Нужно закрыть After Effects и запустить установщик. Он запросит права администратора, потому что эффект ставится в папку After Effects.
3. Нужно открыть After Effects: **Эффект › Makimchi › Makimood и Окно › Расширения › Makimood Looks**.

> **SmartScreen?** Установщик пока не подписан сертификатом. Нужно нажать *Подробнее* → *Выполнить в любом случае*.

<sub>After Effects 2022 и новее · Windows 10/11 x64 · Удаление: *Параметры → Приложения → Makimood for After Effects*</sub>

<details>
<summary><b>Сборка из исходников</b></summary>

Нужны Visual Studio 2022+ с *Desktop development with C++* и [After Effects SDK](https://developer.adobe.com/after-effects/). SDK ищется в `%USERPROFILE%\Downloads\AfterEffectsSDK_27.0.0_win\AfterEffectsSDK\Examples`, другую папку нужно указать в переменной `AESDK`. Для панели также нужен Node.js.

```powershell
.\build-installer.ps1   # собирает плагин и release\Makimood-1.1.0-Setup.exe
```

Для разработки `install.ps1` в папке `panel` (после `npm run build`) подключает панель ссылкой на исходники вместо копии.

</details>

### Набор Makimchi

| Плагин | Что делает |
|---|---|
| [Makiglow](https://github.com/Moliiknis/Makiglow) | Мягкое естественное свечение для After Effects |
| **Makimood** | Кинематографичная цветокоррекция с живым окном луков |
| [Makiblur](https://github.com/Moliiknis/Makiblur) | Motion blur из собственного движения футажа |
| [Makitor](https://github.com/Moliiknis/Makitor) | Плавный слоумо и рампы скорости прямо на таймлайне |
| [Makiease](https://github.com/Moliiknis/Makiease) | Плавность ключей в один клик |
| [Makifind](https://github.com/Moliiknis/Makifind) | Любой эффект за два нажатия |

### Лицензия

[PolyForm Noncommercial 1.0.0](LICENSE.md): бесплатно для личного и любого некоммерческого использования, можно изменять и делиться. Коммерческое использование (продажа, платные заказы, использование в компании ради прибыли) не разрешено.

<p align="center"><sub>Made with care · <b>Makimchi</b></sub></p>
