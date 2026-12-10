import { NativeTabs } from "expo-router/native-tabs";
import { useColorScheme } from "react-native";

import { Colors } from "@/constants/theme";

export default function AppTabs() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === "dark" ? "dark" : "light"];

  return (
    <NativeTabs
      backgroundColor={colors.background}
      indicatorColor={colors.backgroundElement}
      labelStyle={{ selected: { color: colors.text } }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Menu</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "menucard", selected: "menucard.fill" }}
          md={{ default: "menu_book", selected: "menu_book" }}
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="explore">
        <NativeTabs.Trigger.Label>Abonnes</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "person", selected: "person.fill" }}
          md={{ default: "person", selected: "person" }}
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="panier">
        <NativeTabs.Trigger.Label>Choix</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "calendar", selected: "calendar" }}
          md={{ default: "calendar_today", selected: "calendar_today" }}
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="compte">
        <NativeTabs.Trigger.Label>Livraison</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "truck.box", selected: "truck.box.fill" }}
          md={{ default: "local_shipping", selected: "local_shipping" }}
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
