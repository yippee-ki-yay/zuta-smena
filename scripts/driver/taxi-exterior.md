# Yugo taxi exterior

The original taxi conversion in [yugo_taxi.py](../yugo_taxi.py) is called by [yugo.py](../yugo.py) after the main vehicle and passenger door have been constructed. Build from the root with Blender.

```sh
blender -b --factory-startup --python-exit-code 1 -P scripts/yugo.py
```

## Geometry and controls

- TaxiLamp contains only the ivory diffuser, 613 mm wide, 167 mm deep and 169 mm tall. The driver code varies its emission with availability. Raised black TAXI lettering, the checks, BG and 045 are part of the non-emissive trim on both faces.
- The spoiler follows the curved roof and returns down the tailgate shoulders. It uses the body paint and Stop for a recessed central brake lamp. The original rear glazing, demister, registration and separately animated mask remain clear.
- Three checked strips follow the body profile on each side. The right door carries its own belt section and circular BG 045 plaque on DoorRubber, so both rotate with the passenger door.

## Visual references

[Kurir, photograph by Filip Plavčić](https://static.kurir.rs/Picture/1488320/jpeg/asdasd01-news1-filip-plavcic.jpg?ts=2025-10-31T15%3A27%3A42), [Telegraf](https://xdn.tf.rs/2020/02/28/taxi-taksi-2-830x553.jpg) and [Radio Beo Taxi](https://s3.eu-central-1.amazonaws.com/apartmani-u-beogradu/uploads/firms/385/sr/main/radio-beo-taxi-taxi-beograd-vracar2.jpg) informed the rounded crown, narrow plinth, dark mounting feet and fleet-number placement. [Koral rear](https://www.bolha.com/image-w920x690/avto-oglasi/zastava-yugo-koral-45-original-slika-22424224.jpg), [rear quarter](https://www.bolha.com/image-w920x690/avto-oglasi/zastava-yugo-koral-45-original-slika-22424227.jpg) and [Fiatclub](https://www.fiatclub.eu/graphics/gallery/full/1139_yugo-45-03a.jpg) informed the Yugo roofline. The check pattern, fictional BG 045 identity and spoiler are original customizations for the game.

## QA

A one-thread Blender check verified finite vertices and a single diffuser. Inspection renders covered the rear quarter, lamp, spoiler, front quarter and passenger door rotated 54 degrees. The game adds the animated mask separately.

