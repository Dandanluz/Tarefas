// services/googleAuth.ts  (Android e iOS)
import { GoogleSignin } from "@react-native-google-signin/google-signin";

GoogleSignin.configure({ webClientId: "SEU_WEB_CLIENT_ID" });

export async function entrarComGoogle() {
  await GoogleSignin.hasPlayServices();
  return GoogleSignin.signIn();
}
