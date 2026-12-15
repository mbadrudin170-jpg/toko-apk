import { NativeTabs } from 'expo-router/native-tabs';

import { log } from '../../shared_react_native/src/log/logger';
import { useTheme } from '../../shared_react_native/src/tema/use-theme';

export function AppTabs() {
  const colors = useTheme();
  log.info({ colors });

  const penampilanAndroid = {
    tabBarBackgroundColor: colors.background,
    tabBarItemActiveIndicatorColor: colors.backgroundElement,
    tabBarItemActiveIndicatorEnabled: true,
    tabBarItemIconSize: 28,
    tabBarItemTitleSmallLabelFontSize: 14,
    tabBarItemTitleLargeLabelFontSize: 14,
    normal: {
      tabBarItemTitleFontColor: colors.textSecondary,
      tabBarItemIconColor: colors.textSecondary,
    },
    selected: {
      tabBarItemTitleFontColor: colors.text,
      tabBarItemIconColor: colors.text,
    },
  };

  return (
    <NativeTabs
      backgroundColor={colors.background}
      iconColor={{ default: colors.textSecondary, selected: colors.text }}
      indicatorColor={colors.backgroundElement}
      labelStyle={{
        default: { color: colors.textSecondary, fontSize: 14 },
        selected: { color: colors.text, fontSize: 14 },
      }}
    >
      <NativeTabs.Trigger
        name="index"
        unstable_nativeProps={{
          android: { standardAppearance: penampilanAndroid },
        }}
      >
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'house', selected: 'house.fill' }}
          md={{ default: 'home', selected: 'home_filled' }}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger
        name="cari"
        unstable_nativeProps={{
          android: { standardAppearance: penampilanAndroid },
        }}
      >
        <NativeTabs.Trigger.Label>Cari</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{
            default: 'magnifyingglass',
            selected: 'magnifyingglass.circle.fill',
          }}
          md="search"
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger
        name="profil"
        unstable_nativeProps={{
          android: { standardAppearance: penampilanAndroid },
        }}
      >
        <NativeTabs.Trigger.Label>Profil</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'person', selected: 'person.fill' }}
          md="person"
          renderingMode="template"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
