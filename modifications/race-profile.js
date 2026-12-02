/* Engine profile values, before the normal conversion to world units. */
window.HoverRaceProfile = function(profile) {
  return {maxSpeed: profile.maxSpeed * 1.5, acceleration: profile.acceleration * 1.65};
};
