import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef } from 'react';
import {
  FlatList,
  Image,
  type ImageSourcePropType,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';

type OnboardingSlide = {
  readonly id: string;
  readonly title: string;
  readonly image: ImageSourcePropType;
  readonly imageAlt: string;
};

const SLIDES: readonly OnboardingSlide[] = [
  {
    id: 'welcome',
    title: 'Welcome To\nExpense Manager',
    image: require('../../../assets/images/onboarding-coins.png'),
    imageAlt: 'Hand catching gold coins',
  },
  {
    id: 'control',
    title: 'Are You Ready To\nTake Control Of\nYour Finances?',
    image: require('../../../assets/images/onboarding-mobile.png'),
    imageAlt: 'Hands tapping a green checkmark on a smartphone',
  },
];

export function OnboardingScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<OnboardingSlide>>(null);

  const illustrationSize = Math.min(width * 0.78, 320);

  const goToSlide = useCallback((index: number) => {
    listRef.current?.scrollToIndex({ index, animated: true });
  }, []);

  const handleNext = useCallback(
    (slideIndex: number) => {
      if (slideIndex < SLIDES.length - 1) {
        goToSlide(slideIndex + 1);
      } else {
        router.replace('/login');
      }
    },
    [goToSlide, router],
  );

  const renderSlide = useCallback(
    ({ item, index: slideIndex }: { item: OnboardingSlide; index: number }) => (
      <View style={[styles.page, { width }]}>
        <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
          <Text
            style={styles.title}
            accessibilityRole="header"
            maxFontSizeMultiplier={1.35}
          >
            {item.title}
          </Text>
        </View>

        <View
          style={[
            styles.card,
            { paddingBottom: Math.max(insets.bottom + 24, 40) },
          ]}
        >
          <View style={styles.illustrationWrap}>
            <Image
              source={item.image}
              style={{ width: illustrationSize, height: illustrationSize }}
              resizeMode="contain"
              accessibilityLabel={item.imageAlt}
            />
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={() => handleNext(slideIndex)}
              accessibilityRole="button"
              accessibilityLabel="Next"
              style={({ pressed }) => [
                styles.nextButton,
                pressed && styles.nextButtonPressed,
              ]}
            >
              <Text style={styles.nextText} maxFontSizeMultiplier={1.35}>
                Next
              </Text>
            </Pressable>

            <View
              style={styles.dotsRow}
              accessibilityRole="tablist"
              accessibilityLabel={`Step ${slideIndex + 1} of ${SLIDES.length}`}
            >
              {SLIDES.map((slide, dotIndex) => {
                const isActive = dotIndex === slideIndex;
                return (
                  <Pressable
                    key={slide.id}
                    onPress={() => goToSlide(dotIndex)}
                    hitSlop={10}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isActive }}
                    accessibilityLabel={`Go to slide ${dotIndex + 1}`}
                    style={[
                      styles.dot,
                      isActive ? styles.dotActive : styles.dotInactive,
                    ]}
                  />
                );
              })}
            </View>
          </View>
        </View>
      </View>
    ),
    [goToSlide, handleNext, illustrationSize, insets.bottom, insets.top, width],
  );

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.brandPrimary,
  },
  page: {
    flex: 1,
    backgroundColor: colors.brandPrimary,
  },
  header: {
    flex: 0.33,
    minHeight: 196,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingBottom: 16,
  },
  title: {
    color: colors.brandDark,
    fontSize: 30,
    lineHeight: 38,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
  },
  card: {
    flex: 0.67,
    backgroundColor: colors.surfaceLight,
    borderTopLeftRadius: 60,
    borderTopRightRadius: 60,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 32,
    paddingHorizontal: 24,
  },
  illustrationWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    alignItems: 'center',
    gap: 14,
  },
  nextButton: {
    paddingVertical: 8,
    paddingHorizontal: 32,
    borderRadius: 16,
  },
  nextButtonPressed: {
    opacity: 0.6,
  },
  nextText: {
    color: colors.brandDark,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    includeFontPadding: false,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  dot: {
    width: 13,
    height: 13,
    borderRadius: 6.5,
  },
  dotActive: {
    backgroundColor: colors.brandPrimary,
  },
  dotInactive: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.brandDark,
  },
});
