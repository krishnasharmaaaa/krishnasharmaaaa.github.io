// Engineering mechanisms drawn with plain Views, driven by one angle in degrees.
// Only transforms change, and all of it runs on the UI thread.
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

// ---------------------------------------------------------------------------
// Spur gear. m is the module (px per tooth of pitch diameter), so two gears with
// the same m mesh when their centres are m * (N1 + N2) / 2 apart and
// ratio = -N1 / N2.
// ---------------------------------------------------------------------------
export const outerRadius = (teeth, m) => (m * teeth) / 2 + 0.8 * m;

export function Gear({ teeth, m, ratio = 1, angle, color, hole }) {
  const rr = (m * teeth) / 2 - m;      // root radius
  const ro = outerRadius(teeth, m);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.get() * ratio}deg` }] }));

  return (
    <Animated.View style={[{ width: ro * 2, height: ro * 2 }, style]}>
      {Array.from({ length: teeth }, (_, i) => (
        <View key={i} style={[StyleSheet.absoluteFill, { alignItems: 'center', transform: [{ rotate: `${(360 / teeth) * i}deg` }] }]}>
          <View style={{ width: m * 1.25, height: ro - rr + 2, backgroundColor: color, borderRadius: 1 }} />
        </View>
      ))}
      <View
        style={{
          position: 'absolute', left: ro - rr, top: ro - rr, width: rr * 2, height: rr * 2,
          borderRadius: rr, backgroundColor: color, alignItems: 'center', justifyContent: 'center',
        }}
      >
        <View style={{ width: rr * 0.5, height: rr * 0.5, borderRadius: rr, backgroundColor: hole }} />
      </View>
    </Animated.View>
  );
}

// Three meshed gears, 16 : 10 : 12. These tooth counts put a tooth opposite a gap
// at both contact points with every gear starting at 0 degrees.
const M = 7;
const [A, B, C] = [16, 10, 12];
const H = outerRadius(A, M) * 2;
const AX = outerRadius(A, M);
const BX = AX + (M * (A + B)) / 2;
const CX = BX + (M * (B + C)) / 2;

export function GearTrain({ angle, ink, bg, accent }) {
  const at = (cx, teeth) => ({ position: 'absolute', left: cx - outerRadius(teeth, M), top: H / 2 - outerRadius(teeth, M) });
  return (
    <View style={{ width: CX + outerRadius(C, M), height: H }}>
      <View style={at(AX, A)}><Gear teeth={A} m={M} angle={angle} color={ink} hole={bg} /></View>
      <View style={at(BX, B)}><Gear teeth={B} m={M} ratio={-A / B} angle={angle} color={accent} hole={bg} /></View>
      <View style={at(CX, C)}><Gear teeth={C} m={M} ratio={A / C} angle={angle} color={ink} hole={bg} /></View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Slider-crank: piston position x = r cos a + sqrt(l^2 - (r sin a)^2)
// ---------------------------------------------------------------------------
const R = 30;   // crank radius
const L = 100;  // connecting rod length
const OX = 46;  // crank centre
const OY = 52;

function pistonX(a) {
  'worklet';
  return R * Math.cos(a) + Math.sqrt(L * L - (R * Math.sin(a)) ** 2);
}

export function SliderCrank({ angle, ink, bg, accent }) {
  const wheel = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.get()}deg` }] }));

  const pin = useAnimatedStyle(() => {
    const a = (angle.get() * Math.PI) / 180;
    return { transform: [{ translateX: R * Math.cos(a) }, { translateY: R * Math.sin(a) }] };
  });

  // The rod is centred between the crank pin and the piston pin, then rotated to join them.
  const rod = useAnimatedStyle(() => {
    const a = (angle.get() * Math.PI) / 180;
    const px = R * Math.cos(a);
    const py = R * Math.sin(a);
    const sx = pistonX(a);
    return {
      transform: [
        { translateX: (px + sx) / 2 },
        { translateY: py / 2 },
        { rotate: `${Math.atan2(-py, sx - px)}rad` },
      ],
    };
  });

  const piston = useAnimatedStyle(() => ({
    transform: [{ translateX: pistonX((angle.get() * Math.PI) / 180) }],
  }));

  const wall = { position: 'absolute', left: OX + 40, width: 126, height: 2, backgroundColor: ink };

  return (
    <View style={{ width: OX + 168, height: OY * 2 }}>
      <View style={[wall, { top: OY - 26 }]} />
      <View style={[wall, { top: OY + 24 }]} />
      <View style={{ position: 'absolute', left: OX + 164, top: OY - 26, width: 2, height: 52, backgroundColor: ink }} />

      <Animated.View
        style={[{ position: 'absolute', left: OX - 38, top: OY - 38, width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: ink }, wheel]}
      >
        {/* spoke from the centre to the crank pin */}
        <View style={{ position: 'absolute', left: 35, top: 33, width: R, height: 4, backgroundColor: ink }} />
      </Animated.View>

      <Animated.View
        style={[{ position: 'absolute', left: OX - 28, top: OY - 22, width: 56, height: 44, borderRadius: 4, backgroundColor: accent, borderWidth: 1, borderColor: '#0E0E0E' }, piston]}
      />
      <Animated.View style={[{ position: 'absolute', left: OX - L / 2, top: OY - 3, width: L, height: 6, borderRadius: 3, backgroundColor: ink }, rod]} />
      <Animated.View style={[{ position: 'absolute', left: OX - 7, top: OY - 7, width: 14, height: 14, borderRadius: 7, backgroundColor: accent, borderWidth: 2, borderColor: ink }, pin]} />
      <View style={{ position: 'absolute', left: OX - 5, top: OY - 5, width: 10, height: 10, borderRadius: 5, backgroundColor: bg, borderWidth: 2, borderColor: ink }} />
    </View>
  );
}
