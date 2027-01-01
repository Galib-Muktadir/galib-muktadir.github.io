// What each topic's drawing shows. The key is the topic's file name, and the drawing with
// that name is in components/TopicDrawings.astro. A topic without one simply shows no drawing.
export const captions: Record<string, string> = {
  'skewed-deck-corners': 'A bridge deck crossing a river at an angle, seen from above. Cracks gather at the two sharp corners, where extra bars (green) are placed.',
  'end-block-optimization': 'The end of a girder. Tendons (green) push on the thick end block, and the force spreads out into the concrete.',
  'construction-stage-safety': 'Stressing bends a young girder upward, so it lifts off its middle supports and rests on its ends. The bend is exaggerated.',
  'live-load-girder-shape': 'Heavier traffic asks for a different girder: here deeper, wider and with more strands.',
  'staged-stressing': 'Two stages. Some tendons (green) are stressed while the concrete is young, and the rest once it is stronger.',
  'temperature-gradients': 'The sun heats the top of a box girder while the underside stays cooler. The shape on the right shows how the difference changes with depth.',
  'clearance-aware-river-bridges': 'Boats need headroom above high water. That height and the girder depth together set the level of the road.',
  'cost-carbon-longer-spans': 'Two layouts for one river. Longer spans need deeper girders but save a pier.',
  'bridge-inspection-records': 'Many bridges, each with its own condition rating. The study looks for patterns behind the ratings.',
};
