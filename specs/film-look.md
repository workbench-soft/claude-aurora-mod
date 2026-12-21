# Film look

## One-pager

- **What** both views and the flight demo get a softer picture, like a film frame.
- **Air** far land and far trees fade into the sky's colour sooner. A thin haze drifts in the valleys on clear days too.
- **Light** the sun's glow spills over the land around it. In the fixed view the bright sky also glows softly over the ridgelines.
- **Grade** the last step of each picture lifts the blacks, eases the whites, cools the shadows, warms the lights and darkens the corners.
- **Limits** the chat text stays easy to read: the grade lowers the whites and adds no bright wash in the middle.

## What it does for the person

The backdrop reads as a photo taken through air. The mountains stand in haze,
the corners fall off, and bright clouds no longer glare behind the chat.

## How it works: modules, files, data

- **Engine** `shader/film.ts` and `shader-fixed/film.ts`. `grade` takes the finished colour of a pixel and returns the graded one.
- **Glare** `grade` adds the sun's colour around the sun's direction, as a screen blend, so it can't burn out.
- **Tone** whites ease down by `c / (1 + 0.12 c²)`. Blacks lift by 2 % toward the haze colour. Shadows get a cool tint and lights a warm one.
- **Vignette** the corners darken by up to a quarter. The middle is untouched.
- **Haze by distance** `landlight.ts` and `pinelight.ts` in both folders use a stronger haze term and a wider mist veil at the foot of the range.
- **Valley haze** `fog.ts` keeps a floor under the day's fog amount, so `fogAt` gives a thin drifting haze on clear days.
- **Glow, fixed view** `glow` is a buffer at 1/8 size. It keeps the bright part of the `heavens` buffer where no land covers it. The picture reads it with 5 taps and adds it as a screen blend.
- **Soft far land, fixed view** the picture reads the land layer with 4 taps. The taps spread wider the higher the pixel sits, so the far range is softer than the near pines.
- **Demo** `demo/drone/build.mjs` patches the same haze numbers into the demo's shader and adds the same `grade` as GLSL.

## Decisions

- **No full-size buffer** the fixed view sits at 134.5 MB of a 160 MB cap. The glow buffer is 1/64 of the picture.
- **No grain** grain shimmers at 30 frames a second or sits still like dirt, so it stays out.
- **No blur in the flight view** the flight draws in one pass with no copy of the picture to read. Haze and glare soften it instead.

## Checks

- Build, `--check`, `tsc`, `claude plugin validate .` and `claude plugin test .` pass.
- The fixed view keeps sharpness at 1.0 or above and memory under 160 MB. After the change the validator gives 1.06 and 125.6 MB.
- The flight demo is compared before and after at noon, sunset and night.
- The fixed view renders only inside the Claude app, so its look is checked there by the owner.
