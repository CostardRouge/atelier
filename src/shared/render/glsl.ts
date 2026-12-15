/**
 * The GLSL every pass shares — ONE source for each formula.
 *
 * `lut-gl.ts` and the render core's cube node both grade through a 3D LUT, and
 * two copies of that lookup is precisely how a preview and an export come to
 * disagree (`media-pipeline.md` already says the GLSL and `interpolate.ts` MUST
 * agree; a third implementation would be a third thing to keep in step). So the
 * lookup lives here as a string, included by both, and
 * `scripts/check-shader.mjs` compiles it against the pure module.
 *
 * Not a shader on its own: a chunk. A pass assembles `GLSL_VERSION`, its own
 * uniforms, the chunks it needs and a `main`.
 */

import { TONE_EXT_K } from '../develop/develop';

export const GLSL_VERSION = '#version 300 es';

/** The full-screen quad's vertex shader. `u_flipY` is the ImageBitmap rule. */
export const VERTEX_SRC = `${GLSL_VERSION}
in vec2 a_pos;
// 1.0 when the source texture was uploaded in image order (an ImageBitmap,
// whose orientation is fixed at creation — UNPACK_FLIP_Y_WEBGL is IGNORED
// for it per spec), 0.0 for sources the flag really flips (video, canvas).
uniform float u_flipY;
out vec2 v_uv;
void main() {
  // a_pos spans the [-1,1] clip-space quad; derive [0,1] UVs from it.
  v_uv = a_pos * 0.5 + 0.5;
  v_uv.y = mix(v_uv.y, 1.0 - v_uv.y, u_flipY);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

/**
 * IMAGE coordinates, for a pass that cares WHERE a pixel is.
 *
 * `v_uv` is a TEXTURE coordinate, and which way its y runs relative to the
 * picture is NOT constant: the vertex shader flips for an `ImageBitmap` and
 * not for a canvas, so the same shader sees the two sources upside down from
 * each other. A colour pass never notices, and a radial one (the lens) is
 * symmetric about the centre and does not care either — but a keystone, a mask
 * or anything else that asks "how far down the frame am I" is wrong for one of
 * the two source kinds unless it converts.
 *
 * `u_flipY` is the vertex shader's own uniform; a program has ONE location for
 * a name, so declaring it here reads the very value the graph already sets.
 *
 * The map is its own inverse, so the same call takes a computed image point
 * back to a texture coordinate to sample at.
 *
 * Measured, not reasoned: a marker in a known corner turned 90 degrees landed
 * at the matrix's prediction for a canvas and at its y-negation for a bitmap.
 * `scripts/check-render.mjs` now runs every geometry check on BOTH.
 */
export const IMAGE_UV = `
uniform float u_flipY;
vec2 imageUv(vec2 uv) { return vec2(uv.x, mix(1.0 - uv.y, uv.y, u_flipY)); }
`;

/**
 * The sRGB transfer, both ways, for a pass that must work on LIGHT.
 *
 * The values crossing the graph are sRGB-ENCODED (`render-core.md`); a gain
 * on light — vignetting, an exposure — multiplied into the encoded value is a
 * different, tone-dependent correction: ×1.8 on a dark corner is ×3 on its
 * light. So such a pass decodes, multiplies and encodes inside itself, with
 * the same piecewise curve `lut/transfer.ts` holds (the toe kept — a bare
 * 2.2 power blocks the shadows). Above white the power extends unclamped, so
 * float16 headroom survives; below black the toe's slope is mirrored, so a
 * negative overshoot comes back where it went in.
 */
export const SRGB_TRANSFER = `
vec3 srgbToLinear(vec3 c) {
  vec3 a = abs(c);
  vec3 lin = mix(pow((a + 0.055) / 1.055, vec3(2.4)), a / 12.92, lessThanEqual(a, vec3(0.04045)));
  return sign(c) * lin;
}
vec3 linearToSrgb(vec3 c) {
  vec3 a = abs(c);
  vec3 enc = mix(1.055 * pow(a, vec3(1.0 / 2.4)) - 0.055, a * 12.92, lessThanEqual(a, vec3(0.04045 / 12.92)));
  return sign(c) * enc;
}
`;

/**
 * The uniforms a LUT lookup reads. Declared apart from the functions so a pass
 * can put its own uniforms beside them without a name clash.
 */
export const LUT_UNIFORMS = `
uniform sampler3D u_lut;
uniform bool u_hasLut;
uniform float u_lutSize;
uniform bool u_tetra;    // tetrahedral lookup instead of hardware trilinear
uniform float u_intensity; // LUT strength: 0 = original, 1 = full, >1 over-applied
uniform vec3 u_domainMin;  // the cube's DOMAIN_MIN, (0,0,0) unless declared
uniform vec3 u_domainMax;  // the cube's DOMAIN_MAX, (1,1,1) unless declared
// The develop's HEAD (CubeHead), run per pixel before the lattice; all off by
// default, so a cube with no head is looked up exactly as it always was.
uniform bool u_hasHead;
uniform float u_headGain;
uniform bool u_headHasMatrix;
uniform mat3 u_headMatrix;
uniform vec3 u_headGains;
uniform bool u_headTone;
uniform float u_headToneTop; // the tone table's domain (CubeHead.toneTop)
uniform bool u_headLuma;
uniform bool u_headChannels;
uniform float u_headSat;
uniform float u_headVib;
uniform vec3 u_headLum;       // the luminance weights of the head's gamut (CubeHead.lum)
uniform bool u_headBase;      // a RAW's base curve applied per channel (CubeHead.base)
uniform float u_headBaseTop;  // its table's domain (CubeHead.baseTop)
uniform sampler2D u_headTables; // R32F, tableSize × 6 rows: tone, luma, red, green, blue, base
uniform float u_headTableSize;
`;

/**
 * The develop's head, per pixel — the GLSL twin of `developLinear`'s first
 * stages (`develop/develop-head.ts` says why they left the cube). Every step
 * mirrors the TypeScript line by line, on the encoded input the lattice would
 * have taken, in linear light, and hands back an encoded value in [0,1] as
 * `developStage` does — through `clipToDisplay`'s rule, a colour yielding
 * before its brightness; the render gate holds it to the CPU on a RAW's dark
 * pixels and on its headroom. Private names, so a pass that also includes
 * `SRGB_TRANSFER` compiles.
 */
export const HEAD_APPLY = `
float _headToLinear(float c) { return c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4); }
float _headToSrgb(float c) { return c <= 0.0031308 ? c * 12.92 : 1.055 * pow(c, 1.0 / 2.4) - 0.055; }
/** The tone curve's domain: the sRGB encode to white, a log of \`TONE_EXT_K\` per stop above it (\`encodeTone\`). */
float _headEncodeTone(float Y) { return Y <= 1.0 ? _headToSrgb(Y) : 1.0 + ${TONE_EXT_K.toFixed(4)} * log2(Y); }
/** One table, read linearly between its entries — what a 1D curve costs. */
float _headTable(int row, float x) {
  float p = clamp(x, 0.0, 1.0) * (u_headTableSize - 1.0);
  int i = int(floor(p));
  int j = min(i + 1, int(u_headTableSize) - 1);
  float a = texelFetch(u_headTables, ivec2(i, row), 0).r;
  float b = texelFetch(u_headTables, ivec2(j, row), 0).r;
  return mix(a, b, p - float(i));
}
vec3 applyHead(vec3 enc) {
  vec3 c = clamp(enc, 0.0, 1.0);
  vec3 lin = vec3(_headToLinear(c.r), _headToLinear(c.g), _headToLinear(c.b)) * u_headGain;
  if (u_headHasMatrix) lin = max(u_headMatrix * lin, vec3(0.0));
  lin *= u_headGains;
  // A base curve applied PER CHANNEL: the brightest and the darkest channel
  // through its table, the middle one put back between them — the hue kept.
  if (u_headBase) {
    float mx = max(lin.r, max(lin.g, lin.b));
    if (mx > 0.0) {
      float mn = min(lin.r, min(lin.g, lin.b));
      float top = _headTable(5, _headEncodeTone(mx) / u_headBaseTop);
      if (mx > mn) {
        float bottom = _headTable(5, _headEncodeTone(mn) / u_headBaseTop);
        lin = vec3(bottom) + (lin - vec3(mn)) * ((top - bottom) / (mx - mn));
      } else {
        lin = vec3(top);
      }
    }
  }
  // The tone curve as ONE ratio over luminance, so a grey stays grey — read
  // on the extended domain, where a RAW's headroom is a number the shoulder
  // brings under white.
  if (u_headTone) {
    float Y = dot(lin, u_headLum);
    if (Y > 0.0) lin *= _headTable(0, _headEncodeTone(Y) / u_headToneTop) / Y;
  }
  if (u_headLuma) {
    float Y = dot(lin, u_headLum);
    if (Y > 0.0) {
      float Yc = min(Y, 1.0);
      lin *= _headTable(1, _headToSrgb(Yc)) / Yc;
    }
  }
  // Levels and the per-channel curves, on encoded values; a channel the map
  // leaves alone keeps its LINEAR value, so headroom survives a curve that
  // does not reach it.
  if (u_headChannels) {
    for (int k = 0; k < 3; k += 1) {
      float e = _headToSrgb(min(lin[k], 1.0));
      float o = _headTable(2 + k, e);
      if (abs(o - e) > 1e-6) lin[k] = _headToLinear(o);
    }
  }
  if (u_headSat != 0.0 || u_headVib != 0.0) {
    float Y2 = dot(lin, u_headLum);
    float amount = u_headSat / 100.0;
    if (u_headVib != 0.0) {
      float mx = max(lin.r, max(lin.g, lin.b));
      float mn = min(lin.r, min(lin.g, lin.b));
      float sat = mx > 0.0 ? (mx - mn) / mx : 0.0;
      amount += (u_headVib / 100.0) * (1.0 - sat);
    }
    if (amount != 0.0) lin = max(Y2 + (lin - Y2) * (1.0 + amount), vec3(0.0));
  }
  // What the display cannot show (clipToDisplay): the hue kept, a blend on
  // that hue line between the pixel SCALED under white (its colour kept) and
  // the pixel pulled toward the grey of its luminance (its brightness kept),
  // weighted toward the latter far past white and near grey.
  float mx = max(lin.r, max(lin.g, lin.b));
  if (mx > 1.0) {
    float mn = min(lin.r, min(lin.g, lin.b));
    float Yd = dot(lin, u_headLum);
    vec3 kept = Yd >= 1.0 ? vec3(1.0) : Yd + (lin - Yd) * ((1.0 - Yd) / (mx - Yd));
    lin = mix(lin / mx, kept, max(mx - 1.0, mn) / mx);
  }
  vec3 top = clamp(lin, vec3(0.0), vec3(1.0));
  return vec3(_headToSrgb(top.r), _headToSrgb(top.g), _headToSrgb(top.b));
}
`;

/**
 * The lattice lookup, both paths. Lifted verbatim from `lut-gl.ts` when the
 * render core needed the same formula — the comments are load-bearing and are
 * kept with the code they explain.
 */
export const LUT_LOOKUP = `
${HEAD_APPLY}
/**
 * Map a colour onto the cube's declared input domain, exactly as
 * latticeCoords does in interpolate.ts — including its span==0 gives 0 rule.
 * Most cubes declare [0,1], for which this reduces to clamp(rgb, 0, 1) and
 * every render is unchanged; a cube with DOMAIN_MIN/DOMAIN_MAX would
 * otherwise be sampled here on the wrong axis while the CPU bake got it
 * right, so the same LUT rendered one way at full strength and another the
 * moment a slider moved.
 */
