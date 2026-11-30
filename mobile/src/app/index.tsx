import { ActivityIndicator, View } from "react-native";

/** The root route only shows a spinner; the layout redirects as soon as the session is known. */
export default function Index() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator />
    </View>
  );
}
