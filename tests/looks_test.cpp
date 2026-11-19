// Renders a synthetic test card through every look and writes a contact sheet (BMP).
// Build/run: tests\run_looks_test.ps1

#include "../Moodbox.cpp"

#include <cstdio>
#include <string>

namespace
{

const int TW = 240, TH = 150, COLS = 4, LABEL = 0;

// Sky gradient, warm "sun", grey ramp, hue bars and a skin-tone patch.
PF_Pixel8 TestCard(int x, int y)
{
    float u = x / float(TW - 1), v = y / float(TH - 1);
    float r, g, b;
    if (v < 0.55f)
    {
        float t = v / 0.55f;
        r = Lerp(0.25f, 0.85f, t);
        g = Lerp(0.45f, 0.75f, t);
        b = Lerp(0.85f, 0.7f, t);
        float dx = u - 0.75f, dy = v - 0.3f, d = std::sqrt(dx * dx + dy * dy);
        float sun = Clamp(1.0f - d / 0.18f, 0.0f, 1.0f);
        r = Lerp(r, 1.0f, sun);
        g = Lerp(g, 0.92f, sun);
        b = Lerp(b, 0.7f, sun);
        if (u < 0.3f && v > 0.15f && v < 0.5f) { r = 0.87f; g = 0.67f; b = 0.55f; } // skin
    }
    else if (v < 0.75f)
    {
        r = g = b = u; // grey ramp
    }
    else
    {
        float hue = u * 6.0f;
        int i = int(hue) % 6;
        float f = hue - std::floor(hue);
        float c[6][3] = {{1, f, 0}, {1 - f, 1, 0}, {0, 1, f}, {0, 1 - f, 1}, {f, 0, 1}, {1, 0, 1 - f}};
        r = c[i][0] * 0.85f; g = c[i][1] * 0.85f; b = c[i][2] * 0.85f;
    }
    PF_Pixel8 p;
    p.alpha = 255;
    p.red = A_u_char(r * 255 + 0.5f);
    p.green = A_u_char(g * 255 + 0.5f);
    p.blue = A_u_char(b * 255 + 0.5f);
    return p;
}

void WriteBmp(const char* path, int w, int h, const std::vector<PF_Pixel8>& px)
{
    int rowBytes = (w * 3 + 3) & ~3;
    int dataSize = rowBytes * h;
    unsigned char hdr[54] = {'B', 'M'};
    auto put32 = [&](int off, int v) { for (int i = 0; i < 4; i++) hdr[off + i] = (v >> (8 * i)) & 255; };
    put32(2, 54 + dataSize); put32(10, 54); put32(14, 40); put32(18, w); put32(22, h);
    hdr[26] = 1; hdr[28] = 24; put32(34, dataSize);
    FILE* f = std::fopen(path, "wb");
    std::fwrite(hdr, 1, 54, f);
    std::vector<unsigned char> row(rowBytes, 0);
    for (int y = h - 1; y >= 0; y--)
    {
        for (int x = 0; x < w; x++)
        {
            const PF_Pixel8& p = px[size_t(y) * w + x];
            row[x * 3] = p.blue; row[x * 3 + 1] = p.green; row[x * 3 + 2] = p.red;
        }
        std::fwrite(row.data(), 1, rowBytes, f);
    }
    std::fclose(f);
}

} // namespace

int main(int argc, char** argv)
{
    const int rows = (kNumLooks + COLS - 1) / COLS;
    const int gap = 4;
    const int W = COLS * TW + (COLS + 1) * gap, H = rows * TH + (rows + 1) * gap;
    std::vector<PF_Pixel8> sheet(size_t(W) * H, PF_Pixel8{255, 30, 30, 30});

    std::vector<PF_Pixel8> src(size_t(TW) * TH), dst(src.size());
    for (int y = 0; y < TH; y++)
        for (int x = 0; x < TW; x++)
            src[size_t(y) * TW + x] = TestCard(x, y);

    PF_EffectWorld inW = {}, outW = {};
    inW.width = outW.width = TW;
    inW.height = outW.height = TH;
    inW.rowbytes = outW.rowbytes = TW * sizeof(PF_Pixel8);
    inW.data = reinterpret_cast<PF_PixelPtr>(src.data());
    outW.data = reinterpret_cast<PF_PixelPtr>(dst.data());
    MoodFrame frame;
    frame.out_rect = {0, 0, TW, TH};
    frame.layer_rect = frame.out_rect;

    for (int look = 0; look < kNumLooks; look++)
    {
        UserParams u = {};
        u.look = look + 1;
        u.strength = 1; u.contrast = 1; u.saturation = 1;
        u.vignetteSize = 1; u.vignetteSoftness = 0.5f;
        for (int c = 0; c < kCurveCount; c++)
            for (int k = 0; k < kCurvePoints; k++)
                u.curves[c][k] = k / float(kCurvePoints - 1); // identity
        Process<PF_Pixel8>(Resolve(u), &inW, &outW, frame, 0);

        int ox = gap + (look % COLS) * (TW + gap), oy = gap + (look / COLS) * (TH + gap);
        for (int y = 0; y < TH; y++)
            for (int x = 0; x < TW; x++)
                sheet[size_t(oy + y) * W + ox + x] = dst[size_t(y) * TW + x];
    }

    const char* out = argc > 1 ? argv[1] : "looks.bmp";
    WriteBmp(out, W, H, sheet);
    std::printf("Wrote %s (%dx%d), order: %s\n", out, W, H, LOOK_NAMES);
    return 0;
}