vec3 normalizeDomain(vec3 rgb) {
  vec3 span = u_domainMax - u_domainMin;
  // NB: not named 'flat' — that is a reserved interpolation qualifier in
  // GLSL ES 3.00 and the shader will not compile.
  bvec3 degenerate = equal(span, vec3(0.0));
  // Guard the divide BEFORE it happens: a zero span gives inf, and mix() with
  // a bvec selects rather than blends, so an inf would survive the select.
  vec3 safeSpan = mix(span, vec3(1.0), degenerate);
  return mix(clamp((rgb - u_domainMin) / safeSpan, 0.0, 1.0), vec3(0.0), degenerate);
}

/** One lattice point, with the index clamped like CLAMP_TO_EDGE. */
vec3 lutTexel(ivec3 c, int last) {
  return texelFetch(u_lut, clamp(c, ivec3(0), ivec3(last)), 0).rgb;
}

/**
 * Tetrahedral (Kasson): order the fractions to pick one of 6 tetrahedra, then
 * interpolate from its 4 vertices. All six share the c000->c111 edge — the
 * neutral axis — so a grey interpolates between two greys and stays grey.
 */
vec3 lookupTetrahedral(vec3 rgb) {
  int last = int(u_lutSize) - 1;
  vec3 p = normalizeDomain(rgb) * float(last);
  vec3 base = floor(p);
  vec3 f = p - base;
  ivec3 i0 = ivec3(base);

  vec3 c000 = lutTexel(i0 + ivec3(0, 0, 0), last);
  vec3 c100 = lutTexel(i0 + ivec3(1, 0, 0), last);
  vec3 c010 = lutTexel(i0 + ivec3(0, 1, 0), last);
  vec3 c110 = lutTexel(i0 + ivec3(1, 1, 0), last);
  vec3 c001 = lutTexel(i0 + ivec3(0, 0, 1), last);
  vec3 c101 = lutTexel(i0 + ivec3(1, 0, 1), last);
  vec3 c011 = lutTexel(i0 + ivec3(0, 1, 1), last);
  vec3 c111 = lutTexel(i0 + ivec3(1, 1, 1), last);

  if (f.r > f.g) {
    if (f.g > f.b) {
      return c000 + (c100 - c000) * f.r + (c110 - c100) * f.g + (c111 - c110) * f.b;
    } else if (f.r > f.b) {
      return c000 + (c100 - c000) * f.r + (c111 - c101) * f.g + (c101 - c100) * f.b;
    }
    return c000 + (c101 - c001) * f.r + (c111 - c101) * f.g + (c001 - c000) * f.b;
  }
  if (f.b > f.g) {
    return c000 + (c111 - c011) * f.r + (c011 - c001) * f.g + (c001 - c000) * f.b;
  } else if (f.b > f.r) {
    return c000 + (c111 - c011) * f.r + (c010 - c000) * f.g + (c011 - c010) * f.b;
  }
  return c000 + (c110 - c010) * f.r + (c010 - c000) * f.g + (c111 - c110) * f.b;
}

/** The graded colour: the look, mixed toward by intensity. */
vec3 gradeThroughLut(vec3 rgb) {
  if (!u_hasLut) return rgb;
  // The head first, per pixel; the lattice reads what it hands over.
  vec3 headed = u_hasHead ? applyHead(rgb) : rgb;
  vec3 looked;
  if (u_tetra) {
    looked = lookupTetrahedral(headed);
  } else {
    // Map the domain-normalized value onto the texel centres so the edges
    // of the cube aren't clipped: scale = (N-1)/N, offset = 0.5/N. The
    // domain step composes BEFORE this one — swapping them is the one way
    // to get this subtly wrong.
    float scale = (u_lutSize - 1.0) / u_lutSize;
    float offset = 0.5 / u_lutSize;
    vec3 coord = normalizeDomain(headed) * scale + offset;
    looked = texture(u_lut, coord).rgb;
  }
  // Blend toward the look. >1 extrapolates past it (stronger than the LUT
  // itself); an 8-bit target clamps any overshoot on write, a float16 one
  // keeps it for a later pass.
  return mix(rgb, looked, u_intensity);
}
`;
