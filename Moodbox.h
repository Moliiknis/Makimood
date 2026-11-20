// Moodbox — one-click colour looks with fine-tuning (SmartFX, 8/16/32 bpc).

#pragma once

#ifndef MOODBOX_H
    #define MOODBOX_H

    #define PF_DEEP_COLOR_AWARE 1

    #include "AEConfig.h"

    #ifdef AE_OS_WIN
        #ifndef NOMINMAX
            #define NOMINMAX
        #endif
        #include <Windows.h>
    #endif

    #include "entry.h"
    #include "AE_Effect.h"
    #include "AE_EffectCB.h"
    #include "AE_Macros.h"
    #include "Param_Utils.h"
    #include "AE_EffectCBSuites.h"
    #include "AE_GeneralPlug.h"
    #include "AEGP_SuiteHandler.h"
    #include "AEFX_SuiteHelper.h"
    #include "Smart_Utils.h"

    #define MB_NAME "Makimood"
    #define MB_MATCH_NAME "MG Moodbox"
    #define MB_CATEGORY "Makimchi"
    #define MB_SUPPORT_URL "https://example.com"

    #define MAJOR_VERSION 2
    #define MINOR_VERSION 0
    #define BUG_VERSION 0
    #define STAGE_VERSION PF_Stage_DEVELOP
    #define BUILD_VERSION 1

enum
{
    MB_INPUT = 0,
    MB_UI, // "Interface": Full | Minimal
    MB_LOOK,
    MB_STRENGTH,
    MB_EXPOSURE,
    MB_CONTRAST,
    MB_SATURATION,
    MB_TEMPERATURE,
    MB_TINT,
    MB_SHADOW_COLOR,
    MB_SHADOW_AMOUNT,
    MB_HIGHLIGHT_COLOR,
    MB_HIGHLIGHT_AMOUNT,
    MB_FADE,
    MB_ROLLOFF,
    MB_VIGNETTE,
    MB_VIGNETTE_SIZE,
    MB_VIGNETTE_SOFTNESS,
    MB_GRAIN,

    // v2: colour wheels (x, y, level per tonal range) and 5-point curves.
    MB_WHEELS_START,
    MB_WHEEL_FIRST,
    MB_WHEELS_END = MB_WHEEL_FIRST + 9,
    MB_CURVES_START,
    MB_CURVE_FIRST, // 4 curves (RGB, R, G, B) x 5 points at 0, 25, 50, 75, 100%
    MB_CURVES_END = MB_CURVE_FIRST + 20,
    MB_NUM_PARAMS
};

constexpr int kWheelRanges = 3; // shadows, midtones, highlights
constexpr int kCurveCount = 4;  // RGB, red, green, blue
constexpr int kCurvePoints = 5;

// Disk IDs must never change once the effect has been saved in a project.
enum
{
    LOOK_DISK_ID = 1,
    STRENGTH_DISK_ID,
    EXPOSURE_DISK_ID,
    CONTRAST_DISK_ID,
    SATURATION_DISK_ID,
    TEMPERATURE_DISK_ID,
    TINT_DISK_ID,
    SHADOW_COLOR_DISK_ID,
    SHADOW_AMOUNT_DISK_ID,
    HIGHLIGHT_COLOR_DISK_ID,
    HIGHLIGHT_AMOUNT_DISK_ID,
    FADE_DISK_ID,
    ROLLOFF_DISK_ID,
    VIGNETTE_DISK_ID,
    VIGNETTE_SIZE_DISK_ID,
    VIGNETTE_SOFTNESS_DISK_ID,
    GRAIN_DISK_ID,
    WHEELS_TOPIC_DISK_ID,
    WHEEL_FIRST_DISK_ID,                           // 9 ids
    WHEELS_TOPIC_END_DISK_ID = WHEEL_FIRST_DISK_ID + 9,
    CURVES_TOPIC_DISK_ID,
    CURVE_FIRST_DISK_ID,                           // 20 ids
    CURVES_TOPIC_END_DISK_ID = CURVE_FIRST_DISK_ID + 20,
    UI_DISK_ID = 200
};

// Where the output buffer and the full layer sit in layer space (for the vignette and grain).
struct MoodFrame
{
    PF_LRect out_rect;
    PF_LRect layer_rect;
};

extern "C"
{
    DllExport PF_Err EffectMain(
        PF_Cmd cmd, PF_InData* in_data, PF_OutData* out_data, PF_ParamDef* params[], PF_LayerDef* output, void* extra);
}

#endif // MOODBOX_H
