// Moodbox — colour looks.
//
// Per pixel (straight colour):
//   decode to linear -> white balance, exposure, highlight roll-off
//   -> encode to display -> contrast, lift/gamma/gain, split toning, saturation, fade
//   -> vignette, grain.
// Each built-in look is a set of the same controls; Strength blends it from neutral,
// and the user's sliders stack on top.

#include "Moodbox.h"
#include "MakiUI.h"

#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <new>
#include <thread>
#include <vector>

namespace
{

// ---------- looks ----------

struct Look
{
    float exposure;    // stops
    float contrast;    // 1 = neutral
    float saturation;  // 1 = neutral
    float temperature; // -1..1, warm > 0
    float tint;        // -1..1, magenta > 0
    float lift[3];     // 0 = neutral
    float gamma[3];    // 1 = neutral
    float gain[3];     // 1 = neutral
    float shadowColor[3];
    float shadowAmount;
    float highColor[3];
    float highAmount;
    float fade;
    float rolloff;
    float vignette;
};

#define NEUTRAL_LGG {0, 0, 0}, {1, 1, 1}, {1, 1, 1}

// Order must match LOOK_NAMES.
const Look kLooks[] = {
    // None
    {0, 1, 1, 0, 0, NEUTRAL_LGG, {0, 0, 0}, 0, {0, 0, 0}, 0, 0, 0, 0},
    // Teal & Orange
    {0, 1.15f, 1.1f, 0.05f, 0, NEUTRAL_LGG, {0.0f, 0.55f, 0.6f}, 0.35f, {1.0f, 0.6f, 0.25f}, 0.3f, 0, 0.3f, 0.15f},
    // Warm Film
    {0, 1.08f, 0.95f, 0.35f, 0, {0.03f, 0.02f, 0.0f}, {1.03f, 1.0f, 0.95f}, {1, 1, 1},
     {0, 0, 0}, 0, {1.0f, 0.8f, 0.55f}, 0.15f, 0.15f, 0.5f, 0.2f},
    // Cold Night
    {-0.4f, 1.15f, 0.75f, -0.45f, 0, NEUTRAL_LGG, {0.1f, 0.25f, 0.6f}, 0.35f, {0, 0, 0}, 0, 0, 0.3f, 0.3f},
    // Bleach
    {0, 1.35f, 0.45f, 0, 0, NEUTRAL_LGG, {0, 0, 0}, 0, {0, 0, 0}, 0, 0, 0.2f, 0.15f},
    // Faded Matte
    {0, 0.85f, 0.85f, 0.05f, 0, {0.02f, 0.02f, 0.04f}, {1, 1, 1}, {1, 1, 1},
     {0, 0, 0}, 0, {1.0f, 0.85f, 0.65f}, 0.12f, 0.45f, 0.2f, 0},
    // Golden Hour
    {0.15f, 1.05f, 1.15f, 0.6f, 0.05f, NEUTRAL_LGG, {0, 0, 0}, 0, {1.0f, 0.75f, 0.3f}, 0.35f, 0, 0.5f, 0.2f},
    // Neon Dusk
    {0, 1.15f, 1.3f, -0.05f, 0.1f, NEUTRAL_LGG, {0.6f, 0.1f, 0.7f}, 0.4f, {0.2f, 0.9f, 1.0f}, 0.3f, 0, 0.2f, 0.25f},
    // Noir
    {-0.1f, 1.4f, 0, 0, 0, NEUTRAL_LGG, {0, 0, 0}, 0, {0, 0, 0}, 0, 0, 0.3f, 0.35f},
    // Vintage
    {0, 0.92f, 0.75f, 0.25f, -0.15f, NEUTRAL_LGG, {0.2f, 0.4f, 0.3f}, 0.2f, {1.0f, 0.9f, 0.5f}, 0.25f, 0.3f, 0.2f, 0.3f},
    // Arctic
    {0.25f, 0.95f, 0.65f, -0.35f, 0, NEUTRAL_LGG, {0, 0, 0}, 0, {0.7f, 0.9f, 1.0f}, 0.25f, 0, 0.4f, 0},
    // Emerald
    {0, 1.15f, 0.85f, 0, -0.3f, NEUTRAL_LGG, {0.05f, 0.5f, 0.3f}, 0.35f, {0, 0, 0}, 0, 0, 0.2f, 0.25f},
};

const char LOOK_NAMES[] =
    "None|Teal & Orange|Warm Film|Cold Night|Bleach|Faded Matte|Golden Hour|Neon Dusk|Noir|Vintage|Arctic|Emerald";
constexpr int kNumLooks = sizeof(kLooks) / sizeof(kLooks[0]);
constexpr int kDefaultLook = 2; // Teal & Orange (popup values are 1-based)

// ---------- helpers ----------

template <typename F>
void ParallelFor(int n, F fn)
{
    unsigned threads = std::max(1u, std::min(std::thread::hardware_concurrency(), 16u));
    if (n < 32 || threads == 1)
    {
        for (int i = 0; i < n; i++)
            fn(i);
        return;
    }
    std::atomic<int> next(0);
    std::vector<std::thread> pool;
    pool.reserve(threads);
    for (unsigned t = 0; t < threads; t++)
    {
        pool.emplace_back([&] {
            for (int i = next.fetch_add(1); i < n; i = next.fetch_add(1))
                fn(i);
        });
    }
    for (auto& t : pool)
        t.join();
}

inline float Clamp(float v, float lo, float hi)
{
    return v < lo ? lo : (v > hi ? hi : v);
}

inline float Lerp(float a, float b, float t)
{
    return a + (b - a) * t;
}

inline float SrgbToLinear(float c)
{
    return c <= 0.04045f ? c / 12.92f : std::pow((c + 0.055f) / 1.055f, 2.4f);
}

inline float LinearToSrgb(float c)
{
    return c <= 0.0031308f ? c * 12.92f : 1.055f * std::pow(c, 1.0f / 2.4f) - 0.055f;
}

inline float Luma(const float c[3])
{
    return 0.2126f * c[0] + 0.7152f * c[1] + 0.0722f * c[2];
}

inline float Smoothstep(float e0, float e1, float x)
{
    float t = Clamp((x - e0) / (e1 - e0), 0.0f, 1.0f);
    return t * t * (3.0f - 2.0f * t);
}

// Deterministic per-pixel noise in [-1, 1].
inline float Hash(int32_t x, int32_t y, int32_t frame)
{
    uint32_t h = static_cast<uint32_t>(x) * 0x8da6b343u ^ static_cast<uint32_t>(y) * 0xd8163841u ^
                 static_cast<uint32_t>(frame) * 0xcb1ab31fu;
    h ^= h >> 16;
    h *= 0x7feb352du;
    h ^= h >> 15;
    h *= 0x846ca68bu;
    h ^= h >> 16;
    return static_cast<float>(h & 0xffffff) / 8388607.5f - 1.0f;
}

// ---------- resolved grading ----------

struct UserParams
{
    int look; // 1-based popup value
    float strength, exposure, contrast, saturation, temperature, tint;
    float shadowColor[3], shadowAmount, highColor[3], highAmount;
    float fade, rolloff, vignette, vignetteSize, vignetteSoftness, grain;
    float wheels[kWheelRanges][3];             // x, y, level in -1..1
    float curves[kCurveCount][kCurvePoints];   // y at x = 0, .25, .5, .75, 1
};

constexpr int kCurveLut = 1024;

struct Grading
{
    float wb[3];      // linear multipliers: white balance x exposure
    float rolloff;
    float contrast;
    float lift[3], gamma[3], gain[3];
    float wheelOff[kWheelRanges][3]; // display-space offset per tonal range
    float shadowOff[3], highOff[3];
    float saturation;
    bool curvesActive[kCurveCount];
    float curveLut[kCurveCount][kCurveLut + 1];
    float fade;
    float vignette, vigMid, vigSoft;
    float grain;
};

void HueToRgb(float hue, float out[3])
{
    float h = (hue - std::floor(hue)) * 6.0f;
    out[0] = Clamp(std::fabs(h - 3.0f) - 1.0f, 0.0f, 1.0f);
    out[1] = Clamp(2.0f - std::fabs(h - 2.0f), 0.0f, 1.0f);
    out[2] = Clamp(2.0f - std::fabs(h - 4.0f), 0.0f, 1.0f);
}

// Wheel puck (x, y) -> hue-only RGB offset; level shifts brightness of that range.
void WheelOffset(const float w[3], float out[3])
{
    float mag = std::min(1.0f, std::sqrt(w[0] * w[0] + w[1] * w[1]));
    float rgb[3] = {0, 0, 0};
    if (mag > 1e-5f)
    {
        HueToRgb(std::atan2(w[1], w[0]) / 6.2831853f, rgb);
        float l = Luma(rgb);
        for (int c = 0; c < 3; c++)
            rgb[c] = (rgb[c] - l) * mag * 0.25f;
    }
    for (int c = 0; c < 3; c++)
        out[c] = rgb[c] + w[2] * 0.25f;
}

// Monotone cubic (Fritsch-Carlson) through 5 points at x = 0, .25, .5, .75, 1, sampled into a LUT.
void BuildCurve(const float y[kCurvePoints], float lut[kCurveLut + 1])
{
    const float hstep = 1.0f / (kCurvePoints - 1);
    float delta[kCurvePoints - 1], m[kCurvePoints];
    for (int i = 0; i < kCurvePoints - 1; i++)
        delta[i] = (y[i + 1] - y[i]) / hstep;
    m[0] = delta[0];
    m[kCurvePoints - 1] = delta[kCurvePoints - 2];
    for (int i = 1; i < kCurvePoints - 1; i++)
        m[i] = delta[i - 1] * delta[i] <= 0 ? 0 : (delta[i - 1] + delta[i]) * 0.5f;
    for (int i = 0; i < kCurvePoints - 1; i++)
    {
        if (delta[i] == 0)
        {
            m[i] = m[i + 1] = 0;
            continue;
        }
        float a = m[i] / delta[i], b = m[i + 1] / delta[i], s = a * a + b * b;
        if (s > 9)
        {
            float t = 3 / std::sqrt(s);
            m[i] = t * a * delta[i];
            m[i + 1] = t * b * delta[i];
        }
    }
    for (int k = 0; k <= kCurveLut; k++)
    {
        float x = static_cast<float>(k) / kCurveLut;
        int i = std::min(static_cast<int>(x / hstep), kCurvePoints - 2);
        float t = (x - i * hstep) / hstep, t2 = t * t, t3 = t2 * t;
        lut[k] = (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * hstep * m[i] + (-2 * t3 + 3 * t2) * y[i + 1] +
                 (t3 - t2) * hstep * m[i + 1];
    }
}

// Outside 0..1 the curve continues with slope 1 so 32 bpc super-whites survive.
inline float ApplyCurve(const float lut[kCurveLut + 1], float v)
{
    if (v <= 0.0f)
        return lut[0] + v;
    if (v >= 1.0f)
        return lut[kCurveLut] + (v - 1.0f);
    float f = v * kCurveLut;
    int i = static_cast<int>(f);
    return lut[i] + (lut[i + 1] - lut[i]) * (f - i);
}

// Hue-only offset: the colour minus its own luma, so toning does not change brightness.
void AddToneOffset(float off[3], const float color[3], float amount)
{
    float l = Luma(color);
    for (int c = 0; c < 3; c++)
        off[c] += (color[c] - l) * amount;
}

Grading Resolve(const UserParams& u)
{
    const Look& L = kLooks[std::min(std::max(u.look - 1, 0), kNumLooks - 1)];
    const float s = u.strength;
    Grading g = {};

    float temperature = L.temperature * s + u.temperature;
    float tint = L.tint * s + u.tint;
    float exposure = std::pow(2.0f, L.exposure * s + u.exposure);
    g.wb[0] = std::max(0.05f, (1.0f + 0.3f * temperature) * (1.0f + 0.1f * tint)) * exposure;
    g.wb[1] = std::max(0.05f, 1.0f - 0.25f * tint) * exposure;
    g.wb[2] = std::max(0.05f, (1.0f - 0.3f * temperature) * (1.0f + 0.1f * tint)) * exposure;

    g.rolloff = Clamp(L.rolloff * s + u.rolloff, 0.0f, 2.0f);
    g.contrast = Lerp(1.0f, L.contrast, s) * u.contrast;
    g.saturation = Lerp(1.0f, L.saturation, s) * u.saturation;
    for (int c = 0; c < 3; c++)
    {
        g.lift[c] = L.lift[c] * s;
        g.gamma[c] = std::max(0.05f, Lerp(1.0f, L.gamma[c], s));
        g.gain[c] = Lerp(1.0f, L.gain[c], s);
    }
    AddToneOffset(g.shadowOff, L.shadowColor, L.shadowAmount * s);
    AddToneOffset(g.shadowOff, u.shadowColor, u.shadowAmount);
    AddToneOffset(g.highOff, L.highColor, L.highAmount * s);
    AddToneOffset(g.highOff, u.highColor, u.highAmount);

    for (int r = 0; r < kWheelRanges; r++)
        WheelOffset(u.wheels[r], g.wheelOff[r]);

    for (int c = 0; c < kCurveCount; c++)
    {
        g.curvesActive[c] = false;
        for (int k = 0; k < kCurvePoints; k++)
            if (std::fabs(u.curves[c][k] - k / float(kCurvePoints - 1)) > 1e-4f)
                g.curvesActive[c] = true;
        if (g.curvesActive[c])
            BuildCurve(u.curves[c], g.curveLut[c]);
    }

    g.fade = Clamp(L.fade * s + u.fade, 0.0f, 1.0f);
    g.vignette = Clamp(L.vignette * s + u.vignette, -1.0f, 1.0f);
    g.vigMid = 0.75f * u.vignetteSize;
    g.vigSoft = 0.02f + 0.7f * u.vignetteSoftness;
    g.grain = u.grain;
    return g;
}

// rgb: straight colour in the project's encoded space; modified in place.
inline void GradePixel(const Grading& g, float rgb[3], float vignetteW, float noise)
{
    float d[3];
    for (int c = 0; c < 3; c++)
    {
        float lin = SrgbToLinear(rgb[c]) * g.wb[c];
        if (g.rolloff > 0.0f && lin > 0.0f)
            lin = lin * (1.0f + g.rolloff) / (1.0f + g.rolloff * lin);
        d[c] = LinearToSrgb(lin);
    }

    for (int c = 0; c < 3; c++)
    {
        float v = 0.45f + (d[c] - 0.45f) * g.contrast;
        v = v * g.gain[c] + g.lift[c] * (1.0f - v);
        d[c] = v > 0.0f ? std::pow(v, 1.0f / g.gamma[c]) : v;
    }

    // Tonal ranges sum to 1: shadows (1-l)^2, midtones 2l(1-l), highlights l^2.
    float l = Clamp(Luma(d), 0.0f, 1.0f);
    float wSh = (1.0f - l) * (1.0f - l), wHi = l * l, wMid = 2.0f * l * (1.0f - l);
    for (int c = 0; c < 3; c++)
        d[c] += g.wheelOff[0][c] * wSh + g.wheelOff[1][c] * wMid + g.wheelOff[2][c] * wHi +
                g.shadowOff[c] * wSh + g.highOff[c] * wHi;

    l = Luma(d);
    for (int c = 0; c < 3; c++)
        d[c] = l + (d[c] - l) * g.saturation;

    if (g.curvesActive[0])
        for (int c = 0; c < 3; c++)
            d[c] = ApplyCurve(g.curveLut[0], d[c]);
    for (int c = 0; c < 3; c++)
        if (g.curvesActive[c + 1])
            d[c] = ApplyCurve(g.curveLut[c + 1], d[c]);

    const float vm = std::max(0.0f, 1.0f - g.vignette * vignetteW);
    for (int c = 0; c < 3; c++)
        d[c] = (g.fade * 0.15f + d[c] * (1.0f - g.fade * 0.25f)) * vm;

    if (g.grain > 0.0f)
    {
        float lc = Clamp(Luma(d), 0.0f, 1.0f);
        float amp = g.grain * 0.09f * (0.25f + 3.0f * lc * (1.0f - lc));
        for (int c = 0; c < 3; c++)
            d[c] += noise * amp;
    }

    for (int c = 0; c < 3; c++)
        rgb[c] = d[c];
}

// ---------- pixel depths ----------

template <typename P>
struct Depth;
template <>
struct Depth<PF_Pixel8>
{
    static constexpr float kMax = PF_MAX_CHAN8;
    static constexpr bool kFloat = false;
};
template <>
struct Depth<PF_Pixel16>
{
    static constexpr float kMax = PF_MAX_CHAN16;
    static constexpr bool kFloat = false;
};
template <>
struct Depth<PF_PixelFloat>
{
    static constexpr float kMax = 1.0f;
    static constexpr bool kFloat = true;
};

template <typename P>
inline P* PixelAt(PF_EffectWorld* world, int x, int y)
{
    return reinterpret_cast<P*>(reinterpret_cast<char*>(world->data) + static_cast<size_t>(y) * world->rowbytes) + x;
}

template <typename P>
void Process(const Grading& g, PF_EffectWorld* inW, PF_EffectWorld* outW, const MoodFrame& frame, int32_t frameIndex)
{
    const float maxV = Depth<P>::kMax;
    const int w = std::min<int>(inW->width, outW->width);
    const int h = std::min<int>(inW->height, outW->height);

    const float cx = 0.5f * (frame.layer_rect.left + frame.layer_rect.right);
    const float cy = 0.5f * (frame.layer_rect.top + frame.layer_rect.bottom);
    const float hx = std::max(1.0f, 0.5f * (frame.layer_rect.right - frame.layer_rect.left));
    const float hy = std::max(1.0f, 0.5f * (frame.layer_rect.bottom - frame.layer_rect.top));
    const bool vignette = std::fabs(g.vignette) > 1e-4f;

    ParallelFor(h, [&](int y) {
        const P* in = PixelAt<P>(inW, 0, y);
        P* out = PixelAt<P>(outW, 0, y);
        const int ly = static_cast<int>(frame.out_rect.top) + y;
        for (int x = 0; x < w; x++, in++, out++)
        {
            float a = in->alpha / maxV;
            if (a <= 0.0f)
            {
                *out = *in;
                continue;
            }
            float rgb[3] = {in->red / maxV / a, in->green / maxV / a, in->blue / maxV / a};

            const int lx = static_cast<int>(frame.out_rect.left) + x;
            float vw = 0.0f;
            if (vignette)
            {
                float dx = (lx - cx) / hx, dy = (ly - cy) / hy;
                float r = std::sqrt(dx * dx + dy * dy) * 0.70710678f; // corners = 1
                vw = Smoothstep(g.vigMid - g.vigSoft, g.vigMid + g.vigSoft, r);
            }
            float noise = g.grain > 0.0f ? Hash(lx, ly, frameIndex) : 0.0f;

            GradePixel(g, rgb, vw, noise);

            if constexpr (Depth<P>::kFloat)
            {
                out->red = std::max(0.0f, rgb[0]) * a;
                out->green = std::max(0.0f, rgb[1]) * a;
                out->blue = std::max(0.0f, rgb[2]) * a;
            }
            else
            {
                using Ch = decltype(out->red);
                out->red = static_cast<Ch>(Clamp(rgb[0], 0.0f, 1.0f) * a * maxV + 0.5f);
                out->green = static_cast<Ch>(Clamp(rgb[1], 0.0f, 1.0f) * a * maxV + 0.5f);
                out->blue = static_cast<Ch>(Clamp(rgb[2], 0.0f, 1.0f) * a * maxV + 0.5f);
            }
            out->alpha = in->alpha;
        }
    });
}

// ---------- AE plumbing ----------

PF_Err Checkout(PF_InData* in_data, A_long index, PF_ParamDef* def)
{
    AEFX_CLR_STRUCT(*def);
    return PF_CHECKOUT_PARAM(in_data, index, in_data->current_time, in_data->time_step, in_data->time_scale, def);
}

void DeleteFrame(void* data)
{
    delete reinterpret_cast<MoodFrame*>(data);
}

float Percent(const PF_ParamDef& p)
{
    return static_cast<float>(p.u.fs_d.value / 100.0);
}

void ColorOf(const PF_ParamDef& p, float out[3])
{
    out[0] = p.u.cd.value.red / 255.0f;
    out[1] = p.u.cd.value.green / 255.0f;
    out[2] = p.u.cd.value.blue / 255.0f;
}

} // namespace

static PF_Err About(PF_InData* in_data, PF_OutData* out_data, PF_ParamDef* params[], PF_LayerDef* output)
{
    PF_SPRINTF(out_data->return_msg,
               "%s v%d.%d\rColour looks with strength control, toning, fade, vignette and grain.",
               MB_NAME,
               MAJOR_VERSION,
               MINOR_VERSION);
    return PF_Err_NONE;
}

static PF_Err GlobalSetup(PF_InData* in_data, PF_OutData* out_data, PF_ParamDef* params[], PF_LayerDef* output)
{
    out_data->my_version = PF_VERSION(MAJOR_VERSION, MINOR_VERSION, BUG_VERSION, STAGE_VERSION, BUILD_VERSION);
    // NON_PARAM_VARY is the worst case (animated grain); QueryDynamicFlags clears it when grain is off.
    out_data->out_flags = PF_OutFlag_DEEP_COLOR_AWARE | PF_OutFlag_I_DO_DIALOG | PF_OutFlag_NON_PARAM_VARY |
                          PF_OutFlag_SEND_UPDATE_PARAMS_UI;
    out_data->out_flags2 = PF_OutFlag2_SUPPORTS_QUERY_DYNAMIC_FLAGS | PF_OutFlag2_PARAM_GROUP_START_COLLAPSED_FLAG |
                           PF_OutFlag2_SUPPORTS_SMART_RENDER | PF_OutFlag2_FLOAT_COLOR_AWARE |
                           PF_OutFlag2_SUPPORTS_THREADED_RENDERING;
    MakiUI_Register(in_data, MB_NAME);
    return PF_Err_NONE;
}

// "Options..." in Effect Controls opens the Makimood Looks panel.
static PF_Err DoDialog(PF_InData* in_data, PF_OutData* out_data, PF_ParamDef* params[], PF_LayerDef* output)
{
    static const char kScript[] =
        "(function(){var id=app.findMenuCommandId('Makimood Looks');"
        "if(id){app.executeCommand(id);return 'ok';}return 'missing';})()";
    static const char kHint[] = "Open Window > Extensions > Makimood Looks";

    AEGP_SuiteHandler suites(in_data->pica_basicP);
    AEGP_MemHandle resultH = NULL, errorH = NULL;
    A_Err err = suites.UtilitySuite6()->AEGP_ExecuteScript(0, kScript, TRUE, &resultH, &errorH);

    bool opened = false;
    if (!err && resultH)
    {
        void* text = NULL;
        suites.MemorySuite1()->AEGP_LockMemHandle(resultH, &text);
        opened = text && std::strcmp(static_cast<const char*>(text), "ok") == 0;
        suites.MemorySuite1()->AEGP_UnlockMemHandle(resultH);
    }
    if (resultH)
        suites.MemorySuite1()->AEGP_FreeMemHandle(resultH);
    if (errorH)
        suites.MemorySuite1()->AEGP_FreeMemHandle(errorH);

    if (!opened)
    {
        PF_STRCPY(out_data->return_msg, kHint);
        out_data->out_flags |= PF_OutFlag_DISPLAY_ERROR_MESSAGE;
    }
    return PF_Err_NONE;
}

static PF_Err ParamsSetup(PF_InData* in_data, PF_OutData* out_data, PF_ParamDef* params[], PF_LayerDef* output)
{
    PF_Err err = PF_Err_NONE;
    PF_ParamDef def;
    const auto PCT = PF_ValueDisplayFlag_PERCENT;

    PF_ADD_POPUPX(MAKIUI_NAME, MakiUI_NUM_CHOICES, MakiUI_FULL, MAKIUI_CHOICES, MAKIUI_FLAGS, UI_DISK_ID);

    AEFX_CLR_STRUCT(def);
    PF_ADD_POPUP("Look", kNumLooks, kDefaultLook, LOOK_NAMES, LOOK_DISK_ID);
    PF_ADD_FLOAT_SLIDERX("Strength", 0, 200, 0, 100, 100, PF_Precision_TENTHS, PCT, 0, STRENGTH_DISK_ID);

    PF_ADD_FLOAT_SLIDERX("Exposure", -5, 5, -3, 3, 0, PF_Precision_HUNDREDTHS, 0, 0, EXPOSURE_DISK_ID);
    PF_ADD_FLOAT_SLIDERX("Contrast", 0, 300, 0, 200, 100, PF_Precision_TENTHS, PCT, 0, CONTRAST_DISK_ID);
    PF_ADD_FLOAT_SLIDERX("Saturation", 0, 300, 0, 200, 100, PF_Precision_TENTHS, PCT, 0, SATURATION_DISK_ID);
    PF_ADD_FLOAT_SLIDERX("Temperature", -100, 100, -100, 100, 0, PF_Precision_TENTHS, 0, 0, TEMPERATURE_DISK_ID);
    PF_ADD_FLOAT_SLIDERX("Tint", -100, 100, -100, 100, 0, PF_Precision_TENTHS, 0, 0, TINT_DISK_ID);

    AEFX_CLR_STRUCT(def);
    PF_ADD_COLOR("Shadows Tone", 40, 110, 255, SHADOW_COLOR_DISK_ID);
    PF_ADD_FLOAT_SLIDERX("Shadows Tone Amount", 0, 100, 0, 100, 0, PF_Precision_TENTHS, PCT, 0, SHADOW_AMOUNT_DISK_ID);
    AEFX_CLR_STRUCT(def);
    PF_ADD_COLOR("Highlights Tone", 255, 170, 80, HIGHLIGHT_COLOR_DISK_ID);
    PF_ADD_FLOAT_SLIDERX(
        "Highlights Tone Amount", 0, 100, 0, 100, 0, PF_Precision_TENTHS, PCT, 0, HIGHLIGHT_AMOUNT_DISK_ID);

    PF_ADD_FLOAT_SLIDERX("Fade", 0, 100, 0, 100, 0, PF_Precision_TENTHS, PCT, 0, FADE_DISK_ID);
    PF_ADD_FLOAT_SLIDERX("Highlight Rolloff", 0, 200, 0, 100, 0, PF_Precision_TENTHS, PCT, 0, ROLLOFF_DISK_ID);

    PF_ADD_FLOAT_SLIDERX("Vignette", -100, 100, -100, 100, 0, PF_Precision_TENTHS, PCT, 0, VIGNETTE_DISK_ID);
    PF_ADD_FLOAT_SLIDERX("Vignette Size", 10, 200, 10, 200, 100, PF_Precision_TENTHS, PCT, 0, VIGNETTE_SIZE_DISK_ID);
    PF_ADD_FLOAT_SLIDERX(
        "Vignette Softness", 1, 100, 1, 100, 50, PF_Precision_TENTHS, PCT, 0, VIGNETTE_SOFTNESS_DISK_ID);

    PF_ADD_FLOAT_SLIDERX("Grain", 0, 100, 0, 100, 0, PF_Precision_TENTHS, PCT, 0, GRAIN_DISK_ID);

    // Names here are also how the Moodbox Looks panel finds these params — keep them in sync.
    static const char* kRanges[kWheelRanges] = {"Shadows", "Midtones", "Highlights"};
    static const char* kAxes[3] = {"X", "Y", "Level"};
    char name[PF_MAX_EFFECT_PARAM_NAME_LEN + 1];

    PF_ADD_TOPICX("Color Wheels", PF_ParamFlag_START_COLLAPSED, WHEELS_TOPIC_DISK_ID);
    for (int r = 0; r < kWheelRanges; r++)
    {
        for (int k = 0; k < 3; k++)
        {
            PF_SPRINTF(name, "%s %s", kRanges[r], kAxes[k]);
            PF_ADD_FLOAT_SLIDERX(name, -100, 100, -100, 100, 0, PF_Precision_TENTHS, 0, 0, WHEEL_FIRST_DISK_ID + r * 3 + k);
        }
    }
    AEFX_CLR_STRUCT(def);
    PF_END_TOPIC(WHEELS_TOPIC_END_DISK_ID);

    static const char* kCurves[kCurveCount] = {"RGB", "Red", "Green", "Blue"};
    PF_ADD_TOPICX("Curves", PF_ParamFlag_START_COLLAPSED, CURVES_TOPIC_DISK_ID);
    for (int c = 0; c < kCurveCount; c++)
    {
        for (int k = 0; k < kCurvePoints; k++)
        {
            int x = k * 100 / (kCurvePoints - 1);
            PF_SPRINTF(name, "%s %d", kCurves[c], x);
            PF_ADD_FLOAT_SLIDERX(name, -50, 150, 0, 100, x, PF_Precision_TENTHS, 0, 0, CURVE_FIRST_DISK_ID + c * kCurvePoints + k);
        }
    }
    AEFX_CLR_STRUCT(def);
    PF_END_TOPIC(CURVES_TOPIC_END_DISK_ID);

    out_data->num_params = MB_NUM_PARAMS;
    return err;
}

static PF_Err QueryDynamicFlags(PF_InData* in_data, PF_OutData* out_data, PF_ParamDef* params[], void* extra)
{
    PF_Err err = PF_Err_NONE, err2 = PF_Err_NONE;
    PF_ParamDef grain;
    ERR(Checkout(in_data, MB_GRAIN, &grain));
    if (!err)
    {
        // Grain changes every frame even when nothing else does.
        if (grain.u.fs_d.value > 0)
            out_data->out_flags |= PF_OutFlag_NON_PARAM_VARY;
        else
            out_data->out_flags &= ~PF_OutFlag_NON_PARAM_VARY;
    }
    ERR2(PF_CHECKIN_PARAM(in_data, &grain));
    return err;
}

static PF_Err PreRender(PF_InData* in_data, PF_OutData* out_data, PF_PreRenderExtra* extra)
{
    PF_Err err = PF_Err_NONE;
    PF_RenderRequest req = extra->input->output_request;
    PF_CheckoutResult in_result;

    ERR(extra->cb->checkout_layer(in_data->effect_ref,
                                  MB_INPUT,
                                  MB_INPUT,
                                  &req,
                                  in_data->current_time,
                                  in_data->time_step,
                                  in_data->time_scale,
                                  &in_result));
    if (err)
        return err;

    UnionLRect(&in_result.result_rect, &extra->output->result_rect);
    UnionLRect(&in_result.max_result_rect, &extra->output->max_result_rect);

    MoodFrame* frame = new MoodFrame;
    frame->out_rect = extra->output->result_rect;
    frame->layer_rect = in_result.max_result_rect;
    extra->output->pre_render_data = frame;
    extra->output->delete_pre_render_data_func = DeleteFrame;
    return err;
}

static PF_Err SmartRender(PF_InData* in_data, PF_OutData* out_data, PF_SmartRenderExtra* extra)
{
    PF_Err err = PF_Err_NONE, err2 = PF_Err_NONE;
    PF_EffectWorld *inputP = NULL, *outputP = NULL;
    const MoodFrame* frame = reinterpret_cast<const MoodFrame*>(extra->input->pre_render_data);

    ERR(extra->cb->checkout_layer_pixels(in_data->effect_ref, MB_INPUT, &inputP));
    ERR(extra->cb->checkout_output(in_data->effect_ref, &outputP));
    if (err || !inputP || !outputP || !frame)
        return err;

    auto isGroupMarker = [](A_long i) {
        return i == MB_WHEELS_START || i == MB_WHEELS_END || i == MB_CURVES_START || i == MB_CURVES_END;
    };

    PF_ParamDef p[MB_NUM_PARAMS];
    for (A_long i = 1; i < MB_NUM_PARAMS; i++)
        if (!isGroupMarker(i))
            ERR(Checkout(in_data, i, &p[i]));

    if (!err)
    {
        UserParams u;
        u.look = p[MB_LOOK].u.pd.value;
        u.strength = Percent(p[MB_STRENGTH]);
        u.exposure = static_cast<float>(p[MB_EXPOSURE].u.fs_d.value);
        u.contrast = Percent(p[MB_CONTRAST]);
        u.saturation = Percent(p[MB_SATURATION]);
        u.temperature = Percent(p[MB_TEMPERATURE]);
        u.tint = Percent(p[MB_TINT]);
        ColorOf(p[MB_SHADOW_COLOR], u.shadowColor);
        u.shadowAmount = Percent(p[MB_SHADOW_AMOUNT]);
        ColorOf(p[MB_HIGHLIGHT_COLOR], u.highColor);
        u.highAmount = Percent(p[MB_HIGHLIGHT_AMOUNT]);
        u.fade = Percent(p[MB_FADE]);
        u.rolloff = Percent(p[MB_ROLLOFF]);
        u.vignette = Percent(p[MB_VIGNETTE]);
        u.vignetteSize = Percent(p[MB_VIGNETTE_SIZE]);
        u.vignetteSoftness = Percent(p[MB_VIGNETTE_SOFTNESS]);
        u.grain = Percent(p[MB_GRAIN]);
        for (int r = 0; r < kWheelRanges; r++)
            for (int k = 0; k < 3; k++)
                u.wheels[r][k] = Percent(p[MB_WHEEL_FIRST + r * 3 + k]);
        for (int c = 0; c < kCurveCount; c++)
            for (int k = 0; k < kCurvePoints; k++)
                u.curves[c][k] = Percent(p[MB_CURVE_FIRST + c * kCurvePoints + k]);
        Grading g = Resolve(u);

        int32_t frameIndex = in_data->time_step ? static_cast<int32_t>(in_data->current_time / in_data->time_step) : 0;

        PF_PixelFormat format = PF_PixelFormat_INVALID;
        {
            AEFX_SuiteScoper<PF_WorldSuite2> worldSuite(in_data, kPFWorldSuite, kPFWorldSuiteVersion2, out_data);
            ERR(worldSuite->PF_GetPixelFormat(inputP, &format));
        }
        if (!err)
        {
            try
            {
                switch (format)
                {
                case PF_PixelFormat_ARGB128:
                    Process<PF_PixelFloat>(g, inputP, outputP, *frame, frameIndex);
                    break;
                case PF_PixelFormat_ARGB64:
                    Process<PF_Pixel16>(g, inputP, outputP, *frame, frameIndex);
                    break;
                case PF_PixelFormat_ARGB32:
                    Process<PF_Pixel8>(g, inputP, outputP, *frame, frameIndex);
                    break;
                default:
                    err = PF_Err_BAD_CALLBACK_PARAM;
                    break;
                }
            }
            catch (const std::bad_alloc&)
            {
                err = PF_Err_OUT_OF_MEMORY;
            }
        }
    }

    for (A_long i = 1; i < MB_NUM_PARAMS; i++)
        if (!isGroupMarker(i))
            ERR2(PF_CHECKIN_PARAM(in_data, &p[i]));
    return err;
}

extern "C" DllExport PF_Err PluginDataEntryFunction2(PF_PluginDataPtr inPtr,
                                                     PF_PluginDataCB2 inPluginDataCallBackPtr,
                                                     SPBasicSuite* inSPBasicSuitePtr,
                                                     const char* inHostName,
                                                     const char* inHostVersion)
{
    // The registration macro assigns to a local named `result`.
    PF_Err result = PF_Err_INVALID_CALLBACK;
    result = PF_REGISTER_EFFECT_EXT2(inPtr,
                                     inPluginDataCallBackPtr,
                                     MB_NAME,
                                     MB_MATCH_NAME,
                                     MB_CATEGORY,
                                     AE_RESERVED_INFO,
                                     "EffectMain",
                                     MB_SUPPORT_URL);
    return result;
}

// Minimal keeps only Look and Strength; everything else lives in the Makimood Looks window (Options...).
static void UpdateInterface(PF_InData* in_data, PF_ParamDef* params[])
{
    const bool minimal = params[MB_UI]->u.pd.value == MakiUI_MINIMAL;
    bool hidden[MB_NUM_PARAMS] = {};
    for (int i = MB_UI + 1; i < MB_NUM_PARAMS; ++i)
        hidden[i] = minimal && i != MB_LOOK && i != MB_STRENGTH;
    MakiUI_Apply(in_data, hidden, MB_NUM_PARAMS);
}

PF_Err EffectMain(
    PF_Cmd cmd, PF_InData* in_data, PF_OutData* out_data, PF_ParamDef* params[], PF_LayerDef* output, void* extra)
{
    PF_Err err = PF_Err_NONE;
    try
    {
        switch (cmd)
        {
        case PF_Cmd_ABOUT:
            err = About(in_data, out_data, params, output);
            break;
        case PF_Cmd_GLOBAL_SETUP:
            err = GlobalSetup(in_data, out_data, params, output);
            break;
        case PF_Cmd_PARAMS_SETUP:
            err = ParamsSetup(in_data, out_data, params, output);
            break;
        case PF_Cmd_DO_DIALOG:
            err = DoDialog(in_data, out_data, params, output);
            break;
        case PF_Cmd_QUERY_DYNAMIC_FLAGS:
            err = QueryDynamicFlags(in_data, out_data, params, extra);
            break;
        case PF_Cmd_UPDATE_PARAMS_UI:
        case PF_Cmd_USER_CHANGED_PARAM:
            UpdateInterface(in_data, params);
            break;
        case PF_Cmd_SMART_PRE_RENDER:
            err = PreRender(in_data, out_data, reinterpret_cast<PF_PreRenderExtra*>(extra));
            break;
        case PF_Cmd_SMART_RENDER:
            err = SmartRender(in_data, out_data, reinterpret_cast<PF_SmartRenderExtra*>(extra));
            break;
        }
    }
    catch (PF_Err& thrown_err)
    {
        err = thrown_err;
    }
    return err;
}
