import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo, Linking, Platform, Pressable, StyleSheet, Text, View, useColorScheme, useWindowDimensions,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import {
  profile, sections, stats, marquee, experience, featured, moreProjects,
  awards, certifications, leadership, skills, contact,
} from './content';
import { Gear, GearTrain, SliderCrank } from './Mechanics';

// ---------------------------------------------------------------------------
// Motion plan (gate + purpose)
//  - hero entrance, section reveals ....... rare tier · orientation
//  - dock pill, breadcrumb ................ state indication (which section am I in)
//  - press / hover on cards and links ..... feedback, 120ms
//  - marquee, cursor blink ................ decorative, capped (cursor stops after 8 blinks)
//  - gears + slider-crank ................. delight · moves only when you scroll or tap
// Everything animates transform/opacity on the UI thread. Reduced motion drops
// travel and loops, keeps fades.
// ---------------------------------------------------------------------------
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

// Layout-animation builders at module scope so they are not rebuilt per render.
const HERO_IN = [0, 1, 2, 3, 4].map((i) => FadeInDown.duration(300).delay(i * 70).easing(EASE_OUT));
const HERO_IN_REDUCED = FadeIn.duration(200);
const ROW_IN = FadeIn.duration(200);
// The dock lives on the bottom edge, so it arrives from the bottom (spatial consistency).
const DOCK_IN = FadeInUp.duration(300).delay(500).easing(EASE_OUT);

// CSS keyframes (Reanimated 4). Percent translate is relative to the element's own width.
const SLIDE = { from: { transform: [{ translateX: '0%' }] }, to: { transform: [{ translateX: '-50%' }] } };
const BLINK = { from: { opacity: 1 }, '50%': { opacity: 0 }, to: { opacity: 1 } };

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------
const LIME = '#D6FF3F';
const BLACK = '#0E0E0E';

const THEMES = {
  light: { bg: '#F3F0E8', ink: '#0E0E0E', muted: '#5C584F', soft: '#0E0E0E26', dock: '#F3F0E8A6', dot: '#0E0E0E1F', tint: 'light' },
  dark: { bg: '#0D0D0D', ink: '#F3F0E8', muted: '#A09C92', soft: '#F3F0E826', dock: '#0D0D0DA6', dot: '#F3F0E81A', tint: 'dark' },
};

const DISPLAY = Platform.select({
  ios: 'System',
  android: 'sans-serif',
  default: 'Inter, system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif',
});
const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'ui-monospace, Menlo, Consolas, monospace' });

// Dock: glyphs instead of icons so there is no icon font to ship.
const CELL = 50;
const DOCK = [
  { glyph: '~', label: 'home' },
  { glyph: '$_', label: 'work' },
  { glyph: '</>', label: 'builds' },
  { glyph: '{ }', label: 'toolbox' },
  { glyph: '@', label: 'say hi' },
];

const ThemeCtx = createContext(null);
const ScrollCtx = createContext(null);
const useTheme = () => useContext(ThemeCtx);
const useWide = () => useWindowDimensions().width >= 900;

// "Reduce transparency" (iOS setting / prefers-reduced-transparency on the web):
// the dock becomes a solid surface with no blur, so legibility never depends on what is behind it.
function useReducedTransparency() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || !window.matchMedia) return undefined;
      const mq = window.matchMedia('(prefers-reduced-transparency: reduce)');
      setOn(mq.matches);
      const h = (e) => setOn(e.matches);
      mq.addEventListener?.('change', h);
      return () => mq.removeEventListener?.('change', h);
    }
    if (Platform.OS === 'ios') {
      AccessibilityInfo.isReduceTransparencyEnabled().then(setOn);
      const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setOn);
      return () => sub.remove();
    }
    return undefined;
  }, []);
  return on;
}

