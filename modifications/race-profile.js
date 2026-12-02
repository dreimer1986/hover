/* The stock speed range is stored in 16-bit fixed point. The engine converts
   its speed to course units/second by multiplying by 20. */
window.HoverRaceProfile = function(profile) {
  const minimum = 3276800 / 65535;
  const maximum = 4915200 / 65535;
  const share = Math.max(0, Math.min(1, (profile.maxSpeed - minimum) / (maximum - minimum)));
  return {maxSpeed: (1850 + 148 * share) / 20, acceleration: profile.acceleration * 1.65};
};
