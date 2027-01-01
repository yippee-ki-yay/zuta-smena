// The small things on house fronts, see tools/front-pieces.mts. Render and
// cloth look like those of the houses; the rest are plain finishes.
import super::common::{Surface, settings, local_map, clamp_sampler, city_surface, repeat_sampler};
import super::building::shade_building;

fn shade_fitting(s: ptr<function, Surface>) {
    let c = (*s).kind;
    if c == 0.0 || c == 67.0 { shade_building(s); return; }
    let wet = settings.rain * (0.15 + 0.6 * max(0.0, (*s).normal.y));
    // Dust lies on top, and dirt runs down: a slow pattern over the metres.
    let p = (*s).world;
    let grime = textureSampleGrad(city_surface, repeat_sampler, vec2(p.x + p.z, p.y * 0.35) * 0.9, 8,
        vec2((*s).world_dx.x + (*s).world_dx.z, (*s).world_dx.y * 0.35) * 0.9,
        vec2((*s).world_dy.x + (*s).world_dy.z, (*s).world_dy.y * 0.35) * 0.9).b;
    let worn = 0.8 + 0.34 * smoothstep(0.45, 0.95, grime);
    (*s).shine = 0.6;
    if c == 25.0 {
        (*s).color *= textureSampleGrad(local_map, clamp_sampler, (*s).tex, (*s).tex_dx, (*s).tex_dy).rgb;
        (*s).rough = 0.55;
    } else if c == 27.0 {
        // Milk glass over a small lamp.
        (*s).emissive = (*s).color * settings.night * 2.6;
        (*s).color *= 0.7;
        (*s).rough = 0.35;
    } else if c == 30.0 {
        // Zinc: dull, a little metal.
        (*s).rough = 0.56 + 0.16 * grime;
        (*s).metal = 0.25;
        (*s).color *= worn;
    } else if c == 26.0 {
        (*s).rough = 0.52;
        (*s).color *= worn * mix(0.84, 1.0, saturate(0.5 + 0.5 * (*s).normal.y + 0.4 * abs((*s).normal.z + (*s).normal.x)));
    } else if c == 14.0 {
        // Holes and slots. Nothing shines in them.
        (*s).color *= 0.6;
        (*s).rough = 0.9;
        (*s).shine = 0.2;
    } else {
        (*s).rough = 0.5;
        (*s).color *= worn;
    }
    (*s).rough = clamp((*s).rough * (1.0 - wet * 0.45), 0.12, 1.0);
    (*s).color *= 1.0 - wet * 0.18;
}
