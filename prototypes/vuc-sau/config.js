// PROTOTYPE - NOT FOR PRODUCTION
// Question: Một game 3D lặn biển tối tìm xác tàu, gói trong một trang web, có giữ được cảm giác điện ảnh không?
// Date: 2026-12-01
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name>. Distances in metres, times in seconds.
window.CONFIG = {
  seed: 11, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  // The submarine
  thrust: { value: 9, min: 2, max: 25, step: 0.5 },        // top forward speed, m/s
  reverse: { value: 4, min: 1, max: 10, step: 0.5 },       // top reverse speed, m/s
  turn_rate: { value: 1.25, min: 0.3, max: 3, step: 0.05 }, // radians per second
  climb: { value: 6, min: 2, max: 15, step: 0.5 },         // vertical speed, m/s
  drag: { value: 1.6, min: 0.2, max: 5, step: 0.1 },       // how fast speed settles, per second
  // Survival
  oxygen_max: { value: 100, min: 20, max: 300, step: 5 },
  oxygen_drain: { value: 0.5, min: 0.05, max: 3, step: 0.05 },  // per second underwater
  oxygen_refill: { value: 30, min: 5, max: 100, step: 1 },       // per second at the surface or a vent
  vent_refill: { value: 14, min: 0, max: 60, step: 1 },          // per second inside an air vent
  surface_depth: { value: 8, min: 2, max: 20, step: 1 },         // shallower than this refills air
  hull_max: { value: 100, min: 20, max: 300, step: 5 },
  hull_limit_start: { value: 62, min: 20, max: 300, step: 2 },   // safe depth before any black box, m
  hull_limit_per_box: { value: 30, min: 5, max: 80, step: 1 },   // extra safe depth per black box, m
  crush_rate: { value: 0.9, min: 0.1, max: 5, step: 0.1 },       // hull loss per second per metre too deep
  suffocate_rate: { value: 9, min: 1, max: 40, step: 1 },        // hull loss per second with no air
  bump_damage: { value: 6, min: 0, max: 30, step: 1 },           // hitting rock fast
  collect_range: { value: 8, min: 3, max: 20, step: 0.5 },
  // Sonar
  sonar_cooldown: { value: 3.5, min: 0.5, max: 15, step: 0.5 },
  sonar_range: { value: 260, min: 50, max: 600, step: 10 },
  sonar_show: { value: 5, min: 1, max: 15, step: 0.5 },          // how long the arrow stays, s
  sonar_noise: { value: 70, min: 0, max: 200, step: 5 },          // predators hear a ping within this, m
  // Jellyfish
  jelly_count: { value: 46, min: 0, max: 120, step: 1 },
  jelly_wake: { value: 9, min: 2, max: 25, step: 0.5 },           // starts to glow when this close
  jelly_tell: { value: 0.9, min: 0.2, max: 3, step: 0.05 },        // glow before the shock
  jelly_zap_range: { value: 6.5, min: 1, max: 15, step: 0.5 },
  jelly_damage: { value: 10, min: 0, max: 50, step: 1 },
  jelly_rest: { value: 4, min: 0.5, max: 15, step: 0.5 },
  // Deep fish (the predator)
  fish_count: { value: 4, min: 0, max: 10, step: 1 },
  fish_sense_light: { value: 55, min: 5, max: 150, step: 1 },     // sees your lamp from this far
  fish_sense_dark: { value: 14, min: 2, max: 60, step: 1 },       // finds you with the lamp off
  fish_speed: { value: 6.5, min: 1, max: 20, step: 0.5 },
  fish_lunge: { value: 22, min: 5, max: 50, step: 1 },
  fish_tell: { value: 1.1, min: 0.3, max: 3, step: 0.05 },        // red eyes and screech before it lunges
  fish_damage: { value: 24, min: 0, max: 80, step: 1 },
  fish_min_depth: { value: 70, min: 10, max: 200, step: 5 },       // they never rise above this
};