// ---------------------------------------------------------------------------
// Reveal: fades a section in once, the first time it nears the viewport.
// Scroll is a shared value, so the trigger runs on the UI thread and React
// never re-renders while scrolling.
// ---------------------------------------------------------------------------
function Reveal({ dock, children }) {
  const { scrollY, viewH, offset, register } = useContext(ScrollCtx);
  const reduced = useReducedMotion();
  const top = useSharedValue(1e9);
  const shown = useSharedValue(0);

  useAnimatedReaction(
    () => scrollY.get() + viewH.get() * 0.92 > top.get(),
    (hit, wasHit) => {
      if (hit && !wasHit && shown.get() === 0) {
        shown.set(withTiming(1, { duration: 280, easing: EASE_OUT }));
      }
    },
  );

  const style = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: reduced ? 0 : (1 - shown.get()) * 16 }],
  }));

  return (
    <Animated.View
      style={style}
      onLayout={(e) => {
        const y = offset + e.nativeEvent.layout.y;
        top.set(y);
        if (dock != null) register(dock, y);
      }}
    >
      {children}
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------
// Tap: press feedback. 120ms, scale 0.97. Haptic on commit (native only,
// never the only feedback).
// ---------------------------------------------------------------------------
function Tap({ onPress, onHover, children, style, label, role = 'link' }) {
  const { s } = useTheme();
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      onPress={() => {
        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onHoverIn={() => { setHovered(true); onHover?.(true); }}
      onHoverOut={() => { setHovered(false); onHover?.(false); }}
      hitSlop={8}
      pressRetentionOffset={16}
    >
      <Animated.View style={[s.tap, pressed && s.tapPressed, style]}>
        {typeof children === 'function' ? children(hovered) : children}
      </Animated.View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Terminal line: types the answer once, cursor blinks 8 times then rests.
// ---------------------------------------------------------------------------
function Terminal() {
  const { s } = useTheme();
  const reduced = useReducedMotion();
  const full = profile.whoami;
  const [n, setN] = useState(reduced ? full.length : 0);

  useEffect(() => {
    if (reduced) { setN(full.length); return undefined; }
    let id;
    const start = setTimeout(() => {
      id = setInterval(() => setN((v) => Math.min(v + 1, full.length)), 38);
    }, 700);
    return () => { clearTimeout(start); clearInterval(id); };
  }, [reduced, full]);

  return (
    <View style={s.terminal}>
      <Text style={s.mono}>
        <Text style={s.muted}>~/krishna </Text>$ whoami
      </Text>
      <View style={s.terminalOut}>
        <Text style={[s.mono, s.terminalText]}>{full.slice(0, n)}</Text>
        <Animated.Text
          style={[s.mono, s.terminalText, !reduced && { animationName: BLINK, animationDuration: '1s', animationIterationCount: 8 }]}
        >
          ▍
        </Animated.Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Workbench: gear train + slider-crank. The scroll position turns them; a tap
// adds one full revolution. Reduced motion holds them still.
// ---------------------------------------------------------------------------
function Workbench() {
  const { s, t } = useTheme();
  const { scrollY } = useContext(ScrollCtx);
  const wide = useWide();
  const reduced = useReducedMotion();
  const spin = useSharedValue(0);
  const target = useRef(0);
  const angle = useDerivedValue(() => (reduced ? 35 : scrollY.get() * 0.4 + spin.get()));
  const parts = { angle, ink: t.ink, bg: t.bg, accent: LIME };

  return (
    <Tap
      role="button"
      label="Spin the gears and piston"
      onPress={() => {
        if (reduced) return;
        target.current += 360;
        spin.set(withTiming(target.current, { duration: 1200, easing: EASE_IN_OUT }));
      }}
      style={s.bench}
    >
      <View style={[s.benchRow, wide && s.benchRowWide]}>
        <View style={s.figure}>
          <GearTrain {...parts} />
          <Text style={[s.mono, s.muted]}>fig.1 · gear train 16:10:12</Text>
        </View>
        <View style={s.figure}>
          <SliderCrank {...parts} />
          <Text style={[s.mono, s.muted]}>fig.2 · slider-crank</Text>
        </View>
      </View>
      {!reduced && <Text style={[s.mono, s.benchHint]}>scroll to drive it · tap to spin</Text>}
    </Tap>
  );
}

// Small gear beside each section title, turned by the scroll.
function SectionGear() {
  const { t } = useTheme();
  const { scrollY } = useContext(ScrollCtx);
  const reduced = useReducedMotion();
  const angle = useDerivedValue(() => (reduced ? 0 : scrollY.get() * 0.4));
  return <Gear teeth={10} m={3} angle={angle} color={t.ink} hole={t.bg} />;
}

// ---------------------------------------------------------------------------
// Marquee: constant linear motion. Fixed-width cells so the strip's own width
// is known and translateX(-50%) loops seamlessly.
// ---------------------------------------------------------------------------
const MARQUEE_CELL = 150;
function Marquee() {
  const { s } = useTheme();
  const reduced = useReducedMotion();
  const items = [...marquee, ...marquee];
  return (
    <View style={s.marquee}>
      <Animated.View
        style={[
          { flexDirection: 'row', width: items.length * MARQUEE_CELL },
          !reduced && { animationName: SLIDE, animationDuration: '32s', animationTimingFunction: 'linear', animationIterationCount: 'infinite' },
        ]}
      >
        {items.map((w, i) => (
          <View key={i} style={{ width: MARQUEE_CELL }}>
            <Text style={s.marqueeText}>{w} ✦</Text>
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Blur dock
// ---------------------------------------------------------------------------
function Dock() {
  const { s, t, mode, toggle } = useTheme();
  const { activeIdx, section, goTo, bottom } = useContext(ScrollCtx);
  const [hover, setHover] = useState(null);
  const solid = useReducedTransparency();

  // The pill only translates; it never changes size.
  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: withSpring(activeIdx.get() * CELL, { duration: 300, dampingRatio: 0.8 }) }],
  }));

  const label = DOCK[hover ?? section].label;

  return (
    <Animated.View entering={DOCK_IN} pointerEvents="box-none" style={[s.dockWrap, { bottom }]}>
      <View style={s.crumb}>
        <Text style={s.crumbText}>~/krishna/{label}</Text>
      </View>
      <View style={s.dock}>
        {/* Static blur layer: never animate blur intensity. */}
        {!solid && <BlurView intensity={70} tint={t.tint} style={StyleSheet.absoluteFill} />}
        <View style={[s.dockTint, solid && { backgroundColor: t.bg }]} pointerEvents="none" />
        {/* Bright top edge: light catching the material. */}
        {!solid && <View style={s.dockSheen} pointerEvents="none" />}
        <View style={s.dockRow}>
          <Animated.View style={[s.pill, pillStyle]} />
          {DOCK.map((d, i) => (
            <Tap
              key={d.label}
              role="button"
              label={`Go to ${d.label}`}
              onPress={() => goTo(i)}
              onHover={(h) => setHover(h ? i : null)}
              style={s.cell}
            >
              <Text style={[s.glyph, i === section && { color: BLACK }]}>{d.glyph}</Text>
            </Tap>
          ))}
          <View style={s.dockDivider} />
          <Tap
            role="button"
            label={mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            onPress={toggle}
            style={s.cell}
          >
            <Text style={s.glyph}>{mode === 'dark' ? '☼' : '◐'}</Text>
          </Tap>
        </View>
      </View>
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------
// Content pieces
// ---------------------------------------------------------------------------
function Hero() {
  const { s } = useTheme();
  const { width } = useWindowDimensions();
  const wide = useWide();
  const reduced = useReducedMotion();
  const size = Math.min(168, Math.max(56, width * 0.19));
  const enter = (i) => (reduced ? HERO_IN_REDUCED : HERO_IN[i]);
  const nameStyle = { fontSize: size, lineHeight: size * 1.0, letterSpacing: -size * 0.04 };

  return (
    <View style={s.hero}>
      <Animated.View entering={enter(0)} style={s.heroTop}>
        <Text style={s.mono}>portfolio.exe</Text>
        <Text style={s.mono}>{profile.location}</Text>
      </Animated.View>

      <Animated.View entering={enter(1)}>
        <Text style={[s.mono, s.muted, { marginBottom: 6 }]}>hi, i’m</Text>
        <Text style={[s.name, nameStyle]}>{profile.name[0]}</Text>
      </Animated.View>
      <Animated.View entering={enter(2)} style={{ alignSelf: 'flex-start' }}>
        <Text style={[s.name, s.nameHl, nameStyle]}>{profile.name[1]}</Text>
      </Animated.View>

      <Animated.View entering={enter(3)} style={[s.heroIntroRow, wide && s.row]}>
        <View style={wide && { flex: 1.4 }}>
          <Terminal />
          <Text style={s.lead}>
            {profile.intro[0]}
            <Text style={s.hl}>{profile.intro[1]}</Text>
            {profile.intro[2]}
          </Text>
        </View>
        <Text style={[s.mono, s.muted, wide && { flex: 1 }]}>{profile.degree}</Text>
      </Animated.View>

      <Animated.View entering={enter(4)} style={[s.stats, wide && s.row]}>
        {stats.map((st) => (
          <View key={st.value} style={[s.stat, wide && { flex: 1 }]}>
            <Text style={s.statValue}>{st.value}</Text>
            <Text style={s.small}>{st.label}</Text>
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

function Section({ dock, info, children }) {
  const { s } = useTheme();
  const wide = useWide();
  return (
    <Reveal dock={dock}>
      <View style={[s.section, wide && s.row]}>
        <View style={wide && { width: 240 }}>
          <Text style={[s.mono, s.muted]}>{`// ${info.sub}`}</Text>
          <View style={s.titleRow}>
            <Text style={s.h2}>{info.title}</Text>
            <SectionGear />
          </View>
        </View>
        <View style={s.mainCol}>{children}</View>
      </View>
    </Reveal>
  );
}

function Tag({ children }) {
  const { s } = useTheme();
  const [hovered, setHovered] = useState(false);
  return (
    <Pressable onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}>
      <Animated.View style={[s.tag, hovered && s.tagHover]}>
        <Text style={[s.tagText, hovered && { color: BLACK }]}>{children}</Text>
      </Animated.View>
    </Pressable>
  );
}

// Card with a hard offset shadow: a static layer behind, the face moves on
// hover (lifts) and press (sinks onto the shadow). Transform only.
function Card({ index, p }) {
  const { s } = useTheme();
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [open, setOpen] = useState(index === 0);   // first card starts open so the pattern is obvious
  return (
    <View style={s.cardWrap}>
      <View style={s.cardShadow} />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${p.title}, ${open ? 'collapse' : 'expand'} details`}
        onPress={() => {
          if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setOpen((v) => !v);
        }}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
      >
        <Animated.View style={[s.card, hovered && s.cardLift, pressed && s.cardSink]}>
          <View style={s.cardTop}>
            <Text style={[s.mono, s.muted]}>{String(index + 1).padStart(2, '0')}</Text>
            <Text style={s.mono}>{open ? '−' : '+'}</Text>
          </View>
          <Text style={s.h3Big}>{p.title}</Text>
          <Text style={[s.mono, s.meta]}>{p.meta}</Text>
          {open && <Animated.Text entering={ROW_IN} style={[s.body, { flex: 0 }]}>{p.body}</Animated.Text>}
          <View style={s.tags}>{p.tags.map((t) => <Tag key={t}>{t}</Tag>)}</View>
        </Animated.View>
      </Pressable>
    </View>
  );
}

function LinkRow({ label, value, onPress }) {
  const { s } = useTheme();
  return (
    <Tap onPress={onPress} label={`${label}: ${value}`} style={s.linkRow}>
      {(hovered) => (
        <View style={[s.linkInner, hovered && s.linkHover]}>
          <Text style={[s.mono, { width: 88 }, hovered && { color: BLACK }]}>{label}</Text>
          <Text style={[s.linkValue, hovered && { color: BLACK }]} numberOfLines={2}>{value}</Text>
          <Text style={[s.linkArrow, hovered && { color: BLACK }]}>↗</Text>
        </View>
      )}
    </Tap>
  );
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------
function Portfolio({ mode, setMode }) {
  const t = THEMES[mode];
  const s = useMemo(() => makeStyles(t), [t]);
  const insets = useSafeAreaInsets();
  const wide = useWide();
  const pad = wide ? 48 : 20;
  const offset = insets.top + 24;      // content paddingTop; sections measure from here
  const dockBottom = insets.bottom + 16;

  const scrollRef = useRef(null);
  const anchors = useRef([0, 1e9, 1e9, 1e9, 1e9]);
  const ys = useSharedValue([0, 1e9, 1e9, 1e9, 1e9]);
  const scrollY = useSharedValue(0);
  const viewH = useSharedValue(0);
  const contentH = useSharedValue(1);
  const activeIdx = useSharedValue(0);
  const [section, setSection] = useState(0);
  const [showMore, setShowMore] = useState(false);

  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.set(e.contentOffset.y);
  });

  // Which section is on screen. The React-side setSection runs only when the
  // answer changes (a threshold crossing), never per frame.
  useAnimatedReaction(
    () => {
      // scrollY > 0 guard: before layout is measured the page would otherwise count as "at the end".
      const atEnd = scrollY.get() > 0 && scrollY.get() + viewH.get() >= contentH.get() - 4;
      const line = scrollY.get() + viewH.get() * 0.35;
      const arr = ys.get();
      let idx = 0;
      for (let i = 0; i < arr.length; i++) if (line >= arr[i]) idx = i;
      return atEnd ? arr.length - 1 : idx;
    },
    (idx, prev) => {
      if (idx !== prev) {
        activeIdx.set(idx);
        scheduleOnRN(setSection, idx);
      }
    },
  );

  const ctx = {
    scrollY, viewH, offset, activeIdx, section, bottom: dockBottom,
    register: (i, y) => {
      anchors.current[i] = y;
      ys.set(anchors.current.slice());
    },
    goTo: (i) => {
      const y = i === 0 ? 0 : anchors.current[i] - 16;
      scrollRef.current?.scrollTo({ y, animated: true });
    },
  };

  const theme = { t, s, mode, toggle: () => setMode(mode === 'dark' ? 'light' : 'dark') };

  const progressStyle = useAnimatedStyle(() => {
    const max = Math.max(1, contentH.get() - viewH.get());
    return { transform: [{ scaleX: Math.min(1, Math.max(0, scrollY.get() / max)) }] };
  });

  return (
    <ThemeCtx.Provider value={theme}>
      <ScrollCtx.Provider value={ctx}>
        <View style={s.root}>
          <Animated.ScrollView
            ref={scrollRef}
            onScroll={onScroll}
            scrollEventThrottle={16}
            onLayout={(e) => viewH.set(e.nativeEvent.layout.height)}
            onContentSizeChange={(_, h) => contentH.set(h)}
            contentContainerStyle={{ paddingTop: offset, paddingBottom: dockBottom + 56 + 40 }}
          >
            <View style={[s.column, { paddingHorizontal: pad }]}>
              <Hero />
              <Workbench />
              <Marquee />

              <Section dock={1} info={sections.work}>
                {experience.map((job) => (
                  <View key={job.org} style={s.job}>
                    <View style={s.jobHead}>
                      <Text style={s.h3}>{job.org}</Text>
                      <Text style={[s.mono, s.muted]}>{job.dates}</Text>
                    </View>
                    <Text style={[s.mono, s.role]}>{job.role}</Text>
                    {job.points.map((p) => (
                      <View key={p} style={s.bullet}>
                        <Text style={s.dash}>→</Text>
                        <Text style={s.body}>{p}</Text>
                      </View>
                    ))}
                  </View>
                ))}
              </Section>

              <Section dock={2} info={sections.builds}>
                {featured.map((p, i) => <Card key={p.title} index={i} p={p} />)}

                <Text style={[s.mono, s.moreLabel]}>{'// also built'}</Text>
                {/* Progressive disclosure: the four headline builds first, the rest one tap away. */}
                {showMore && moreProjects.map((p) => (
                  <Animated.View key={p.title} entering={ROW_IN} style={s.moreRow}>
                    <Text style={s.moreTitle}>{p.title}</Text>
                    {p.status && <Text style={[s.mono, s.badge]}>{p.status}</Text>}
                    <Text style={[s.mono, s.meta]}>{p.tags}</Text>
                    <Text style={s.small}>{p.body}</Text>
                  </Animated.View>
                ))}
                <Tap
                  role="button"
                  label={showMore ? 'Show fewer builds' : `Show ${moreProjects.length} more builds`}
                  onPress={() => setShowMore((v) => !v)}
                  style={s.moreRow}
                >
                  <Text style={s.mono}>
                    {showMore ? 'show fewer ↑' : `show ${moreProjects.length} more builds ↓`}
                  </Text>
                </Tap>
              </Section>

              <Section info={sections.wins}>
                {awards.map((a) => (
                  <View key={a.title} style={s.job}>
                    <Text style={s.h3}>{a.title}</Text>
                    <Text style={[s.mono, s.meta]}>{a.meta}</Text>
                    <Text style={s.body}>{a.body}</Text>
                  </View>
                ))}

                <Text style={[s.mono, s.moreLabel]}>{'// certifications'}</Text>
                {certifications.map((c) => (
                  <View key={c.name} style={s.certRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.certName}>{c.name}</Text>
                      <Text style={s.small}>{c.issuer}</Text>
                    </View>
                    <Text style={[s.mono, s.muted]}>{c.date}</Text>
                  </View>
                ))}

                <Text style={[s.mono, s.moreLabel]}>{'// side quests'}</Text>
                {leadership.map((l) => (
                  <View key={l} style={s.bullet}>
                    <Text style={s.dash}>→</Text>
                    <Text style={s.body}>{l}</Text>
                  </View>
                ))}
              </Section>

              <Section dock={3} info={sections.skills}>
                {skills.map((g) => (
                  <View key={g.group} style={s.skillGroup}>
                    <Text style={[s.mono, s.meta]}>{g.group}</Text>
                    <View style={s.tags}>{g.items.map((x) => <Tag key={x}>{x}</Tag>)}</View>
                  </View>
                ))}
              </Section>

              <Section dock={4} info={sections.hi}>
                <Text style={s.contactLead}>{contact.lead}</Text>
                <LinkRow label="personal" value={profile.emailPersonal} onPress={() => Linking.openURL(`mailto:${profile.emailPersonal}`)} />
                <LinkRow label="work" value={profile.emailWork} onPress={() => Linking.openURL(`mailto:${profile.emailWork}`)} />
                <LinkRow label="linkedin" value={profile.linkedinLabel} onPress={() => Linking.openURL(profile.linkedin)} />
                <LinkRow label="site" value={profile.siteLabel} onPress={() => Linking.openURL(profile.site)} />
              </Section>

              <View style={s.footer}>
                <Text style={[s.mono, s.muted]}>{contact.footerLeft}</Text>
                <Text style={[s.mono, s.muted]}>{contact.footerRight}</Text>
              </View>
            </View>
          </Animated.ScrollView>

          <Animated.View pointerEvents="none" style={[s.progress, progressStyle]} />
          <Dock />
        </View>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      </ScrollCtx.Provider>
    </ThemeCtx.Provider>
  );
}

export default function App() {
  const system = useColorScheme();
  const [mode, setMode] = useState(system === 'dark' ? 'dark' : 'light');
  return (
    <SafeAreaProvider>
      <Portfolio mode={mode} setMode={setMode} />
    </SafeAreaProvider>
  );
}

// ---------------------------------------------------------------------------
// Styles (rebuilt only when the theme changes)
// ---------------------------------------------------------------------------
function makeStyles(t) {
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: t.bg,
      // Dot grid, web only. Fixed behind the scroll, so content slides over it.
      ...Platform.select({
        web: { backgroundImage: `radial-gradient(${t.dot} 1px, transparent 1px)`, backgroundSize: '22px 22px' },
        default: {},
      }),
    },
    column: { width: '100%', maxWidth: 1200, alignSelf: 'center' },
    row: { flexDirection: 'row', gap: 48 },

    // Text
    mono: { fontFamily: MONO, fontSize: 12, letterSpacing: 0.6, color: t.ink },
    muted: { color: t.muted },
    body: { flex: 1, fontSize: 16, lineHeight: 25, color: t.ink },
    small: { fontSize: 14, lineHeight: 21, color: t.muted },
    meta: { color: t.muted, marginTop: 6, marginBottom: 10, lineHeight: 18 },
    h2: { fontFamily: DISPLAY, fontWeight: '800', fontSize: 40, lineHeight: 44, letterSpacing: -1.2, color: t.ink, marginTop: 6 },
    h3: { flex: 1, fontFamily: DISPLAY, fontWeight: '700', fontSize: 20, lineHeight: 26, letterSpacing: -0.3, color: t.ink },
    h3Big: { fontFamily: DISPLAY, fontWeight: '800', fontSize: 26, lineHeight: 32, letterSpacing: -0.6, color: t.ink, marginTop: 6 },
    hl: { backgroundColor: LIME, color: BLACK },

    // Press feedback (recipe values)
    tap: {
      transform: [{ scale: 1 }],
      transitionProperty: 'transform',
      transitionDuration: '120ms',
      transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
    },
    tapPressed: { transform: [{ scale: 0.97 }] },

    progress: { position: 'absolute', top: 0, left: 0, right: 0, height: 2, backgroundColor: t.ink, transformOrigin: 'left' },

    // Hero
    hero: { paddingBottom: 40 },
    heroTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 28 },
    name: { fontFamily: DISPLAY, fontWeight: '800', color: t.ink },
    nameHl: { backgroundColor: LIME, color: BLACK },
    heroIntroRow: { marginTop: 36, gap: 24 },
    terminal: { marginBottom: 18, gap: 4 },
    terminalOut: { flexDirection: 'row' },
    terminalText: { fontSize: 14, fontWeight: '700' },
    lead: { fontSize: 22, lineHeight: 33, color: t.ink, fontWeight: '500', letterSpacing: -0.3 },
    stats: { marginTop: 48, borderTopWidth: 1, borderTopColor: t.ink },
    stat: { paddingTop: 16, paddingBottom: 20, gap: 8, paddingRight: 24 },
    statValue: { fontFamily: DISPLAY, fontWeight: '800', fontSize: 48, lineHeight: 52, letterSpacing: -1.4, color: t.ink },

    // Workbench + section gears
    bench: { borderTopWidth: 1, borderTopColor: t.ink, paddingVertical: 32, alignItems: 'center', gap: 20 },
    benchRow: { alignItems: 'center', gap: 32 },
    benchRowWide: { flexDirection: 'row', alignItems: 'flex-end', gap: 96 },
    figure: { alignItems: 'center', gap: 12 },
    benchHint: { color: BLACK, backgroundColor: LIME, paddingHorizontal: 8, paddingVertical: 2 },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    badge: { alignSelf: 'flex-start', color: BLACK, backgroundColor: LIME, paddingHorizontal: 6, paddingVertical: 2, marginTop: 8 },

    marquee: {
      overflow: 'hidden', backgroundColor: t.ink, paddingVertical: 14,
      borderTopWidth: 1, borderBottomWidth: 1, borderColor: t.ink, marginBottom: 16,
    },
    marqueeText: { fontFamily: MONO, fontSize: 15, fontWeight: '700', letterSpacing: 1, color: t.bg },

    // Sections
    section: { borderTopWidth: 1, borderTopColor: t.ink, paddingVertical: 56, gap: 32 },
    mainCol: { flex: 1 },

    job: { marginBottom: 36 },
    jobHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 },
    role: { marginTop: 4, marginBottom: 14, color: BLACK, backgroundColor: LIME, alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2 },
    bullet: { flexDirection: 'row', gap: 10, marginBottom: 8 },
    dash: { fontFamily: MONO, fontSize: 16, lineHeight: 25, color: t.muted },

    // Cards
    cardWrap: { marginBottom: 32 },
    cardShadow: { position: 'absolute', top: 4, left: 4, right: -4, bottom: -4, backgroundColor: t.ink, borderRadius: 14 },
    card: {
      backgroundColor: t.bg, borderWidth: 1, borderColor: t.ink, borderRadius: 14, padding: 24,
      transform: [{ translateX: 0 }, { translateY: 0 }],
      transitionProperty: 'transform', transitionDuration: '140ms',
      transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
    },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between' },
    cardLift: { transform: [{ translateX: -2 }, { translateY: -2 }] },
    cardSink: { transform: [{ translateX: 3 }, { translateY: 3 }] },

    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
    tag: {
      borderWidth: 1, borderColor: t.ink, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4,
      transitionProperty: 'backgroundColor', transitionDuration: '120ms',
    },
    tagHover: { backgroundColor: LIME },
    tagText: { fontFamily: MONO, fontSize: 11, color: t.ink },

    moreLabel: { color: t.muted, marginTop: 8, marginBottom: 12 },
    moreRow: { paddingVertical: 16, borderTopWidth: 1, borderTopColor: t.soft },
    moreTitle: { fontFamily: DISPLAY, fontSize: 17, fontWeight: '700', color: t.ink },

    certRow: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, borderTopWidth: 1, borderTopColor: t.soft },
    certName: { fontSize: 16, color: t.ink },

    skillGroup: { marginBottom: 28 },

    contactLead: { fontFamily: DISPLAY, fontWeight: '800', fontSize: 34, lineHeight: 40, letterSpacing: -1.0, color: t.ink, marginBottom: 28 },
    linkRow: { borderTopWidth: 1, borderTopColor: t.ink },
    linkInner: {
      flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 18, paddingHorizontal: 8,
      transitionProperty: 'backgroundColor', transitionDuration: '120ms',
    },
    linkHover: { backgroundColor: LIME },
    // minWidth 0 lets the flex item shrink; overflowWrap breaks the long email on narrow screens.
    linkValue: {
      flex: 1, minWidth: 0, fontFamily: DISPLAY, fontWeight: '700', fontSize: 18, lineHeight: 24, color: t.ink,
      ...Platform.select({ web: { overflowWrap: 'anywhere' }, default: {} }),
    },
    linkArrow: { fontSize: 20, color: t.ink },

    footer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, borderTopWidth: 1, borderTopColor: t.ink, paddingVertical: 24 },

    // Dock
    dockWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 8 },
    crumb: { backgroundColor: LIME, borderWidth: 1, borderColor: BLACK, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
    crumbText: { fontFamily: MONO, fontSize: 11, fontWeight: '700', color: BLACK },
    dock: { borderRadius: 30, overflow: 'hidden', borderWidth: 1, borderColor: t.ink, padding: 4 },
    dockTint: { ...StyleSheet.absoluteFill, backgroundColor: t.dock },
    dockSheen: { position: 'absolute', top: 0, left: 16, right: 16, height: 1, backgroundColor: 'rgba(255,255,255,0.45)' },
    dockRow: { flexDirection: 'row', alignItems: 'center' },
    pill: { position: 'absolute', left: 0, top: 0, width: CELL, height: 48, borderRadius: 24, backgroundColor: LIME, borderWidth: 1, borderColor: BLACK },
    cell: { width: CELL, height: 48, alignItems: 'center', justifyContent: 'center' },
    glyph: { fontFamily: MONO, fontSize: 15, fontWeight: '800', color: t.ink },
    dockDivider: { width: 2, height: 22, backgroundColor: t.soft, marginHorizontal: 2 },
  });
}
